import type { ReactNode } from 'react'
import { byteDefsMarkup, groundMarkup, poolGradient } from './byte-ground'
import { LiveDrawing } from './live-drawing'
import Navbar from './navbar'

const ROWS = 30

export const GROUND_BOX = { x: 0, y: 0, width: 1440, height: ROWS * 11 }

/** The bytes behind the title. Also drawn as an image (app/pictures) for touch devices. */
export const headerGround = async () =>
  `<defs>${await byteDefsMarkup({ rows: ROWS })}${poolGradient('pool', 760, 240, 900, false)}</defs>${groundMarkup('pool')}`

/** Top of every page except home and articles: nav, a big title and a note over bytes. */
export async function PageHeader({
  title,
  note,
  stage,
}: {
  title: string
  note?: ReactNode
  /** A picture below the title. It brings its own bytes. */
  stage?: ReactNode
}) {
  return (
    <header className='hero'>
      {!stage && (
        <>
          <LiveDrawing
            html={`<svg aria-hidden="true" viewBox="0 0 ${GROUND_BOX.width} ${GROUND_BOX.height}" preserveAspectRatio="xMidYMin slice" class="hero-ground">${await headerGround()}</svg>`}
          />
          <div aria-hidden='true' className='hero-ground flat-ground' />
        </>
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
