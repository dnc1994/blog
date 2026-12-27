import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import cn from 'clsx'
import { ByteDefs } from '@/components/byte-ground'
import { CoverArtDefs } from '@/components/cover-art-defs'
import { DecodeText } from '@/components/decode'
import { FlatCover } from '@/components/flat-cover'
import Navbar from '@/components/navbar'
import { Toc } from '@/components/toc'
import { coverFor } from '@/components/book-cover'
import type { Heading } from '@/lib/article'
import { bytePatch, clamp01, seeded } from '@/lib/bytes'
import { contrast } from '@/lib/contrast'
import type { PostCover } from '@/lib/covers'
import { toHex } from '@/lib/dump'
import { textWidth, wrapTitle } from '@/lib/title-metrics'

const LANGUAGES: Record<string, string> = { en: 'English', zh: '中文' }
const GRID = { cols: 40, rows: 56 }

/** Largest size (px) at which the title fits a box, with line height .94. */
function titleSize(title: string, width: number, height: number, max: number): number {
  for (let size = max; size > 24; size -= 2) {
    const lines = wrapTitle(title, size, width)
    if (lines.length * size * 0.94 <= height && lines.every((l) => textWidth(l) * size <= width)) return size
  }
  return 24
}

/** The cover's artwork at full height, sinking back into bytes at its foot. */
function Artwork({ slug }: { slug: string }) {
  const patch = bytePatch(GRID, (_, y) => Math.pow(clamp01((y - 250) / 330), 0.9), seeded(slug.length + 7))
  return (
    <svg
      viewBox='0 0 720 612'
      preserveAspectRatio='xMidYMax slice'
      aria-hidden='true'
      dangerouslySetInnerHTML={{
        __html:
          `<defs><clipPath id="jag"><path d="${patch}"/></clipPath></defs>` +
          '<rect width="720" height="612" fill="var(--bg)"/>' +
          `<svg x="90" y="64" width="540" height="540" viewBox="0 0 100 100"><use href="#art-${slug}"/></svg>` +
          '<g clip-path="url(#jag)" style="mix-blend-mode:multiply"><g><rect width="720" height="612" fill="#080B0B"/><use href="#bytes" fill="#fff" stroke="#fff" stroke-width=".5"/></g></g>' +
          '<g clip-path="url(#jag)"><use href="#bytes" fill="#3AA99F" opacity=".34"/></g>',
      }}
    />
  )
}

function Neighbour({ post, label }: { post: PostCover; label: string }) {
  return (
    <Link href={post.href} className='neighbour' style={{ background: post.bg, color: post.ink }} draggable={false}>
      <span className='lift'>
        <FlatCover cover={post} foot={false} />
      </span>
      <span>
        <span>{label}</span>
        <strong lang={post.zh ? 'zh-Hans' : undefined}>{post.title}</strong>
      </span>
    </Link>
  )
}

/** An article laid out as an opened book: cover art left, title page right, text below. */
export function ArticleView({
  slug,
  coverSlug = slug,
  metadata,
  readingTime,
  headings,
  languages = [],
  older,
  newer,
  children,
}: {
  slug: string
  /** The post whose cover to use: a translation shares its original's. */
  coverSlug?: string
  metadata: { title: string; description?: string; date?: string; tags?: string[]; chinese?: boolean }
  readingTime: number
  headings: Heading[]
  /** All versions of a translated article, this one included. */
  languages?: { slug: string; href: string; language?: string }[]
  older?: PostCover
  newer?: PostCover
  children: ReactNode
}) {
  const { title, description, date, tags = [], chinese } = metadata
  const { palette } = coverFor(coverSlug, title)
  // The title page takes the cover's accent, and whichever cover colour reads best on it.
  const inks = [palette.bg, palette.ink, '#100F0F', '#FFFCF0']
  const ink = inks.find((c) => contrast(c, palette.accent) >= 6) ?? inks.sort((a, b) => contrast(b, palette.accent) - contrast(a, palette.accent))[0]
  const lang = chinese ? 'zh-Hans' : 'en'
  const neighbours = [older, newer].flatMap((p) => p ?? [])
  const art = [{ slug: coverSlug, title }, ...neighbours].filter((p, i, all) => all.findIndex((q) => q.slug === p.slug) === i)

  return (
    <>
      <ByteDefs rows={GRID.rows} />
      <CoverArtDefs posts={art} />
      <header
        className='spread'
        style={
          {
            '--bg': palette.bg,
            '--ink': palette.ink,
            '--accent': palette.accent,
            '--page-ink': ink,
            '--size': titleSize(title, 570, 290, 112),
            '--size-s': titleSize(title, 345, 250, 74),
          } as CSSProperties
        }
      >
        <Navbar />
        <div className='spread-art'>
          <Artwork slug={coverSlug} />
        </div>
        <div className='spread-page'>
          <h1 lang={lang}>
            <DecodeText text={title} delay={80} duration={600 + title.length * 10} hover />
          </h1>
          <p aria-hidden='true' className='spread-hex'>{toHex(title, 24)}</p>
          {description && <p lang={lang} className='spread-lead'>{description}</p>}
          <div className='spread-meta'>
            <div>
              {[date && 'Linghao Zhang', date, `${readingTime} min read`].filter(Boolean).join(', ')}
              <br />
              {tags.map((tag, i) => (
                <span key={tag}>
                  {i > 0 && ', '}
                  <Link href={`/posts?tag=${encodeURIComponent(tag)}`} className='ul'>{tag}</Link>
                </span>
              ))}
            </div>
            {languages.length > 1 && (
              <div className='shrink-0'>
                {languages.map((v, i) => {
                  const name = LANGUAGES[v.language ?? 'en'] ?? v.language
                  return (
                    <span key={v.slug}>
                      {i > 0 && ' / '}
                      {v.slug === slug ? <span aria-current='page'>{name}</span> : <Link href={v.href} className='ul'>{name}</Link>}
                    </span>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className='reading gutter'>
        <Toc headings={headings} />
        <article lang={lang} className={cn('prose', chinese && 'text-justify font-zh')}>
          {children}
        </article>
      </main>

      {neighbours.length > 0 && (
        <nav aria-label='More posts' className='neighbours'>
          {older && <Neighbour post={older} label='Previous post' />}
          {newer && <Neighbour post={newer} label='Next post' />}
        </nav>
      )}
    </>
  )
}
