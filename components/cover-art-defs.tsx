import { coverFor } from '@/components/book-cover'

/**
 * Defines each post's artwork once as `#art-<slug>`, for covers to reference.
 * A string rather than elements, which would be sent a second time as data
 * several times this size.
 */
export async function CoverArtDefs({ posts }: { posts: { slug: string; title: string }[] }) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const art = posts.map((p) => `<g id="art-${p.slug}">${renderToStaticMarkup(coverFor(p.slug, p.title).art)}</g>`).join('')
  return <svg aria-hidden='true' width='0' height='0' className='absolute' dangerouslySetInnerHTML={{ __html: `<defs>${art}</defs>` }} />
}
