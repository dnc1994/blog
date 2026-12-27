'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { FlatCover } from '@/components/flat-cover'
import { PostRow } from '@/components/post-row'
import type { PostCover } from '@/lib/covers'

type View = 'list' | 'books'

type Props = {
  posts: PostCover[]
  /** Tags with their post counts, most used first. */
  tags: [string, number][]
}

const query = (tags: Set<string>, view: View) => {
  const params = new URLSearchParams()
  if (view === 'books') params.set('view', 'books')
  if (tags.size > 0) params.set('tag', [...tags].join(','))
  const q = params.toString()
  return q ? `?${q}` : ''
}

/** Reads the tag filter and the view from the URL, which is their only home. */
export function PostsClient(props: Props) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const selected = new Set((params.get('tag') ?? '').split(',').filter(Boolean))
  const view: View = params.get('view') === 'books' ? 'books' : 'list'
  return (
    <PostsView
      {...props}
      selected={selected}
      view={view}
      onSelect={(tags) => router.push(pathname + query(tags, view), { scroll: false })}
    />
  )
}

export function PostsView({
  posts,
  tags,
  selected = new Set(),
  view = 'list',
  onSelect,
}: Props & { selected?: Set<string>; view?: View; onSelect?: (tags: Set<string>) => void }) {
  const shown = selected.size === 0 ? posts : posts.filter((p) => p.tags.some((t) => selected.has(t)))
  const years = [...new Set(shown.map((p) => p.date.slice(0, 4)))]

  const toggle = (tag: string) => {
    const next = new Set(selected)
    if (!next.delete(tag)) next.add(tag)
    onSelect?.(next)
  }

  return (
    <>
      <div className='filters'>
        <div role='group' aria-label='Filter by tag' className='filter-tags'>
          <button type='button' className='chip' aria-pressed={selected.size === 0} onClick={() => onSelect?.(new Set())}>
            All<span>{posts.length}</span>
          </button>
          {tags.map(([tag, n]) => (
            <button key={tag} type='button' className='chip' aria-pressed={selected.has(tag)} onClick={() => toggle(tag)}>
              {tag}
              <span>{n}</span>
            </button>
          ))}
        </div>
        <div role='group' aria-label='View' className='filter-views'>
          {(['list', 'books'] as const).map((v) => (
            <Link
              key={v}
              href={`/posts${query(selected, v)}`}
              scroll={false}
              draggable={false}
              className='chip'
              aria-current={view === v ? 'true' : undefined}
            >
              {v === 'list' ? 'List' : 'Covers'}
            </Link>
          ))}
        </div>
      </div>

      <h2 className='sr-only' aria-live='polite'>
        {shown.length} of {posts.length} posts
      </h2>
      {view === 'books' ? (
        <ul className='cover-grid'>
          {shown.map((p, i) => {
            const year = p.date.slice(0, 4)
            const first = i === 0 || shown[i - 1].date.slice(0, 4) !== year
            return (
              <li key={p.slug}>
                <span className='cover-year'>{first && year}</span>
                <Link href={p.href} aria-label={`${p.title}, ${year}, ${p.words} words`} draggable={false}>
                  <span className='lift'>
                    <FlatCover cover={p} />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        years.map((year) => (
          <section key={year} aria-label={year} className='year'>
            <h3>{year}</h3>
            <div>
              {shown
                .filter((p) => p.date.startsWith(year))
                .map((p) => (
                  <PostRow key={p.slug} post={p} compact />
                ))}
            </div>
          </section>
        ))
      )}
    </>
  )
}
