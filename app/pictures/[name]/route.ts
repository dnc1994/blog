import { coverFor } from '@/components/book-cover'
import { byteDefsMarkup } from '@/components/byte-ground'
import { pileDrawing } from '@/components/friends-pile'
import { STAGE_BOX, STAGE_GROUND, stageDrawing } from '@/components/home-stage'
import { GROUND_BOX, headerGround } from '@/components/page-header'
import { SHELF_BOX, SHELF_GROUND, shelfDrawing } from '@/components/shelf'
import { FEATURED_POSTS } from '@/app/featured'
import { getCovers } from '@/lib/covers'
import { renderPicture } from '@/lib/picture'

/** Header drawings as images for touch devices, made during the build. */
export const dynamic = 'force-static'
export const dynamicParams = false

const PIXELS = 2160

const PICTURES: Record<string, () => Promise<Buffer>> = {
  'home-night.webp': () => home('night'),
  'home-day.webp': () => home('day'),
  'shelf-night.webp': () => shelf('night'),
  'shelf-day.webp': () => shelf('day'),
  'ground-night.webp': () => ground('night'),
  'ground-day.webp': () => ground('day'),
  'friends.webp': async () => {
    const { markup, box } = await pileDrawing()
    return renderPicture(markup, { box, theme: 'night', pixels: 1200, background: '#24837B' })
  },
}

async function home(theme: 'night' | 'day') {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const posts = await getCovers()
  const pinned = FEATURED_POSTS.flatMap((slug) => posts.find((p) => p.slug === slug) ?? [])
  const { markup } = await stageDrawing(pinned, theme === 'night' ? 'table' : 'rows')
  const art = Object.fromEntries(pinned.map((p) => [p.slug, renderToStaticMarkup(coverFor(p.slug, p.title).art)]))
  return renderPicture(`<defs>${await byteDefsMarkup(STAGE_GROUND)}</defs>${markup}`, { box: STAGE_BOX, theme, art, pixels: PIXELS })
}

/** Wider than the others: a phone shows a third of it, enlarged. */
const ground = async (theme: 'night' | 'day') => renderPicture(await headerGround(), { box: GROUND_BOX, theme, pixels: 2880, quality: 50 })

async function shelf(theme: 'night' | 'day') {
  const { markup } = shelfDrawing(await getCovers())
  return renderPicture(`<defs>${await byteDefsMarkup(SHELF_GROUND)}</defs>${markup}`, { box: SHELF_BOX, theme, pixels: PIXELS })
}

export const generateStaticParams = () => Object.keys(PICTURES).map((name) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const image = await PICTURES[(await params).name]()
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/webp' } })
}
