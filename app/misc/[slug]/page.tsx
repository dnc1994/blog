import { promises as fs } from 'fs'
import path from 'path'
import { ArticleView } from '@/components/article-view'
import { estimateReadingTime, extractHeadings } from '@/lib/article'
import { getAllArticles, isHiddenDraft } from '@/lib/articles'
import { resolveAlternates, resolveSocialImage } from '@/lib/seo'

export default async function Page(props: {
  params: Promise<{
    slug: string
  }>
}) {
  const params = await props.params
  const { default: MDXContent, metadata } = await import(
    '../_articles/' + `${params.slug}.mdx`
  )

  const versions = metadata.translationId
    ? (await getAllArticles())
        .filter((p) => p.section === 'misc' && p.translationId === metadata.translationId)
        .sort((a, b) => (a.language || '').localeCompare(b.language || ''))
    : []

  const mdx = await fs.readFile(
    path.join(process.cwd(), 'app/misc/_articles', `${params.slug}.mdx`),
    'utf-8'
  )

  return (
    <ArticleView
      slug={params.slug}
      metadata={metadata}
      readingTime={estimateReadingTime(mdx)}
      headings={extractHeadings(mdx)}
      languages={versions.map((v) => ({ slug: v.slug, href: `/misc/${v.slug}`, language: v.language }))}
    >
      <MDXContent />
    </ArticleView>
  )
}

export async function generateStaticParams() {
  const articles = await fs.readdir(
    path.join(process.cwd(), 'app', 'misc', '_articles')
  )

  const params = []
  for (const name of articles) {
    if (!name.endsWith('.mdx')) continue
    const module = await import('../_articles/' + name)
    if (isHiddenDraft(module.metadata)) continue
    params.push({ slug: name.replace(/\.mdx$/, '') })
  }
  return params
}

export async function generateMetadata(props: {
  params: Promise<{
    slug: string
  }>
}) {
  const params = await props.params
  const metadata = (await import('../_articles/' + `${params.slug}.mdx`))
    .metadata
  
  const socialImage = resolveSocialImage(metadata.image, metadata.imageWidth, metadata.imageHeight)
  
  const group = metadata.translationId
    ? (await getAllArticles()).filter(
        (a) => a.section === 'misc' && a.translationId === metadata.translationId
      )
    : []

  return {
    title: metadata.title,
    description: metadata.description,
    alternates: resolveAlternates('misc', params.slug, group),
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      type: 'article',
      url: `https://linghao.io/misc/${params.slug}`,
      images: socialImage ? [socialImage] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: metadata.title,
      description: metadata.description,
      images: socialImage ? [socialImage.url] : undefined,
    },
  }
}
