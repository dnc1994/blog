import { promises as fs } from 'fs'
import path from 'path'
// @ts-expect-error its type file lacks an export
import fontverter from 'fontverter'
import * as hb from 'harfbuzzjs'
import sharp from 'sharp'

/*
 * Turns the header drawings into plain images at build time, for phones and
 * tablets: the live SVGs are too heavy for them (iPhones kill the tab).
 *
 * The image library knows no web fonts, CSS variables or classes, so the
 * drawing is flattened first: text becomes outlines, variables their values,
 * and what only the other theme shows is dropped.
 */

export type Theme = 'night' | 'day'
export type ViewBox = { x: number; y: number; width: number; height: number }

type Face = { font: hb.Font; upem: number; glyphs: Map<number, string> }

async function loadFace(file: string, weight: number): Promise<Face> {
  const woff2 = await fs.readFile(path.join(process.cwd(), 'app/_fonts', file))
  const sfnt = await fontverter.convert(woff2, 'truetype')
  const face = new hb.Face(new hb.Blob(new Uint8Array(sfnt).buffer))
  const font = new hb.Font(face)
  font.setVariations([new hb.Variation('wght', weight)])
  return { font, upem: face.upem, glyphs: new Map() }
}

let loading: Promise<Record<'title' | 'text' | 'mono' | 'cjk', Face>> | undefined
const loadFaces = () =>
  (loading ??= Promise.all([
    loadFace('SchibstedGroteskVariable.woff2', 800),
    loadFace('SchibstedGroteskVariable.woff2', 600),
    loadFace('JetBrainsMonoVariable.woff2', 800),
    loadFace('NotoSansSCTitles.woff2', 800),
  ]).then(([title, text, mono, cjk]) => ({ title, text, mono, cjk })))

const CJK_RUN = /([\u2e80-\u9fff\uf900-\uffef]+)/
const n2 = (n: number) => String(Math.round(n * 100) / 100)

type TextStyle = { size: number; spacing: number; anchor?: string; length?: number }

/** Outlines of one line of text starting at (x, y), as path data. */
function outline(text: string, x: number, y: number, face: Face, cjk: Face, style: TextStyle): string {
  const glyphs: { face: Face; id: number; x: number }[] = []
  let width = 0
  for (const [i, run] of text.split(CJK_RUN).entries()) {
    if (!run) continue
    const f = i % 2 ? cjk : face
    const buffer = new hb.Buffer()
    buffer.addText(run)
    buffer.guessSegmentProperties()
    hb.shape(f.font, buffer)
    const positions = buffer.getGlyphPositions()
    for (const [k, info] of buffer.getGlyphInfos().entries()) {
      glyphs.push({ face: f, id: info.codepoint, x: width })
      width += (positions[k].xAdvance / f.upem) * style.size + style.spacing
    }
  }
  const stretch = style.length && glyphs.length > 1 ? (style.length - width) / (glyphs.length - 1) : 0
  width += stretch * (glyphs.length - 1)
  const start = style.anchor === 'end' ? x - width : style.anchor === 'middle' ? x - width / 2 : x

  let d = ''
  for (const [i, g] of glyphs.entries()) {
    // Characters outside the title font come out blank rather than as boxes.
    if (g.id === 0) continue
    let shape = g.face.glyphs.get(g.id)
    if (shape === undefined) g.face.glyphs.set(g.id, (shape = g.face.font.glyphToPath(g.id)))
    const k = style.size / g.face.upem
    const at = [start + g.x + stretch * i, y]
    let axis = 1
    d += shape.replace(/([A-Za-z])|(-?[\d.]+)[ ,]?/g, (_, command, value) => {
      if (command) {
        axis = 1
        return command
      }
      axis = 1 - axis
      return n2(at[axis] + Number(value) * (axis ? -k : k)) + ' '
    })
  }
  return d
}

const attribute = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1]
const unescape = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')

type Vars = Record<string, string>
type Level = { vars: Vars; classes: string[] }

async function flatten(markup: string, theme: Theme, vars: Vars, art: Record<string, string>): Promise<string> {
  const faces = await loadFaces()
  const hidden = theme === 'night' ? ['day', 'scan'] : ['night', 'scan']

  const walk = (source: string, root: Level): string => {
    const stack = [root]
    let out = ''
    let skipped = 0
    for (const [, close, tag, rawAttrs, selfClose, content] of source.matchAll(/<(\/?)([\w]+)((?:[^">]|"[^"]*")*?)(\/?)>([^<]*)/g)) {
      if (skipped) {
        if (close) skipped--
        else if (!selfClose) skipped++
        continue
      }
      if (close) {
        stack.pop()
        if (tag !== 'text') out += `</${tag}>`
        continue
      }
      const parent = stack[stack.length - 1]
      const own = (attribute(rawAttrs, 'class') ?? '').split(' ').filter(Boolean)
      if (own.some((c) => hidden.includes(c))) {
        if (!selfClose) skipped = 1
        continue
      }
      const level: Level = { vars: { ...parent.vars }, classes: [...parent.classes, ...own] }
      const css: string[] = []
      for (const rule of (attribute(rawAttrs, 'style') ?? '').split(';')) {
        const [name, value] = rule.split(':').map((s) => s.trim())
        if (name.startsWith('--')) level.vars[name] = value
        else if (value) css.push(`${name}:${value}`)
      }
      const attrs = rawAttrs
        .replace(/\s(class|style|aria-\w+)="[^"]*"/g, '')
        .replace(/var\((--\w+)\)/g, (_, name) => level.vars[name] ?? 'none')
        .replace(/currentColor/g, level.vars['--color'])
      const style = css.length ? ` style="${css.join(';')}"` : ''
      if (!selfClose) stack.push(level)

      const reference = tag === 'use' ? /href="#art-([^"]*)"/.exec(attrs)?.[1] : undefined
      if (reference !== undefined) {
        out += `<g>${walk(art[reference] ?? '', level)}</g>`
      } else if (tag === 'text') {
        const has = (c: string) => level.classes.includes(c)
        const title = has('cv-t')
        const mono = has('cv-m') || has('bytes') || has('years')
        const size = Number(attribute(attrs, 'font-size') ?? (has('years') ? 15 : 11.4))
        const d = outline(unescape(content), Number(attribute(attrs, 'x') ?? 0), Number(attribute(attrs, 'y') ?? 0), mono ? faces.mono : title ? faces.title : faces.text, faces.cjk, {
          size,
          spacing: Number(attribute(attrs, 'letter-spacing') ?? 0),
          anchor: attribute(attrs, 'text-anchor'),
          length: Number(attribute(attrs, 'textLength') ?? 0),
        })
        const transform = attribute(attrs, 'transform')
        const fill = title || has('cv-f') ? ` fill="${level.vars['--ink']}"` : ''
        out += `<path d="${d}"${fill}${transform ? ` transform="${transform}"` : ''}/>`
      } else {
        out += `<${tag}${attrs}${style}${selfClose}>`
      }
    }
    return out
  }
  return walk(markup, { vars, classes: [] })
}

/** Page colours that drawings refer to. Keep in step with app/globals.css. */
const PAGE: Record<Theme, Vars> = {
  night: { '--hero': '#080B0B', '--color': '#FFFDF5' },
  day: { '--hero': '#E0AE1C', '--color': '#100F0F' },
}

/** The SVG reader can't open WebP, which soft shadows come as. */
async function embedAsPng(markup: string): Promise<string> {
  const parts = markup.split(/data:image\/webp;base64,([^"]*)/)
  const png = async (webp: string) => 'data:image/png;base64,' + (await sharp(Buffer.from(webp, 'base64')).png().toBuffer()).toString('base64')
  return (await Promise.all(parts.map((part, i) => (i % 2 ? png(part) : part)))).join('')
}

/** Draws SVG markup as an image `pixels` wide. `art` holds the covers' artwork by slug. */
export async function renderPicture(
  markup: string,
  { box, theme, art = {}, pixels, quality = 74, format = 'webp', background }: { box: ViewBox; theme: Theme; art?: Record<string, string>; pixels: number; quality?: number; format?: 'webp' | 'avif' | 'jpeg'; background?: string }
): Promise<Buffer> {
  const vars = PAGE[theme]
  const { x, y, width, height } = box
  const body = await flatten(await embedAsPng(markup), theme, vars, art)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${Math.round((pixels * height) / width)}" viewBox="${x} ${y} ${width} ${height}">` +
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${background ?? vars['--hero']}"/>${body}</svg>`
  return sharp(Buffer.from(svg), { unlimited: true }).toFormat(format, { quality }).toBuffer()
}
