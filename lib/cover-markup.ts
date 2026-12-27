import type { Layout } from '@/components/book-cover-art'
import { TRACKING } from './title-metrics'

/*
 * A post's cover as SVG markup on a 200 x 300 board. It is a string, not JSX,
 * because the same cover is also laid onto the 3D books in the home header.
 * The artwork itself is referenced from <CoverArtDefs> with <use>, so a page
 * that shows a cover several times only carries its drawing once.
 */

export type CoverFace = {
  slug: string
  bg: string
  ink: string
  accent: string
  layout: Layout
  /** Title, already broken into lines that fit at `size`. */
  lines: string[]
  size: number
  /** Short Chinese story titles are set as large as the board allows. */
  poster: boolean
  /** Address shown at the foot, e.g. 0x000B80. */
  offset: string
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const n = (x: number) => String(Math.round(x * 100) / 100)

export function coverMarkup(c: CoverFace, { foot = true }: { foot?: boolean } = {}): string {
  const art = (x: number, y: number, size: number) =>
    `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 100 100"><use href="#art-${c.slug}"/></svg>`
  const title = (y: number) =>
    c.lines
      .map((l, i) => `<text class="cv-t" x="13" y="${n(y + i * c.size)}" font-size="${n(c.size)}" letter-spacing="${n(c.size * TRACKING)}">${escapeHtml(l)}</text>`)
      .join('')

  let body: string
  if (c.poster) {
    const text = c.lines.join('')
    const two = Array.from(text).length <= 2
    body =
      `<text class="cv-t" x="100" y="${two ? 82 : 67}" font-size="${two ? 82 : 43}" text-anchor="middle"${two && Array.from(text).length === 2 ? ' textLength="172" lengthAdjust="spacing"' : ''}>${escapeHtml(text)}</text>` +
      art(14, 99, 172)
  } else if (c.layout === 'framed') {
    body = title(14 + c.size * 0.78) + art(14, 98, 172) + '<rect x="14" y="98" width="172" height="172" fill="none" stroke="var(--ink)" stroke-width="1.1"/>'
  } else if (c.layout === 'inset') {
    const top = 270 - (c.lines.length - 1) * c.size
    body = art(14, 12, 172) + title(top) + `<rect x="14" y="${n(top - c.size * 1.12)}" width="172" height="1.1" fill="var(--ink)"/>`
  } else {
    body = art(0, 0, 200) + title(200 + c.size * 1.12)
  }
  const footer = foot
    ? `<text class="cv-f" x="14" y="289" font-size="8.6">Linghao Zhang</text><text class="cv-f cv-m" x="186" y="289" font-size="8.2" text-anchor="end">${c.offset}</text>`
    : ''
  return `<g style="--bg:${c.bg};--ink:${c.ink};--accent:${c.accent}"><rect width="200" height="300" fill="${c.bg}"/>${body}${footer}</g>`
}
