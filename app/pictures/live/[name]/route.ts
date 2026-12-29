import { pinnedPosts } from '@/app/featured'
import { pileLive } from '@/components/friends-pile'
import { stageLive } from '@/components/home-stage'
import { groundLive } from '@/components/page-header'
import { shelfLive } from '@/components/shelf'
import { getCovers } from '@/lib/covers'

/** The SVG drawings for computers (components/live-drawing.tsx), kept out of the pages so phones don't download them. */
export const dynamic = 'force-static'
export const dynamicParams = false

const DRAWINGS: Record<string, () => Promise<string>> = {
  'home.txt': async () => stageLive(pinnedPosts(await getCovers())),
  'shelf.txt': async () => shelfLive(await getCovers()),
  'friends.txt': pileLive,
  'ground.txt': groundLive,
}

export const generateStaticParams = () => Object.keys(DRAWINGS).map((name) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  return new Response(await DRAWINGS[(await params).name](), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
