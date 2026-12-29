import Link from 'next/link'
import { PlainPage } from '@/components/plain-page'
import { TitleList } from '@/components/title-list'
import { LEGACY_NOTE_SLUGS } from '@/lib/legacy-notes'

export const metadata = {
  title: 'Notes (Moved)',
  description: 'Legacy notes URLs are preserved. New and moved notes now live under /posts.',
}

export default async function Page() {
  const items = []
  for (const slug of LEGACY_NOTE_SLUGS) {
    const module = await import('@/app/posts/_articles/' + `${slug}.mdx`)
    if (!module.metadata) continue

    items.push({
      slug,
      title: module.metadata.title,
      date: module.metadata.date || '-',
      sort: Number(module.metadata.date?.replaceAll('.', '').replaceAll('-', '') || 0),
    })
  }
  items.sort((a, b) => b.sort - a.sort)

  return (
    <PlainPage
      title='Notes'
      note={
        <>
          Notes have moved to <Link href='/posts' className='ul'>posts</Link>. This page keeps old links working.
        </>
      }
    >
      <TitleList items={items.map((i) => ({ ...i, href: `/posts/${i.slug}` }))} />
    </PlainPage>
  )
}
