import { promises as fs } from 'fs'
import path from 'path'
import { ArticleView } from '@/components/article-view'
import { estimateReadingTime, extractHeadings } from '@/lib/article'
import { resolveSocialImage } from '@/lib/seo'
import { notFound } from 'next/navigation'
import { LEGACY_NOTE_SLUGS } from '@/lib/legacy-notes'

export default async function Page(props: {
  params: Promise<{
    slug: string
  }>
}) {
  const params = await props.params
  let articleModule
  try {
    articleModule = await import('@/app/posts/_articles/' + `${params.slug}.mdx`)
  } catch {
    notFound()
  }
  const { default: MDXContent, metadata } = articleModule

  const mdx = await fs.readFile(
    path.join(process.cwd(), 'app/posts/_articles', `${params.slug}.mdx`),
    'utf-8'
  )

  return (
    <ArticleView
      slug={params.slug}
      metadata={metadata}
      readingTime={estimateReadingTime(mdx)}
      headings={extractHeadings(mdx)}
    >
      <MDXContent />
    </ArticleView>
  )
}

export async function generateStaticParams() {
  return LEGACY_NOTE_SLUGS.map((slug) => ({ slug }))
}

export async function generateMetadata(props: {
  params: Promise<{
    slug: string
  }>
}) {
  const params = await props.params
  let metadata
  try {
    metadata = (await import('@/app/posts/_articles/' + `${params.slug}.mdx`))
      .metadata
  } catch {
    return {}
  }
  
  const socialImage = resolveSocialImage(metadata.image, metadata.imageWidth, metadata.imageHeight)
  
  return {
    title: metadata.title,
    description: metadata.description,
    alternates: {
      canonical: `https://linghao.io/posts/${params.slug}`,
    },
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      type: 'article',
      url: `https://linghao.io/notes/${params.slug}`,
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
