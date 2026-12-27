import Link from 'next/link'
import cn from 'clsx'
import { linkProps, type Experiment } from '@/app/experiments/data'
import { TILES } from '@/app/experiments/tiles'

const CJK_RUN = /([\u3400-\u9fff]+)/

/** An experiment as an illustrated colour block. `large` puts the picture on top. */
export function Tile({ item, large = false }: { item: Experiment; large?: boolean }) {
  const tile = TILES[item.id]
  const Logo = item.logo
  const body = (
    <>
      {tile ? (
        <svg viewBox='0 0 100 100' aria-hidden='true' className='tile-art'>
          {tile.art}
        </svg>
      ) : (
        Logo && <Logo className='tile-art' />
      )}
      <span className='block'>
        <strong className='tile-name'>
          {item.name.split(CJK_RUN).map((part, i) => (i % 2 ? <span key={i} lang='zh-Hans'>{part}</span> : part))}
        </strong>
        <span className='tile-text'>
          {tile?.blurb ?? item.description}
          {!item.url && ' Coming soon.'}
        </span>
      </span>
    </>
  )
  const props = {
    className: cn('tile', large && 'tile-large'),
    style: tile ? { background: tile.bg, color: tile.ink } : undefined,
  }
  return item.url ? (
    <Link {...linkProps(item.url)} {...props} draggable={false}>
      {body}
    </Link>
  ) : (
    <div {...props}>{body}</div>
  )
}
