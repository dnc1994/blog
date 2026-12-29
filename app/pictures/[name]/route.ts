import { coverFor } from '@/components/book-cover'
import { byteDefsMarkup } from '@/components/byte-ground'
import { pileDrawing } from '@/components/friends-pile'
import { STAGE_BOX, STAGE_GROUND, stageDrawing } from '@/components/home-stage'
import { GROUND_BOX, GROUND_PHONE_BOX, headerGround } from '@/components/page-header'
import { SHELF_BOX, SHELF_GROUND, shelfDrawing } from '@/components/shelf'
import { pinnedPosts } from '@/app/featured'
import { getCovers } from '@/lib/covers'
import { renderPicture } from '@/lib/picture'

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
  return renderPicture(`<defs>${await byteDefsMarkup(STAGE_GROUND)}</defs>${markup}`, { box: STAGE_BOX, theme, art, ...SIZES[size] })
}

async function shelf(theme: Theme, size: Size) {
  const { markup } = shelfDrawing(await getCovers())
  return renderPicture(`<defs>${await byteDefsMarkup(SHELF_GROUND)}</defs>${markup}`, { box: SHELF_BOX, theme, ...SIZES[size] })
}

const ground = async (theme: Theme, size: Size) =>
  renderPicture(await headerGround(), {
    theme,
    ...(size === '.webp'
      ? { box: GROUND_BOX, pixels: 2880, quality: 50 }
      : { box: GROUND_PHONE_BOX, pixels: 1440, quality: 40, format: SIZES[size].format }),
  })

for (const [name, draw] of Object.entries({ home, shelf, ground }))
  for (const theme of ['night', 'day'] as const)
    for (const size of Object.keys(SIZES) as Size[]) PICTURES[`${name}-${theme}${size}`] = () => draw(theme, size)

export const generateStaticParams = () => Object.keys(PICTURES).map((name) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  return new Response(new Uint8Array(await PICTURES[name]()), { headers: { 'Content-Type': `image/${name.split('.').pop()}` } })
}
