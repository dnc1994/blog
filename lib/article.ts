import GithubSlugger from 'github-slugger'

export type Heading = {
  id: string
  text: string
  level: number
  /** Where the heading starts in the source file, e.g. 0x0008A6. */
  offset: string
}

/** Second to fourth level headings of an MDX file, in order. */
export function extractHeadings(mdx: string): Heading[] {
  const headings: Heading[] = []
  // Same slugger rehype-slug uses, so ids match the rendered headings
  // (keeps CJK characters, de-duplicates repeated headings).
  const slugger = new GithubSlugger()
  let inFence = false
  let bytes = 0
  for (const line of mdx.split('\n')) {
    const at = bytes
    bytes += Buffer.byteLength(line) + 1
    // Lines inside fenced code blocks are not headings
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = line.match(/^(#{2,4}) (.+)$/)
    if (!match) continue
    // Strip markdown formatting
    const text = match[2]
      .trim()
      .replace(/<[^>]+>/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`]/g, '')
      .trim()
    headings.push({
      id: slugger.slug(text),
      text,
      level: match[1].length,
      offset: '0x' + at.toString(16).toUpperCase().padStart(6, '0'),
    })
  }
  return headings
}

export function estimateReadingTime(mdx: string): number {
  const text = mdx
    .replace(/^export\s+[\s\S]*?^}/gm, '') // export blocks (metadata)
    .replace(/^import\s+.*$/gm, '')         // import statements
    .replace(/```[\s\S]*?```/g, '')          // fenced code blocks
    .replace(/`[^`]+`/g, '')                // inline code
    .replace(/<[^>]+>/g, '')                // JSX/HTML tags
    .replace(/!\[.*?\]\(.*?\)/g, '')        // images
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // links → text
    .replace(/[#*_~]/g, '')                 // markdown syntax chars
  // CJK characters are counted individually (~300 chars/min)
  const cjk = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g
  const cjkChars = (text.match(cjk) || []).length
  // Latin words (~200 words/min)
  const latinWords = text.replace(cjk, '').split(/\s+/).filter((w) => w.length > 0).length
  return Math.max(1, Math.round(cjkChars / 300 + latinWords / 200))
}
