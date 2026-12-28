import { coverFor } from '@/components/book-cover'
import { byteDefsMarkup } from '@/components/byte-ground'
import { bytePatch, clamp01, seeded } from '@/lib/bytes'
import { renderPicture } from '@/lib/picture'

const GRID = { cols: 40, rows: 56 }

export const ART_BOX = { x: 0, y: 0, width: 720, height: 612 }

/** Image widths by file suffix; phones show the art about 390 points wide. */
export const ART_SIZES = { '': 1440, '-small': 780 }

export const articleArtSrc = (slug: string, size: keyof typeof ART_SIZES = '') => `/pictures/posts/${slug}${size}.webp`

/**
 * The art page of an opened article: the cover's artwork at full height,
 * with only its bottom edge breaking into bytes so the picture stays readable.
 * Always an image (app/pictures/posts): drawn live, it took as long to show as
 * the rest of the article together.
 */
export async function articleArt(slug: string, title: string, pixels: number): Promise<Buffer> {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { palette, art } = coverFor(slug, title)
  const patch = bytePatch(GRID, (_, y) => Math.pow(clamp01((y - 440) / 150), 1.3), seeded(slug.length + 7))
  const markup =
    `<defs>${await byteDefsMarkup({ rows: GRID.rows })}<clipPath id="jag"><path d="${patch}"/></clipPath></defs>` +
    `<g style="--bg:${palette.bg};--ink:${palette.ink};--accent:${palette.accent}">` +
    `<svg x="90" y="64" width="540" height="540" viewBox="0 0 100 100"><use href="#art-${slug}"/></svg></g>` +
    '<g clip-path="url(#jag)" style="mix-blend-mode:multiply"><g><rect width="720" height="612" fill="#080B0B"/><use href="#bytes" fill="#fff" stroke="#fff" stroke-width=".5"/></g></g>' +
    '<g clip-path="url(#jag)"><use href="#bytes" fill="#3AA99F" opacity=".34"/></g>'
  return renderPicture(markup, {
    box: ART_BOX,
    theme: 'night',
    art: { [slug]: renderToStaticMarkup(art) },
    pixels,
    quality: 60,
    background: palette.bg,
  })
}
