/** Hand-picked posts shown as covers on the home page, in this order. Slugs from app/posts/_articles. Nothing is pinned automatically: a new post is pinned only when added here. */
export const FEATURED_POSTS = [
  'the-search-is-the-writing',
  'taste-ladder',
  'what-to-pursue-instead-of-happiness',
  'taxonomy-differences-matter',
  'bespoke-flywheel',
  'hotel-california-2025',
  'ai-memory-negative-space',
  'how-to-be-great-101',
  'beyond-the-heartbeat',
]

/** The hand-picked posts, in order. Drafts and unknown slugs drop out. */
export const pinnedPosts = <T extends { slug: string }>(posts: T[]): T[] =>
  FEATURED_POSTS.flatMap((slug) => posts.find((p) => p.slug === slug) ?? [])
