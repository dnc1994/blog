import { coverFor } from '@/components/book-cover'

type Posts = { slug: string; title: string }[]

const artDefs = async (posts: Posts) => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  return `<defs>${posts.map((p) => `<g id="art-${p.slug}">${renderToStaticMarkup(coverFor(p.slug, p.title).art)}</g>`).join('')}</defs>`
}

/** The same definitions as a file of their own (app/pictures/live), for <CoverArtFile>. */
export const coverArtMarkup = async (posts: Posts) => `<svg aria-hidden="true" width="0" height="0">${await artDefs(posts)}</svg>`

/**
 * Defines each post's artwork once as `#art-<slug>`, for covers to reference.
 * A string rather than elements, which would be sent a second time as data
 * several times this size.
 */
export async function CoverArtDefs({ posts }: { posts: Posts }) {
  return <svg aria-hidden='true' width='0' height='0' className='absolute' dangerouslySetInnerHTML={{ __html: await artDefs(posts) }} />
}
