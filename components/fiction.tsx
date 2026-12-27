import Link from 'next/link'
import { FlatCover } from '@/components/flat-cover'
import { SectionHead } from '@/components/section-head'
import type { PostCover } from '@/lib/covers'

export const isFiction = (p: { tags: string[] }) => p.tags.includes('Fiction')

/** Stories as covers with their opening lines. The page must render <CoverArtDefs>. */
export function FictionSection({ stories, link }: { stories: PostCover[]; link?: { href: string; label: string } }) {
  return (
    <section aria-labelledby='fiction' className='section fiction'>
      <SectionHead id='fiction' title='Fiction' link={link} />
      <ul className='fiction-grid' data-count={stories.length}>
        {stories.map((s) => (
          <li key={s.slug}>
            <Link href={s.href} draggable={false} aria-label={s.title}>
              <span className='lift'>
                <FlatCover cover={s} />
              </span>
              <span className='fiction-text' lang='zh-Hans'>{s.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
