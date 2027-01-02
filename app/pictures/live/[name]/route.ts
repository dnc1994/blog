import { pinnedPosts } from '@/app/featured'
import { byteText } from '@/components/byte-ground'
import { coverArtMarkup } from '@/components/cover-art-defs'
import { pileLive } from '@/components/friends-pile'
import { stageLive } from '@/components/home-stage'
import { groundLive } from '@/components/page-header'
import { shelfLive } from '@/components/shelf'
import { getCovers } from '@/lib/covers'

/** SVG kept out of the pages (components/live-drawing.tsx): the drawings only computers get, and the covers' artwork for /posts. */
export const dynamic = 'force-static'
export const dynamicParams = false

const DRAWINGS: Record<string, () => Promise<string>> = {
  'home.txt': async () => stageLive(pinnedPosts(await getCovers())),
  'shelf.txt': async () => shelfLive(await getCovers()),
  'covers.txt': async () => coverArtMarkup(await getCovers()),
  'friends.txt': pileLive,
  'ground.txt': groundLive,
  'bytes.txt': byteText,
}

export const generateStaticParams = () => Object.keys(DRAWINGS).map((name) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  return new Response(await DRAWINGS[(await params).name](), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
