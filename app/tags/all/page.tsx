import { PlainPage } from '@/components/plain-page'
import { getAllPostsWithTags, getAllTags } from '@/lib/tags'
import { TagsClient } from './tags-client'

export const metadata = {
  title: 'Tags',
}

export default async function AllTagsPage() {
  const allPosts = await getAllPostsWithTags()
  const tagsMap = await getAllTags()
  const allTags = Object.fromEntries(tagsMap)

  return (
    <PlainPage title='Tags' note='Every article, by subject.'>
      <TagsClient initialPosts={allPosts} initialTags={allTags} />
    </PlainPage>
  )
}

