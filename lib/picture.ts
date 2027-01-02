import { createHash } from 'crypto'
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
export type PictureFormat = 'webp' | 'avif' | 'jpeg' | 'png'
export type Raster = { data: Buffer; width: number; height: number; channels: 1 | 2 | 3 | 4 }

type GlyphToken = string | number
type Face = { font: hb.Font; upem: number; glyphs: Map<number, GlyphToken[]> }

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

function parsePath(raw: string): GlyphToken[] {
  const tokens: GlyphToken[] = []
  for (const [, cmd, val] of raw.matchAll(/([A-Za-z])|(-?[\d.]+)/g)) {
    tokens.push(cmd ? cmd : Number(val))
  }
  return tokens
}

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
    let tokens = g.face.glyphs.get(g.id)
    if (tokens === undefined) g.face.glyphs.set(g.id, (tokens = parsePath(g.face.font.glyphToPath(g.id))))
    const k = style.size / g.face.upem
    const ax = start + g.x + stretch * i
    let axis = 1
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t]
      if (typeof tok === 'string') {
        axis = 1
        d += tok
      } else {
        axis = 1 - axis
        d += n2(axis ? y - tok * k : ax + tok * k) + ' '
      }
    }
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
  if (!markup.includes('data:image/webp;base64,')) return markup
  const parts = markup.split(/data:image\/webp;base64,([^"]*)/)
  const png = async (webp: string) =>
    'data:image/png;base64,' + (await sharp(Buffer.from(webp, 'base64')).png({ compressionLevel: 1 }).toBuffer()).toString('base64')
  return (await Promise.all(parts.map((part, i) => (i % 2 ? png(part) : part)))).join('')
}

export type RasterOptions = {
  box: ViewBox
  theme: Theme
  art?: Record<string, string>
  pixels: number
  background?: string
  /** Share rasterized pixels across worker processes by content hash. */
  cache?: boolean
}

export type EncodeOptions = {
  format?: PictureFormat
  quality?: number
  resize?: number
  extract?: { left: number; top: number; width: number; height: number }
}

const memoryRasters = new Map<string, Promise<Raster>>()

type GlyphAtlas = {
  cellW: number
  cellH: number
  originX: number
  originY: number
  advance: number
  glyphs: Map<string, Uint8Array>
}

const atlasCache = new Map<string, Promise<GlyphAtlas>>()
const bytesMaskCache = new Map<string, Promise<string>>()

function loadByteAtlas(chars: string, scale: number, strokeWidth: string): Promise<GlyphAtlas> {
  const key = `${chars}:${scale.toFixed(4)}:${strokeWidth}`
  let pending = atlasCache.get(key)
  if (!pending) {
    pending = (async () => {
      const faces = await loadFaces()
      const size = 11.4
      const buf = new hb.Buffer()
      buf.addText('0')
      buf.guessSegmentProperties()
      hb.shape(faces.mono.font, buf)
      const advance = (buf.getGlyphPositions()[0].xAdvance / faces.mono.upem) * size

      const padX = 2
      const padY = 12
      const cellUnitsW = 12
      const cellUnitsH = 16
      const cellW = Math.ceil(cellUnitsW * scale)
      const cellH = Math.ceil(cellUnitsH * scale)
      const stroke = strokeWidth ? ` stroke="#fff" stroke-width="${strokeWidth}"` : ''
      let paths = ''
      for (let i = 0; i < chars.length; i++) {
        const d = outline(chars[i], i * cellUnitsW + padX, padY, faces.mono, faces.cjk, { size, spacing: 0 })
        paths += `<path d="${d}" fill="#fff"${stroke}/>`
      }
      const stripSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${chars.length * cellW}" height="${cellH}" viewBox="0 0 ${chars.length * cellUnitsW} ${cellUnitsH}">${paths}</svg>`
      const { data, info } = await sharp(Buffer.from(stripSvg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      const glyphs = new Map<string, Uint8Array>()
      const stride = info.width * 4
      for (let i = 0; i < chars.length; i++) {
        const bitmap = new Uint8Array(cellW * cellH)
        const xOff = i * cellW
        for (let r = 0; r < cellH; r++) {
          const rowBase = r * stride + xOff * 4
          const dstBase = r * cellW
          for (let c = 0; c < cellW; c++) bitmap[dstBase + c] = data[rowBase + c * 4 + 3]
        }
        glyphs.set(chars[i], bitmap)
      }
      return { cellW, cellH, originX: padX * scale, originY: padY * scale, advance, glyphs }
    })()
    atlasCache.set(key, pending)
  }
  return pending
}

function rasterizeBytesMask(bytesInner: string, box: ViewBox, pixels: number, strokeWidth: string): Promise<string> {
  const key = createHash('sha256')
    .update(`${box.x},${box.y},${box.width},${box.height}:${pixels}:${strokeWidth}:`)
    .update(bytesInner)
    .digest('hex')
    .slice(0, 24)
  let pending = bytesMaskCache.get(key)
  if (!pending) {
    pending = (async () => {
      const rows: { x: number; y: number; textLength: number; text: string }[] = []
      const charSet = new Set<string>()
      for (const [, attrs, rawText] of bytesInner.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)) {
        const text = unescape(rawText)
        rows.push({
          x: Number(attribute(attrs, 'x') ?? 0),
          y: Number(attribute(attrs, 'y') ?? 0),
          textLength: Number(attribute(attrs, 'textLength') ?? 0),
          text,
        })
        for (let i = 0; i < text.length; i++) {
          const ch = text[i]
          if (ch !== ' ' && ch !== '\u00a0') charSet.add(ch)
        }
      }
      const chars = [...charSet].sort().join('')
      const outW = pixels
      const outH = Math.round((pixels * box.height) / box.width)
      const scale = pixels / box.width
      const atlas = await loadByteAtlas(chars, scale, strokeWidth)
      const mask = Buffer.alloc(outW * outH, 0)
      const { cellW, cellH, originX, originY, advance, glyphs } = atlas

      for (const row of rows) {
        if (row.y < box.y - 12 || row.y > box.y + box.height + 12) continue
        const n = row.text.length
        const step = row.textLength && n > 1 ? (row.textLength - advance) / (n - 1) : advance
        const py0 = Math.round((row.y - box.y) * scale - originY)
        const rStart = Math.max(0, -py0)
        const rEnd = Math.min(cellH, outH - py0)
        if (rStart >= rEnd) continue
        for (let i = 0; i < n; i++) {
          const glyph = glyphs.get(row.text[i])
          if (!glyph) continue
          const px0 = Math.round((row.x + i * step - box.x) * scale - originX)
          const cStart = Math.max(0, -px0)
          const cEnd = Math.min(cellW, outW - px0)
          if (cStart >= cEnd) continue
          for (let r = rStart; r < rEnd; r++) {
            const dstRow = (py0 + r) * outW + px0
            const srcRow = r * cellW
            for (let c = cStart; c < cEnd; c++) {
              const a = glyph[srcRow + c]
              if (a > mask[dstRow + c]) mask[dstRow + c] = a
            }
          }
        }
      }
      const png = await sharp(mask, { raw: { width: outW, height: outH, channels: 1 } })
        .png({ compressionLevel: 1 })
        .toBuffer()
      return png.toString('base64')
    })()
    bytesMaskCache.set(key, pending)
  }
  return pending
}

/**
 * Replaces `<g id="bytes" class="bytes">...</g>` and `<use href="#bytes" .../>`
 * with pre-rasterized 1-channel PNG luminance masks so librsvg doesn't parse
 * megabytes of hex glyph paths on every header render.
 */
async function replaceBytesWithMask(markup: string, box: ViewBox, pixels: number): Promise<string> {
  const bytesMatch = /<g id="([^"]+)" class="bytes">([\s\S]*?)<\/g>/.exec(markup)
  if (!bytesMatch) return markup
  const [, id, bytesInner] = bytesMatch
  const useRe = new RegExp(`<use href="#${id}"([^>]*)\\/>`, 'g')
  const uses = [...markup.matchAll(useRe)]
  if (uses.length === 0) return markup

  const strokeWidths = new Set<string>()
  for (const m of uses) strokeWidths.add(attribute(m[1], 'stroke-width') ?? '')

  const masks = new Map<string, string>()
  await Promise.all(
    [...strokeWidths].map(async (sw) => {
      masks.set(sw, await rasterizeBytesMask(bytesInner, box, pixels, sw))
    })
  )

  const { x, y, width, height } = box
  const maskId = (sw: string) => (sw ? `${id}-mask-${sw.replace(/[^a-zA-Z0-9]/g, '_')}` : `${id}-mask`)
  const maskDefs = [...masks.entries()]
    .map(
      ([sw, b64]) =>
        `<mask id="${maskId(sw)}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${width}" height="${height}">` +
        `<image href="data:image/png;base64,${b64}" x="${x}" y="${y}" width="${width}" height="${height}"/></mask>`
    )
    .join('')

  return markup
    .replace(bytesMatch[0], maskDefs)
    .replace(useRe, (_, attrs) => {
      const fill = attribute(attrs, 'fill') ?? '#fff'
      const opacity = attribute(attrs, 'opacity')
      const sw = attribute(attrs, 'stroke-width') ?? ''
      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"${opacity ? ` opacity="${opacity}"` : ''} mask="url(#${maskId(sw)})"/>`
    })
}

async function buildSvg(markup: string, { box, theme, art = {}, pixels, background }: RasterOptions): Promise<string> {
  const vars = PAGE[theme]
  const { x, y, width, height } = box
  const withMasks = await replaceBytesWithMask(await embedAsPng(markup), box, pixels)
  const body = await flatten(withMasks, theme, vars, art)
  const bg = background === 'none' ? '' : `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${background ?? vars['--hero']}"/>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${Math.round((pixels * height) / width)}" viewBox="${x} ${y} ${width} ${height}">` +
    `${bg}${body}</svg>`
  )
}

function rasterKey(markup: string, { box, theme, art = {}, pixels, background }: RasterOptions): string {
  const h = createHash('sha256')
  h.update(theme).update('\0').update(String(pixels)).update('\0').update(background ?? '').update('\0')
  h.update(`${box.x},${box.y},${box.width},${box.height}`).update('\0').update(markup)
  for (const k of Object.keys(art).sort()) h.update('\0').update(k).update('=').update(art[k])
  return h.digest('hex').slice(0, 24)
}

/** Rasterizes SVG markup once into raw pixels so multiple sizes/formats can share it. */
export async function renderPictureRaw(markup: string, opts: RasterOptions): Promise<Raster> {
  const rasterize = async (): Promise<Raster> => {
    const svg = await buildSvg(markup, opts)
    const { data, info } = await sharp(Buffer.from(svg), { unlimited: true }).raw().toBuffer({ resolveWithObject: true })
    return { data, width: info.width, height: info.height, channels: info.channels }
  }
  if (!opts.cache) return rasterize()
  const key = rasterKey(markup, opts)
  let pending = memoryRasters.get(key)
  if (!pending) {
    pending = rasterize()
    memoryRasters.set(key, pending)
  }
  return pending
}

function encodePipeline(pipeline: sharp.Sharp, format: PictureFormat, quality: number): Promise<Buffer> {
  if (format === 'webp') return pipeline.webp({ quality, effort: 2 }).toBuffer()
  if (format === 'avif') return pipeline.avif({ quality, effort: 2 }).toBuffer()
  if (format === 'png') return pipeline.png({ compressionLevel: 1 }).toBuffer()
  return pipeline.jpeg({ quality }).toBuffer()
}

/** Encodes a rasterized picture, optionally resizing or cropping first. */
export function encodePicture(raster: Raster, { format = 'webp', quality = 74, resize, extract }: EncodeOptions = {}): Promise<Buffer> {
  let pipeline = sharp(raster.data, { raw: { width: raster.width, height: raster.height, channels: raster.channels } })
  if (extract) pipeline = pipeline.extract(extract)
  if (resize) pipeline = pipeline.resize(resize)
  return encodePipeline(pipeline, format, quality)
}

/** The colour of the bytes phones draw as text. Keep in step with `.phone-bytes` in app/theme.css. */
const BYTES: Record<Theme, [number, number, number]> = { night: [0x3a, 0xa9, 0x9f], day: [0x2b, 0x15, 0x00] }

/**
 * The light on the bytes, as a see-through picture to lay over them. Phones
 * draw the bytes as text in one colour, so that they're sharp; this turns them
 * into the drawing's colours. It is smooth, so a small image will do.
 *
 * Drawing `ground` once with every byte solid and once with none gives the two
 * colours each spot should show, and from them its tint and how much it hides.
 * `books`, which end where the picture ends, are in it as a blur, to show until
 * the sharp ones arrive.
 */
export async function renderVeil(ground: string, { box, theme, pixels, books }: { box: ViewBox; theme: Theme; pixels: number; books?: Raster }): Promise<Buffer> {
  const { x, y, width, height } = box
  const draw = (bytes: (fill: string) => string) =>
    renderPictureRaw(
      ground
        .replace(/<g id="bytes"[\s\S]*?<\/g>/, '')
        .replace(/<use href="#bytes"([^>]*)\/>/g, (_, attrs) => bytes(attrs)),
      { box, theme, pixels }
    )
  const solid = await draw((attrs) => `<rect x="${x}" y="${y}" width="${width}" height="${height}"${attrs}/>`)
  const empty = await draw(() => '')
  const text = BYTES[theme]
  const page = [1, 3, 5].map((i) => parseInt(PAGE[theme]['--hero'].slice(i, i + 2), 16))
  const range = text.map((t, i) => t - page[i])
  // The channel where bytes and page differ most
  const main = range.reduce((best, r, i) => (Math.abs(r) > Math.abs(range[best]) ? i : best), 0)
  const size = { width: solid.width, height: solid.height }
  const veil = Buffer.alloc(size.width * size.height * 4)
  for (let p = 0; p < size.width * size.height; p++) {
    const at = (r: Raster, c: number) => r.data[p * r.channels + c]
    const shown = Math.max(0, Math.min(0.98, (at(solid, main) - at(empty, main)) / range[main]))
    for (let c = 0; c < 3; c++) veil[p * 4 + c] = Math.max(0, Math.min(255, Math.round((at(solid, c) - text[c] * shown) / (1 - shown))))
    veil[p * 4 + 3] = Math.round(255 * (1 - shown))
  }
  let picture = sharp(veil, { raw: { ...size, channels: 4 } })
  if (books) {
    const small = { width: pixels, height: Math.round((pixels * books.height) / books.width) }
    const blurred = await sharp(books.data, { raw: { width: books.width, height: books.height, channels: 4 } }).resize({ ...small, fit: 'fill' }).blur(2).raw().toBuffer()
    // Keep the blur inside the books' edges, or it glows around the sharp ones
    for (let i = 3; i < blurred.length; i += 4) blurred[i] = Math.max(0, 2 * blurred[i] - 255)
    picture = picture.composite([{ input: blurred, raw: { ...small, channels: 4 }, left: 0, top: size.height - small.height }])
  }
  return picture.avif({ quality: 50, effort: 4 }).toBuffer()
}

/** Draws SVG markup as an image `pixels` wide. `art` holds the covers' artwork by slug. */
export async function renderPicture(
  markup: string,
  {
    box,
    theme,
    art = {},
    pixels,
    quality = 74,
    format = 'webp',
    background,
  }: { box: ViewBox; theme: Theme; art?: Record<string, string>; pixels: number; quality?: number; format?: PictureFormat; background?: string }
): Promise<Buffer> {
  const svg = await buildSvg(markup, { box, theme, art, pixels, background })
  return encodePipeline(sharp(Buffer.from(svg), { unlimited: true }), format, quality)
}
