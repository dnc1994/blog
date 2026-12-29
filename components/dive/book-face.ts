// Canvas textures in the site's own type: a post's cover, drawn from the same
// measurements as lib/cover-markup.ts (a 200 x 300 board), big lettering, and
// the bytes each book trails behind it.

import type { CoverFace } from '@/lib/cover-markup'
import { textWidth, TRACKING } from '@/lib/title-metrics'

type Three = typeof import('three')

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.body).getPropertyValue(name).trim() || fallback
const titleFont = () => cssVar('--font-title', 'system-ui, sans-serif')
const monoFont = () => cssVar('--font-mono', 'ui-monospace, monospace')

/** Canvas text doesn't wait for fonts, so fetch every piece the titles need first. */
export async function loadFonts(text: string) {
  await Promise.all([
    document.fonts.load(`800 40px ${titleFont()}`, text),
    document.fonts.load(`600 12px ${monoFont()}`, '0123456789ABCDEFx'),
  ]).catch(() => {})
}

function canvasTexture(THREE: Three, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return { ctx: canvas.getContext('2d')!, tex }
}

/** A line of title type, tracked like the site's; maxWidth covers browsers without canvas letterSpacing. */
function titleLine(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  ctx.font = `800 ${size}px ${titleFont()}`
  ctx.letterSpacing = `${size * TRACKING}px`
  ctx.fillText(text, x, y, textWidth(text) * size * 1.01 + size * 0.03)
  ctx.letterSpacing = '0px'
}

/**
 * A cover `width` pixels wide. The artwork is read from the hidden
 * <svg data-cover> elements that dive-experience renders.
 */
export function coverTexture(THREE: Three, face: CoverFace, width: number) {
  const { ctx, tex } = canvasTexture(THREE, width, width * 1.5)
  const { bg, ink, accent, layout, lines, size, poster } = face
  ctx.scale(width / 200, width / 200)

  const paint = (image?: HTMLImageElement) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 200, 300)
    const art = (x: number, y: number, s: number) => image && ctx.drawImage(image, x, y, s, s)
    ctx.fillStyle = ink
    const title = (y: number) => lines.forEach((l, i) => titleLine(ctx, l, 13, y + i * size, size))
    if (poster) {
      const chars = Array.from(lines.join(''))
      const big = chars.length <= 2
      ctx.font = `900 ${big ? 82 : 43}px ${titleFont()}`
      if (chars.length === 2) {
        ctx.fillText(chars[0], 14, 82)
        ctx.fillText(chars[1], 104, 82)
      } else {
        ctx.textAlign = 'center'
        ctx.fillText(chars.join(''), 100, big ? 82 : 67, 172)
        ctx.textAlign = 'left'
      }
      art(14, 99, 172)
    } else if (layout === 'framed') {
      title(14 + size * 0.78)
      art(14, 98, 172)
      ctx.strokeStyle = ink
      ctx.lineWidth = 1.1
      ctx.strokeRect(14, 98, 172, 172)
    } else if (layout === 'inset') {
      const top = 270 - (lines.length - 1) * size
      art(14, 12, 172)
      title(top)
      ctx.fillRect(14, top - size * 1.12, 172, 1.1)
    } else {
      art(0, 0, 200)
      title(200 + size * 1.12)
    }
    ctx.font = `600 8.6px ${cssVar('--font-sans', 'system-ui')}`
    ctx.fillText('Linghao Zhang', 14, 289)
    ctx.font = `600 8.2px ${monoFont()}`
    ctx.textAlign = 'right'
    ctx.fillText(face.offset, 186, 289)
    ctx.textAlign = 'left'
    // the hinge
    ctx.fillStyle = 'rgba(0,0,0,.2)'
    ctx.fillRect(6, 0, 1.2, 300)
    ctx.fillStyle = 'rgba(255,255,255,.16)'
    ctx.fillRect(7.2, 0, 1.2, 300)
  }

  paint()
  const svg = document.querySelector<SVGSVGElement>(`svg[data-cover="${CSS.escape(face.slug)}"]`)
  if (svg) {
    const clone = svg.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', String(width))
    clone.setAttribute('height', String(width))
    const markup = new XMLSerializer()
      .serializeToString(clone)
      .replace(/var\(--ink\)/g, ink)
      .replace(/var\(--accent\)/g, accent)
      .replace(/var\(--bg\)/g, bg)
    const image = new Image()
    image.onload = () => {
      paint(image)
      tex.needsUpdate = true
    }
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup)
  }
  return tex
}

/** Lines of title type, cropped to the text. Width and height are in em. */
export function titleTexture(THREE: Three, lines: string[], color: string, px: number) {
  const w = Math.max(...lines.map(textWidth)) + 0.12
  const h = lines.length * 0.98 + 0.24
  const { ctx, tex } = canvasTexture(THREE, w * px, h * px)
  ctx.fillStyle = color
  lines.forEach((l, i) => titleLine(ctx, l, 0.05 * px, (0.86 + i * 0.98) * px, px))
  return { tex, w, h }
}

const encoder = new TextEncoder()

/** The bytes of `text` in one long row that tiles, some lit and most faint. */
export function byteTexture(THREE: Three, text: string, seed: number) {
  const cells = 40
  const { ctx, tex } = canvasTexture(THREE, 1024, 32)
  const bytes = encoder.encode(text)
  let s = seed * 7919 + 1
  const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  ctx.font = `600 17px ${monoFont()}`
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  for (let i = 0; i < cells; i++) {
    ctx.globalAlpha = 0.3 + 0.7 * rand() ** 3
    ctx.fillText(bytes[i % bytes.length].toString(16).padStart(2, '0').toUpperCase(), (i * 1024) / cells, 17)
  }
  tex.wrapS = THREE.RepeatWrapping
  return tex
}
