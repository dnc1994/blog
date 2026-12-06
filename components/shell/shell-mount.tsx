import { getDedupedArticlesFromSection } from '@/lib/articles'
import { toDumpEntries } from '@/lib/dump'
import { experiments } from '@/app/experiments/data'
import { Terminal } from './terminal'

// Server wrapper: hands the shell a compact index of posts and experiments.
export default async function ShellMount() {
  const entries = toDumpEntries(await getDedupedArticlesFromSection('posts'))
  const posts = entries.map((e, i) => ({
    n: i + 1,
    slug: e.slug,
    title: e.title,
    date: e.date,
    tags: e.tags,
  }))
  const projectIndex = experiments.flatMap((p) => (p.url ? [{ name: p.name, url: p.url, kind: p.kind }] : []))
  return <Terminal posts={posts} projects={projectIndex} />
}
