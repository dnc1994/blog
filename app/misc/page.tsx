import { promises as fs } from 'fs'
import path from 'path'
import { PlainPage } from '@/components/plain-page'
import { TitleList } from '@/components/title-list'
import { isHiddenDraft } from '@/lib/articles'

export const metadata = {
  title: 'MISC',
}

const articlesDirectory = path.join(
  process.cwd(),
  'app',
  'misc',
  '_articles'
)

export default async function Page() {
  const articles = await fs.readdir(articlesDirectory)

  const items = []
  for (const article of articles) {
    if (!article.endsWith('.mdx')) continue
    const module = await import('./_articles/' + article)

    if (!module.metadata) throw new Error('Missing `metadata` in ' + article)
    if (isHiddenDraft(module.metadata)) continue

    items.push({
      slug: article.replace(/\.mdx$/, ''),
      title: module.metadata.title,
      date: module.metadata.date || '-',
      sort: Number(module.metadata.date?.replaceAll('.', '').replaceAll('-', '') || 0),
    })
  }
  items.sort((a, b) => b.sort - a.sort)

  return (
    <PlainPage title='Misc' note='Practical notes that do not fit anywhere else.'>
      <TitleList items={items.map((i) => ({ ...i, href: `/misc/${i.slug}` }))} />
    </PlainPage>
  )
}
