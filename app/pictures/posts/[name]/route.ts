import { ART_SIZES, articleArt, articleArtSrc } from '@/components/article-art'
import { getAllArticles } from '@/lib/articles'

/** The art page of every article, made during the build. */
export const dynamic = 'force-static'
export const dynamicParams = false

/** Every image's file name, with the article and width to draw it at. */
async function images() {
  const articles = new Map((await getAllArticles()).map((a) => [a.slug, a.title]))
  const sizes = Object.keys(ART_SIZES) as (keyof typeof ART_SIZES)[]
  return [...articles].flatMap(([slug, title]) =>
    sizes.map((size) => ({ name: articleArtSrc(slug, size).split('/').pop()!, slug, title, pixels: ART_SIZES[size] }))
  )
}

export const generateStaticParams = async () => (await images()).map(({ name }) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  const { slug, title, pixels } = (await images()).find((image) => image.name === name)!
  return new Response(new Uint8Array(await articleArt(slug, title, pixels)), { headers: { 'Content-Type': 'image/webp' } })
}
