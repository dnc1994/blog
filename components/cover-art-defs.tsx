import { coverFor } from '@/components/book-cover'

/** Defines each post's artwork once as `#art-<slug>`, for covers to reference. */
export function CoverArtDefs({ posts }: { posts: { slug: string; title: string }[] }) {
  return (
    <svg aria-hidden='true' width='0' height='0' className='absolute'>
      <defs>
        {posts.map((p) => (
          <g key={p.slug} id={`art-${p.slug}`}>
            {coverFor(p.slug, p.title).art}
          </g>
        ))}
      </defs>
    </svg>
  )
}
