import { coverFor } from '@/components/book-cover'
import type { Layout } from '@/components/book-cover-art'
import { getDedupedArticlesFromSection } from './articles'
import { getBooks, type Book } from './books'
import type { CoverFace } from './cover-markup'
import { toOffset } from './dump'
import { textWidth, wrapTitle } from './title-metrics'

/** A listed post with everything needed to draw it as a book. */
export type PostCover = Book & CoverFace & { description: string; zh: boolean }

// Chinese has no spaces to break at, so titles that would split a word get
// their lines set by hand. Everything else is wrapped automatically.
export const LINES: Record<string, string[]> = {
  'notes-learning-how-to-learn': ['Learning How', 'to Learn', '课程笔记'],
  'grow-at-google-01': ['Grow @ Google', '01: Noogler', '成长的必经之痛'],
  'grow-at-google-02': ['Grow @ Google', '02: 「能用就行」', '还远远不够'],
  'grow-at-google-03': ['Grow @ Google', '03: 文档意识', '与培养新人'],
  'my-time-management-system-2020': ['我的时间', '管理系统'],
  'improve-english': ['如何提高', '英语水平'],
  'liqi-interview': ['利器访谈：', '创造者和', '他们的工具'],
  'gradapply-diy': ['DIY 留学申请', '全攻略'],
  'david-perell-writing-online': ['David Perell', '关于在线写作', '的建议'],
  'freedom-of-95': ['The Freedom', 'of 95%'],
}

const CJK = /[\u3400-\u9fff]/
// How much height each layout leaves for the title, on the 200 x 300 board.
const TITLE_HEIGHT: Record<Layout, number> = { framed: 80, inset: 84, bleed: 72 }
const TITLE_WIDTH = 172

/** The largest size at which the title fits, with its line breaks. */
function setTitle(slug: string, title: string, layout: Layout): { lines: string[]; size: number } {
  let size = 38
  for (;;) {
    const lines = LINES[slug] ?? wrapTitle(title, size, TITLE_WIDTH - 2)
    const fits = lines.length * size <= TITLE_HEIGHT[layout] && lines.every((l) => textWidth(l) * size <= TITLE_WIDTH)
    if (fits || size <= 9) return { lines, size }
    size -= 0.5
  }
}

export function coverFace(slug: string, title: string, offset: string, tags: string[] = []): CoverFace {
  const { palette, layout } = coverFor(slug, title)
  const poster = tags.includes('Fiction') && Array.from(title).length <= 4 && Array.from(title).every((c) => CJK.test(c))
  return { slug, ...palette, layout, offset, poster, ...(poster ? { lines: [title], size: 43 } : setTitle(slug, title, layout)) }
}

let coversCache: Promise<PostCover[]> | undefined

/** Every listed post as a cover, newest first. */
export function getCovers(): Promise<PostCover[]> {
  const isDev = process.env.NODE_ENV === 'development'
  if (!isDev && coversCache) return coversCache
  const promise = (async () => {
    const books = await getBooks()
    const about = new Map((await getDedupedArticlesFromSection('posts')).map((p) => [p.slug, p]))
    return books.map((b, i) => ({
      ...b,
      ...coverFace(b.slug, b.title, toOffset(books.length - 1 - i), b.tags),
      description: about.get(b.slug)?.description ?? '',
      zh: CJK.test(b.title[0]),
    }))
  })()
  if (!isDev) coversCache = promise
  return promise
}
