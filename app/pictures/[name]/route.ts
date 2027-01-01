import { coverFor } from '@/components/book-cover'
import { byteDefsMarkup } from '@/components/byte-ground'
import { pileDrawing } from '@/components/friends-pile'
import { STAGE_BOX, STAGE_GROUND, stageDrawing } from '@/components/home-stage'
import { GROUND_BOX, GROUND_PHONE_BOX, headerGround } from '@/components/page-header'
import { SHELF_BOX, SHELF_GROUND, shelfDrawing } from '@/components/shelf'
import { pinnedPosts } from '@/app/featured'
import { getCovers } from '@/lib/covers'
import { encodePicture, renderPicture, renderPictureRaw } from '@/lib/picture'

/** Header drawings as images for touch devices, made during the build. */
export const dynamic = 'force-static'
export const dynamicParams = false

/** Image widths, and how hard the images are squeezed. Phones have slower connections, and get the small ones. */
const SIZES = {
  '.webp': { pixels: 2160, quality: 74, format: 'webp' },
  '-small.webp': { pixels: 1880, quality: 50, format: 'webp' },
  '-small.avif': { pixels: 1880, quality: 27, format: 'avif' },
} as const

type Theme = 'night' | 'day'
type Size = keyof typeof SIZES

const PICTURES: Record<string, () => Promise<Buffer>> = {
  'friends.webp': async () => {
    const { markup, box } = await pileDrawing()
    return renderPicture(markup, { box, theme: 'night', pixels: 1200, background: '#24837B' })
  },
}

async function home(theme: Theme, size: Size) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const pinned = pinnedPosts(await getCovers())
  const { markup } = await stageDrawing(pinned, theme === 'night' ? 'table' : 'rows')
  const art = Object.fromEntries(pinned.map((p) => [p.slug, renderToStaticMarkup(coverFor(p.slug, p.title).art)]))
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

export const generateStaticParams = () => Object.keys(PICTURES).map((name) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  return new Response(new Uint8Array(await PICTURES[name]()), { headers: { 'Content-Type': `image/${name.split('.').pop()}` } })
}
