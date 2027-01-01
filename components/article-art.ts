import { coverFor } from '@/components/book-cover'
import { byteDefsMarkup } from '@/components/byte-ground'
import { bytePatch, clamp01, seeded } from '@/lib/bytes'
import { contrast } from '@/lib/contrast'
import { LINES } from '@/lib/covers'
import { toHex } from '@/lib/dump'
import { encodePicture, renderPicture, renderPictureRaw, type Raster } from '@/lib/picture'
import { textWidth, TRACKING, wrapTitle } from '@/lib/title-metrics'

const GRID = { cols: 40, rows: 56 }
/** bytePatch is zero for y <= 440 (rows 0..39); only the bottom 16 rows are ever visible. */
const BYTE_BAND = { x: 0, y: 440, width: 720, height: 172 }
const BYTE_START_ROW = 40

export const ART_BOX = { x: 0, y: 0, width: 720, height: 612 }

/** Image widths by file suffix; phones show the art up to 430 points wide, with 3 pixels to a point. */
export const ART_SIZES = { '': 1440, '-phone': 1290 }

export const articleArtSrc = (slug: string, size: keyof typeof ART_SIZES = '') => `/pictures/posts/${slug}${size}.webp`

type Palette = { bg: string; ink: string; accent: string }

/** The title page takes the cover's accent, and whichever cover colour reads best on it. */
export function pageInk({ bg, ink, accent }: Palette): string {
  const inks = [bg, ink, '#100F0F', '#FFFCF0']
  return inks.find((c) => contrast(c, accent) >= 6) ?? inks.sort((a, b) => contrast(b, accent) - contrast(a, accent))[0]
}

/** Largest size at which the title fits a box, with line height .94. */
export function titleSize(title: string, width: number, height: number, max: number): number {
  for (let size = max; size > 24; size -= 2) {
    const lines = wrapTitle(title, size, width)
    if (lines.length * size * 0.94 <= height && lines.every((l) => textWidth(l) * size <= width)) return size
  }
  return 24
}

const byteLayersCache = new Map<number, Promise<{ multiply: string; teal: string }>>()

/**
 * The bottom byte band is identical for every article; rasterizing its two layers
 * once avoids flattening and rasterizing 4.7 MB of hex paths for every post.
 */
function byteBandLayers(pixels: number): Promise<{ multiply: string; teal: string }> {
  let pending = byteLayersCache.get(pixels)
  if (!pending) {
    pending = (async () => {
      const defs = `<defs>${await byteDefsMarkup({ rows: GRID.rows, fromRow: BYTE_START_ROW })}</defs>`
      const [multiplyBuf, tealBuf] = await Promise.all([
        renderPicture(`${defs}<use href="#bytes" fill="#fff" stroke="#fff" stroke-width=".5"/>`, {
          box: BYTE_BAND,
          theme: 'night',
          pixels,
          format: 'png',
          background: '#080B0B',
        }),
        renderPicture(`${defs}<use href="#bytes" fill="#3AA99F" opacity=".34"/>`, {
          box: BYTE_BAND,
          theme: 'night',
          pixels,
          format: 'png',
          background: 'none',
        }),
      ])
      return { multiply: multiplyBuf.toString('base64'), teal: tealBuf.toString('base64') }
    })()
    byteLayersCache.set(pixels, pending)
  }
  return pending
}

/**
 * The cover's artwork at full height, with only its bottom edge breaking into
 * bytes so the picture stays readable.
 */
async function artMarkup(slug: string, { bg, ink, accent }: Palette, pixels: number): Promise<string> {
  const patch = bytePatch(GRID, (_, y) => Math.pow(clamp01((y - 440) / 150), 1.3), seeded(slug.length + 7))
  const { multiply, teal } = await byteBandLayers(pixels)
  const { x, y, width, height } = BYTE_BAND
  return (
    `<defs><clipPath id="jag"><path d="${patch}"/></clipPath></defs>` +
    `<rect width="720" height="612" fill="${bg}"/>` +
    `<g style="--bg:${bg};--ink:${ink};--accent:${accent}">` +
    `<svg x="90" y="64" width="540" height="540" viewBox="0 0 100 100"><use href="#art-${slug}"/></svg></g>` +
    `<g clip-path="url(#jag)" style="mix-blend-mode:multiply"><image href="data:image/png;base64,${multiply}" x="${x}" y="${y}" width="${width}" height="${height}"/></g>` +
    `<g clip-path="url(#jag)"><image href="data:image/png;base64,${teal}" x="${x}" y="${y}" width="${width}" height="${height}"/></g>`
  )
}

async function cover(slug: string, title: string, pixels: number) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { palette, art } = coverFor(slug, title)
  return { palette, markup: await artMarkup(slug, palette, pixels), art: { [slug]: renderToStaticMarkup(art) } }
}

const artRasters = new Map<string, { raster: Promise<Raster>; uses: number }>()
const ART_SIZE_COUNT = Object.keys(ART_SIZES).length

/**
 * The art page of an opened article. Always an image (app/pictures/posts):
 * drawn live, it took as long to show as the rest of the article together.
 */
export async function articleArt(slug: string, title: string, pixels: number): Promise<Buffer> {
  const full = ART_SIZES['']
  let entry = artRasters.get(slug)
  if (!entry) {
    entry = {
      raster: cover(slug, title, full).then(({ markup, art }) => renderPictureRaw(markup, { box: ART_BOX, theme: 'night', art, pixels: full })),
      uses: 0,
    }
    artRasters.set(slug, entry)
  }
  entry.uses++
  const raster = await entry.raster
  if (entry.uses >= ART_SIZE_COUNT) artRasters.delete(slug)
  return encodePicture(raster, { format: 'webp', quality: 60, resize: pixels === full ? undefined : pixels })
}

export const CARD = { x: 0, y: 0, width: 1200, height: 630 }

export const cardSrc = (slug: string) => `/pictures/social/${slug}.jpg`

const FOLD = 600
const MARGIN = 52
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A card's title: its line breaks, type size and line height. Chinese gets more air, and no character alone on the last line. */
function cardTitle(slug: string, title: string, width: number) {
  const leading = /[\u3400-\u9fff]/.test(title) ? 1.06 : 0.94
  for (let size = 104; ; size -= 2) {
    const lines = LINES[slug] ?? wrapTitle(title, size, width)
    const fits = lines.length * size * leading <= 400 && lines.every((l) => textWidth(l) * size <= width)
    if ((fits && Array.from(lines[lines.length - 1]).length > 1) || size <= 24) return { lines, size, leading: size * leading }
  }
}

/** What a shared link to an article shows: the opened book, art left and title right. */
export async function articleCard(slug: string, title: string, coverSlug = slug): Promise<Buffer> {
  const { palette, markup, art } = await cover(coverSlug, title, ART_BOX.width)
  const ink = pageInk(palette)
  const [x, width] = [FOLD + MARGIN, CARD.width - FOLD - 2 * MARGIN]
  const { lines, size, leading } = cardTitle(slug, title, width)
  const line = (text: string, y: number) =>
    `<text class="cv-t" x="${x}" y="${y.toFixed(1)}" font-size="${size}" letter-spacing="${(TRACKING * size).toFixed(2)}">${escape(text)}</text>`
  const below = 54 + size * 0.94 + (lines.length - 1) * leading
  const stop = (offset: number, color: string, opacity: number) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`
  const page =
    `<defs><linearGradient id="art-shade">${stop(0.84, '#000', 0)}${stop(1, '#000', 0.38)}</linearGradient>` +
    `<linearGradient id="page-shade">${stop(0, '#0a0e1e', 0.42)}${stop(0.05, '#0a0e1e', 0.1)}${stop(0.13, '#fff', 0.16)}${stop(0.32, '#fff', 0)}</linearGradient></defs>` +
    `<svg width="${FOLD}" height="${CARD.height}" viewBox="0 0 720 612" preserveAspectRatio="xMidYMax slice">${markup}</svg>` +
    `<rect width="${FOLD}" height="${CARD.height}" fill="url(#art-shade)"/>` +
    `<rect x="${FOLD}" width="${CARD.width - FOLD}" height="${CARD.height}" fill="${palette.accent}"/>` +
    `<rect x="${FOLD}" width="${CARD.width - FOLD}" height="${CARD.height}" fill="url(#page-shade)"/>` +
    `<g style="--ink:${ink}">${lines.map((l, i) => line(l, 54 + size * 0.78 + i * leading)).join('')}</g>` +
    `<g fill="${ink}"><text class="cv-m" x="${x}" y="${(below + 34).toFixed(1)}" font-size="17">${toHex(title, 16)}</text>` +
    `<text x="${x}" y="${CARD.height - MARGIN}" font-size="28">linghao.io</text></g>`
  return renderPicture(page, { box: CARD, theme: 'night', art, pixels: CARD.width, quality: 86, format: 'jpeg' })
}
