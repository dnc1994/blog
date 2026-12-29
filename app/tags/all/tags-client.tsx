'use client'

import { useState } from 'react'
import { TitleList } from '@/components/title-list'

type Post = {
  slug: string
  title: string
  date: string
  tags: string[]
  section: 'posts' | 'misc'
}

type TagsClientProps = {
  initialPosts: Post[]
  initialTags: Record<string, number>
}

export function TagsClient({ initialPosts, initialTags }: TagsClientProps) {
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set())

  const toggleTag = (tag: string) => {
    const newSelected = new Set(selectedTags)
    if (newSelected.has(tag)) {
      newSelected.delete(tag)
    } else {
      newSelected.add(tag)
    }
    setSelectedTags(newSelected)
  }

  const clearTags = () => {
    setSelectedTags(new Set())
  }

  const filteredPosts =
    selectedTags.size === 0
      ? initialPosts
      : initialPosts.filter((post) => post.tags.some((tag) => selectedTags.has(tag)))

  return (
    <>
      <div role='group' aria-label='Filter by tag' className='flex flex-wrap gap-2'>
        <button type='button' className='chip' aria-pressed={selectedTags.size === 0} onClick={clearTags}>
          All<span>{initialPosts.length}</span>
        </button>
        {Object.entries(initialTags)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([tag, count]) => (
            <button key={tag} type='button' className='chip' aria-pressed={selectedTags.has(tag)} onClick={() => toggleTag(tag)}>
              {tag}
              <span>{count}</span>
            </button>
          ))}
      </div>
      <h2 className='sr-only' aria-live='polite'>{filteredPosts.length} posts</h2>
      <TitleList items={filteredPosts.map((p) => ({ ...p, href: `/${p.section}/${p.slug}` }))} />
    </>
  )
}
