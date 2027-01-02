import { coverFor } from '@/components/book-cover'
import { byteDefsMarkup } from '@/components/byte-ground'
import { pileDrawing } from '@/components/friends-pile'
import { STAGE_BOOKS_BOX, STAGE_BOX, STAGE_GROUND, stageDrawing } from '@/components/home-stage'
import { GROUND_BOX, GROUND_PHONE_BOX, headerGround } from '@/components/page-header'
import { SHELF_BOOKS_BOX, SHELF_BOX, SHELF_GROUND, SHELF_PARTS, shelfDrawing } from '@/components/shelf'
import { pinnedPosts } from '@/app/featured'
import { getCovers } from '@/lib/covers'
import { encodePicture, renderPicture, renderPictureRaw, renderVeil } from '@/lib/picture'

/** Header drawings as images for touch devices, made during the build. */
export const dynamic = 'force-static'
export const dynamicParams = false

/** Image widths, and how hard the images are squeezed. Phones have slower connections, and get the small ones. */
const SIZES = {
  '.webp': { pixels: 2160, quality: 74, format: 'webp' },
  '-small.webp': { pixels: 1880, quality: 50, format: 'webp' },
} as const

type Theme = 'night' | 'day'
type Size = keyof typeof SIZES

const PICTURES: Record<string, () => Promise<Buffer>> = {
  'friends.webp': () => friends('webp', 74),
  'friends.avif': () => friends('avif', 45),
}

async function friends(format: 'webp' | 'avif', quality: number) {
  const { markup, box } = await pileDrawing()
  return renderPicture(markup, { box, theme: 'night', pixels: 1200, background: '#24837B', format, quality })
}

async function homeDrawing(theme: Theme) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const pinned = pinnedPosts(await getCovers())
  const art = Object.fromEntries(pinned.map((p) => [p.slug, renderToStaticMarkup(coverFor(p.slug, p.title).art)]))
  return { ...(await stageDrawing(pinned, theme === 'night' ? 'table' : 'rows')), art }
}

/**
 * The books without the bytes, for phones. Bytes make a picture large: with
 * them in it, either they or the covers ended up blurred.
 */
async function homeBooks(theme: Theme) {
  const { books, art } = await homeDrawing(theme)
  // The open book is cut into strips. Each has to be drawn whole before it is clipped, or its edges show as hairlines.
  const whole = books.replace(/<g clip-path="[^"]*">/g, (g) => g.replace('>', ' opacity=".999">'))
  return renderPictureRaw(whole, { box: STAGE_BOOKS_BOX, theme, art, pixels: 2880, background: 'none', cache: true })
}

async function shelfBooks(theme: Theme) {
  const { books } = shelfDrawing(await getCovers())
  return renderPictureRaw(books, { box: SHELF_BOOKS_BOX, theme, pixels: 2880, background: 'none', cache: true })
}

async function shelfPart(theme: Theme, part: keyof typeof SHELF_PARTS) {
  const raster = await shelfBooks(theme)
  const scale = raster.width / SHELF_BOOKS_BOX.width
  const { x, width } = SHELF_PARTS[part]
  return encodePicture(raster, { format: 'avif', quality: 36, extract: { left: x * scale, top: 0, width: width * scale, height: raster.height } })
}

/** The light on a phone's bytes, with the books blurred into it. */
const VEILS: Record<string, (theme: Theme) => Promise<Buffer>> = {
  home: async (theme) => renderVeil((await homeDrawing(theme)).ground, { box: STAGE_BOX, theme, pixels: 480, books: await homeBooks(theme) }),
  shelf: async (theme) => renderVeil(shelfDrawing(await getCovers()).ground, { box: SHELF_BOX, theme, pixels: 480, books: await shelfBooks(theme) }),
  ground: async (theme) => renderVeil(await headerGround(), { box: GROUND_PHONE_BOX, theme, pixels: 240 }),
}

async function home(theme: Theme, size: Size) {
  const { markup, art } = await homeDrawing(theme)
  const raster = await renderPictureRaw(`<defs>${await byteDefsMarkup(STAGE_GROUND)}</defs>${markup}`, {
    box: STAGE_BOX,
    theme,
    art,
    pixels: SIZES['.webp'].pixels,
    cache: true,
  })
  const { pixels, quality, format } = SIZES[size]
  return encodePicture(raster, { format, quality, resize: pixels === raster.width ? undefined : pixels })
}

async function shelf(theme: Theme, size: Size) {
  const { markup } = shelfDrawing(await getCovers())
  const raster = await renderPictureRaw(`<defs>${await byteDefsMarkup(SHELF_GROUND)}</defs>${markup}`, {
    box: SHELF_BOX,
    theme,
    pixels: SIZES['.webp'].pixels,
    cache: true,
  })
  const { pixels, quality, format } = SIZES[size]
  return encodePicture(raster, { format, quality, resize: pixels === raster.width ? undefined : pixels })
}

async function ground(theme: Theme, size: Size) {
  const raster = await renderPictureRaw(await headerGround(), {
    box: GROUND_BOX,
    theme,
    pixels: 2880,
    cache: true,
  })
  if (size === '.webp') return encodePicture(raster, { format: 'webp', quality: 50 })
  const scale = raster.width / GROUND_BOX.width
  return encodePicture(raster, {
    format: SIZES[size].format,
    quality: 40,
    extract: {
      left: Math.round((GROUND_PHONE_BOX.x - GROUND_BOX.x) * scale),
      top: 0,
      width: Math.round(GROUND_PHONE_BOX.width * scale),
      height: raster.height,
    },
  })
}

for (const [name, draw] of Object.entries({ home, shelf, ground }))
  for (const theme of ['night', 'day'] as const)
    for (const size of Object.keys(SIZES) as Size[]) PICTURES[`${name}-${theme}${size}`] = () => draw(theme, size)

for (const theme of ['night', 'day'] as const) {
  for (const [name, draw] of Object.entries(VEILS)) PICTURES[`${name}-${theme}-veil.avif`] = () => draw(theme)
  PICTURES[`home-${theme}-books.avif`] = async () => encodePicture(await homeBooks(theme), { format: 'avif', quality: 40 })
  for (const part of ['books', 'rest'] as const) PICTURES[`shelf-${theme}-${part}.avif`] = () => shelfPart(theme, part)
}

export const generateStaticParams = () => Object.keys(PICTURES).map((name) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  return new Response(new Uint8Array(await PICTURES[name]()), { headers: { 'Content-Type': `image/${name.split('.').pop()}` } })
}
