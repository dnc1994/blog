import Link from 'next/link'
import { DecodeText } from '@/components/decode'
import { FlatCover } from '@/components/flat-cover'
import type { PostCover } from '@/lib/covers'
import { toHex } from '@/lib/dump'

/** One post in a list: cover, address and date, title, and the title's bytes. With a `delay` (ms) the title decodes once on load. */
export function PostRow({ post, compact = false, delay }: { post: PostCover; compact?: boolean; delay?: number }) {
  const perLine = compact ? 12 : 16
  const bytes = toHex(post.title, perLine * (compact ? 2 : 3)).split(' ')
  const lines = Array.from({ length: Math.ceil(bytes.length / perLine) }, (_, i) => bytes.slice(i * perLine, (i + 1) * perLine))
  return (
    <Link href={post.href} className='row' data-compact={compact ? '' : undefined} draggable={false}>
      <span className='lift'>
        <FlatCover cover={post} foot={false} />
      </span>
      <span className='row-meta'>
        <b>{post.offset}</b>
        <time dateTime={post.date.replace(/\./g, '-')}>{compact ? post.date.slice(5) : post.date}</time>
      </span>
      <strong className='row-title' data-poster={post.poster ? '' : undefined} lang={post.zh ? 'zh-Hans' : undefined}>
        {delay === undefined ? post.title : <DecodeText text={post.title} delay={delay} duration={420 + post.title.length * 9} />}
      </strong>
      <span aria-hidden='true' className='row-hex'>
        {lines.map((l, i) => (
          <span key={i}>{l.join('\u00a0')}</span>
        ))}
      </span>
    </Link>
  )
}
