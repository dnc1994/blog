import { promises as fs } from 'fs'
import path from 'path'
import { ArticleView } from '@/components/article-view'
import { MusicPlayer } from '@/components/music-player'
import { estimateReadingTime, extractHeadings } from '@/lib/article'
import { getAllArticles } from '@/lib/articles'
import { getCovers } from '@/lib/covers'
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
        .filter((p) => p.section === 'posts' && p.translationId === metadata.translationId)
        .sort((a, b) => (a.language || '').localeCompare(b.language || ''))
    : []

  // The listed version of this post: it owns the cover and the place in the row.
  const posts = await getCovers()
  const listed = posts.findIndex((p) => p.slug === params.slug || versions.some((v) => v.slug === p.slug))

  const mdx = await fs.readFile(
    path.join(process.cwd(), 'app/posts/_articles', `${params.slug}.mdx`),
    'utf-8'
  )

  return (
    <ArticleView
      slug={params.slug}
      coverSlug={posts[listed]?.slug}
      metadata={metadata}
      readingTime={estimateReadingTime(mdx)}
      headings={extractHeadings(mdx)}
      languages={versions.map((v) => ({ slug: v.slug, href: `/posts/${v.slug}`, language: v.language }))}
      older={listed < 0 ? undefined : posts[listed + 1]}
      newer={posts[listed - 1]}
    >
      <MDXContent />
      {metadata.music?.youtube && (
        <MusicPlayer
          videoId={metadata.music.youtube}
          title={metadata.music.title}
          artist={metadata.music.artist}
        />
      )}
    </ArticleView>
  )
}

export async function generateStaticParams() {
  const allArticles = await getAllArticles()
  const postArticles = allArticles.filter(article => article.section === 'posts');

  return postArticles.map((article) => ({
    slug: article.slug,
  }))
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
        (a) => a.section === 'posts' && a.translationId === metadata.translationId
      )
    : []

  return {
    title: metadata.title,
    description: metadata.description,
    alternates: resolveAlternates('posts', params.slug, group),
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      type: 'article',
      url: `https://linghao.io/posts/${params.slug}`,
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
