import Link from 'next/link'
import { DecodeText } from '@/components/decode'
import { DumpList } from '@/components/dump-list'
import { getDedupedArticlesFromSection } from '@/lib/articles'
import { toDumpEntries } from '@/lib/dump'
import { KINDS, byKind, linkProps } from '@/app/experiments/data'
import { RandomSubset } from '@/components/random-subset'
import { BookLink } from '@/components/books-view'
import { getBooks } from '@/lib/books'
import { FEATURED_POSTS, PINNED_RECENT } from '@/app/featured'

export function SectionLabel({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2
      id={id}
      className='mb-4 font-mono text-[13px] font-medium tracking-[0.14em] text-rurikon-300'
    >
      {children}
    </h2>
  )
}

export async function HomeHero() {
  const posts = await getDedupedArticlesFromSection('posts')
  const total = posts.length
  return (
    <section className='pb-12 sm:pb-16'>
      <p className='font-mono text-xs sm:text-[13px] tracking-[0.24em] text-rurikon-signal'>
        CORE DUMP · PID 2016 · SIGNAL: CURIOSITY
      </p>
      <h1 className='glitch glitch-jitter mt-4 font-display font-bold text-[clamp(3.4rem,10vw,8.75rem)] leading-[0.88] tracking-[-0.04em] text-rurikon-600'>
        <DecodeText text='Synthesist' delay={60} duration={650} />
        <br />
        <DecodeText text='in the Shell' delay={260} duration={750} />
      </h1>
      <div className='mt-8 flex flex-wrap items-end justify-between gap-6'>
        <p className='max-w-xl font-display text-lg sm:text-xl leading-relaxed text-rurikon-500'>
          Hey, I&apos;m Linghao. My mission is to synthesize knowledge and share
          it freely with all.
        </p>
        <p className='font-mono text-xs leading-relaxed text-rurikon-300 sm:text-right'>
          {total} entries · 0x{total.toString(16).toUpperCase()}
          <br />
          en / 中文 · utf-8
        </p>
      </div>
    </section>
  )
}

export async function RecentDump({ count = 8 }: { count?: number }) {
  const posts = await getDedupedArticlesFromSection('posts')
  const entries = toDumpEntries(posts)
  return (
    <section aria-labelledby='recent' className='pb-14'>
      <SectionLabel id='recent'>$ xxd ~/writing | head -{count}</SectionLabel>
      <DumpList
        items={entries.slice(0, count)}
        footer={
          <>
            <span>
              -- {Math.min(count, entries.length)} of {entries.length} entries --
              <span aria-hidden='true' className='cursor-blink text-rurikon-accent'> █</span>
            </span>
            <Link href='/posts' className='text-rurikon-accent hover:text-rurikon-800 transition-colors'>
              dump all →
            </Link>
          </>
        }
      />
    </section>
  )
}

export async function FeaturedCovers() {
  const posts = await getDedupedArticlesFromSection('posts')
  const entries = toDumpEntries(posts) // newest first
  const offsets = new Map(entries.map((e) => [e.slug, e.offset]))
  const books = await getBooks()
  // The newest non-fiction posts first, then the hand-picked ones. Fiction
  // lives under experiments, so it never takes an auto-pinned slot. Drafts
  // and unknown slugs simply drop out.
  const recent = entries
    .filter((e) => !e.tags.includes('Fiction'))
    .slice(0, PINNED_RECENT)
    .map((e) => e.slug)
  const slugs = [...new Set([...recent, ...FEATURED_POSTS])]
  const featured = slugs.flatMap((slug) => books.find((b) => b.slug === slug) ?? [])
  if (featured.length === 0) return null
  return (
    <section aria-labelledby='pinned' className='pb-14'>
      <SectionLabel id='pinned'>$ ls ~/writing/pinned/</SectionLabel>
      <ul className='-mx-1 flex gap-5 sm:gap-6 overflow-x-auto px-1 pt-2 pb-3 snap-x'>
        {featured.map((b) => (
          <li key={b.slug} className='w-36 sm:w-44 shrink-0 snap-start'>
            <BookLink book={b} />
            <p className='mt-3 flex justify-between font-mono text-[11px] text-rurikon-300'>
              <span className='text-rurikon-accent'>{offsets.get(b.slug)}</span>
              <span className='tabular-nums'>{b.date}</span>
            </p>
          </li>
        ))}
      </ul>
      <Link
        href='/posts?view=books'
        className='inline-block mt-2 font-mono text-xs text-rurikon-accent hover:text-rurikon-800 transition-colors'
      >
        view all as books →
      </Link>
    </section>
  )
}

export function ExperimentsLs({ count = 3 }: { count?: number }) {
  return (
    <section aria-labelledby='experiments' className='pb-14'>
      <SectionLabel id='experiments'>$ ls ~/experiments/</SectionLabel>
      {/* Without JS the lists would stay transparent; show the first few instead. */}
      <noscript>
        <style>{'[data-random-subset]{opacity:1!important}'}</style>
      </noscript>
      <div className='grid gap-3 lg:grid-cols-3'>
        {KINDS.map((k) => {
          const items = byKind(k.kind)
          if (items.length === 0) return null
          return (
            <div key={k.kind} className='flex flex-col p-5 border border-rurikon-border'>
              <h3 className='flex items-baseline justify-between gap-3 font-mono text-xs'>
                <span className='text-rurikon-signal'>{k.dir}</span>
                <span className='text-rurikon-300'>{k.label}</span>
              </h3>
              <RandomSubset count={count} className='mt-4 flex-1 space-y-4'>
                {items.map((p) => (
                  <li key={p.id}>
                    {p.url ? (
                      <Link
                        {...linkProps(p.url)}
                        className='font-display text-lg text-rurikon-600 hover:text-rurikon-accent transition-colors'
                      >
                        {p.name}
                      </Link>
                    ) : (
                      <span className='font-display text-lg text-rurikon-600'>
                        {p.name} <span className='font-mono text-xs text-rurikon-signal'>soon</span>
                      </span>
                    )}
                    <div className='mt-1 line-clamp-2 text-[0.95rem] leading-relaxed text-rurikon-400'>
                      {p.description}
                    </div>
                  </li>
                ))}
              </RandomSubset>
              <Link
                href={`/experiments#${k.kind}`}
                className='inline-block mt-5 font-mono text-xs text-rurikon-accent hover:text-rurikon-800 transition-colors'
              >
                all {items.length} →
              </Link>
            </div>
          )
        })}
      </div>
    </section>
  )
}
