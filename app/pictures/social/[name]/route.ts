import { articleCard, cardSrc } from '@/components/article-art'
import { getAllArticles } from '@/lib/articles'

/** What a shared link to each article shows, made during the build. */
export const dynamic = 'force-static'
export const dynamicParams = false

const fileName = (slug: string) => cardSrc(slug).split('/').pop()!

export const generateStaticParams = async () => (await getAllArticles()).map(({ slug }) => ({ name: fileName(slug) }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  const articles = await getAllArticles()
  const article = articles.find((a) => fileName(a.slug) === name)!
  // A translation shares its original's cover.
  const original = article.translationId ? articles.find((a) => a.translationId === article.translationId && a.canonical) : undefined
  const image = await articleCard(article.slug, article.title, original?.slug)
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/jpeg' } })
}
