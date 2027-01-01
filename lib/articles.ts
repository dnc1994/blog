import { promises as fs } from 'fs'
import path from 'path'

export type PostWithTags = {
  slug: string
  title: string
  description?: string
  date: string
  tags: string[]
  section: 'posts' | 'misc'
  language?: string
  translationId?: string
  canonical?: boolean
  image?: string
  draft?: boolean
}

// Drafts are hidden from listings/routing outside local dev, even if committed and deployed.
const isDev = process.env.NODE_ENV === 'development'

/** The single draft rule: true when an article must not exist in this build. */
export function isHiddenDraft(metadata?: { draft?: boolean }): boolean {
  return !!metadata?.draft && !isDev
}

const sectionCache = new Map<'posts' | 'misc', Promise<PostWithTags[]>>()

// Helper function to dynamically import articles from a specific section
export function getArticlesFromSection(
  section: 'posts' | 'misc'
): Promise<PostWithTags[]> {
  if (!isDev) {
    const cached = sectionCache.get(section)
    if (cached) return cached
  }
  const promise = loadArticlesFromSection(section)
  if (!isDev) sectionCache.set(section, promise)
  return promise
}

async function loadArticlesFromSection(
  section: 'posts' | 'misc'
): Promise<PostWithTags[]> {
  const articlesDir = path.join(process.cwd(), 'app', section, '_articles')
  const posts: PostWithTags[] = []

  try {
    const files = await fs.readdir(articlesDir)

    for (const file of files) {
      if (!file.endsWith('.mdx')) continue

      try {
        // Use section-specific dynamic imports with template literals
        // This helps webpack understand the import context
        let module
        if (section === 'posts') {
          module = await import(`@/app/posts/_articles/${file}`)
        } else if (section === 'misc') {
          module = await import(`@/app/misc/_articles/${file}`)
        }

        if (module && module.metadata) {
          if (isHiddenDraft(module.metadata)) continue

          posts.push({
            slug: file.replace(/\.mdx$/, ''),
            title: module.metadata.title || 'Untitled',
            description: module.metadata.description,
            date: module.metadata.date || '-',
            tags: module.metadata.tags || [],
            section,
            language: module.metadata.language,
            translationId: module.metadata.translationId,
            canonical: module.metadata.canonical,
            image: module.metadata.image,
            draft: module.metadata.draft,
          })
        }
      } catch (importError) {
        console.warn(`Failed to import ${section}/${file}:`, importError)
        continue
      }
    }
  } catch (error) {
    console.warn(`Failed to read directory for ${section}:`, error)
  }

  return posts
}


export async function getDedupedArticlesFromSection(
  section: 'posts' | 'misc'
): Promise<PostWithTags[]> {
  const allArticles = await getArticlesFromSection(section)

  const articlesByTranslationId = new Map<string, PostWithTags[]>()
  const uniqueArticles: PostWithTags[] = []

  for (const post of allArticles) {
    if (post.translationId) {
      if (!articlesByTranslationId.has(post.translationId)) {
        articlesByTranslationId.set(post.translationId, [])
      }
      articlesByTranslationId.get(post.translationId)!.push(post)
    } else {
      uniqueArticles.push(post)
    }
  }

  for (const posts of articlesByTranslationId.values()) {
    const canonicalPost = posts.find((p) => p.canonical)
    if (canonicalPost) {
      uniqueArticles.push(canonicalPost)
    } else if (posts.length > 0) {
      // Fallback to the first one if no canonical is set
      uniqueArticles.push(posts[0])
    }
  }

  return uniqueArticles
}

export async function getAllArticles(): Promise<PostWithTags[]> {
  const [posts, misc] = await Promise.all([
    getArticlesFromSection('posts'),
    getArticlesFromSection('misc'),
  ]);
  return [...posts, ...misc];
}
