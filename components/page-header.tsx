import type { ReactNode } from 'react'
import { ByteDefs, groundMarkup, poolGradient } from './byte-ground'
import Navbar from './navbar'

const ROWS = 30

/** Top of every page except home and articles: nav, a big title and a note over bytes. */
export function PageHeader({
  title,
  note,
  stage,
  ground,
}: {
  title: string
  note?: ReactNode
  /** A picture below the title. It draws its own bytes, over the area given by `ground`. */
  stage?: ReactNode
  ground?: { rows: number; y: number }
}) {
  return (
    <header className='hero'>
      <ByteDefs rows={ground?.rows ?? ROWS} y={ground?.y} />
      {!stage && (
        <svg
          aria-hidden='true'
          viewBox={`0 0 1440 ${ROWS * 11}`}
          preserveAspectRatio='xMidYMin slice'
          className='hero-ground'
          dangerouslySetInnerHTML={{ __html: `<defs>${poolGradient('pool', 760, 240, 900, false)}</defs>${groundMarkup('pool')}` }}
        />
      )}
      <Navbar />
      <div className='hero-row gutter' data-stage={stage ? '' : undefined}>
        <h1 className='hero-title' data-long={title.length > 9 ? '' : undefined}>
          {title}
        </h1>
        {note && <div className='hero-note'>{note}</div>}
      </div>
      {stage}
    </header>
  )
}
