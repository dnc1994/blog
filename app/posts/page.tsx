import { Suspense } from 'react'
import { CoverArtDefs } from '@/components/cover-art-defs'
import { PageHeader } from '@/components/page-header'
import { SHELF_GROUND, Shelf } from '@/components/shelf'
import { getCovers } from '@/lib/covers'
import { PostsClient, PostsView } from './posts-client'

export const metadata = {
  title: 'Posts',
}

export default async function Page() {
  const posts = await getCovers()

  const counts: Record<string, number> = {}
  for (const tag of posts.flatMap((p) => p.tags)) counts[tag] = (counts[tag] ?? 0) + 1
  const tags = Object.entries(counts).sort(([, a], [, b]) => b - a)
  const since = posts[posts.length - 1]?.date.slice(0, 4)

  return (
    <>
      <CoverArtDefs posts={posts} />
      <PageHeader
        title='Posts'
        note={`${posts.length} posts since ${since}, every one a book. The thicker the spine, the longer the read.`}
        stage={<Shelf posts={posts} />}
        ground={SHELF_GROUND}
      />
      <main className='section recent posts'>
        {/* The unfiltered list is in the HTML, so it can be read without JS. */}
        <Suspense fallback={<PostsView posts={posts} tags={tags} />}>
          <PostsClient posts={posts} tags={tags} />
        </Suspense>
      </main>
    </>
  )
}
