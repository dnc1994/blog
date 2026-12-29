import Link from 'next/link'
import { listStyle } from '@/app/lists/styles'
import { PageHeader } from '@/components/page-header'
import { domain } from '@/lib/domain'

type Item = { id: string; name: string; description: string; url: string }

/** One curated list: the box from /lists, unpacked. */
export function ListPage({ slug, title, description, items }: { slug: string; title: string; description: string; items: Item[] }) {
  const { bg, box, ink, icon } = listStyle(slug)
  return (
    <>
      <PageHeader
        title={title}
        note={
          <>
            {description}
            <span className='mt-3 block'>
              <Link href='/lists' className='ul' draggable={false}>All lists</Link>
            </span>
          </>
        }
      />
      <main className='unpacked gutter' style={{ background: bg }}>
        <div className='unpacked-lid' style={{ background: box, color: ink }} aria-hidden='true'>
          <svg viewBox='0 0 100 100'>{icon}</svg>
        </div>
        <ul>
          {[...items]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((item) => (
              <li key={item.id}>
                <a href={item.url} target='_blank' rel='noopener noreferrer' className='unpacked-card' draggable={false}>
                  <strong>{item.name}</strong>
                  <span>{item.description}</span>
                  <span className='unpacked-from'>{domain(item.url)}</span>
                </a>
              </li>
            ))}
        </ul>
      </main>
    </>
  )
}
