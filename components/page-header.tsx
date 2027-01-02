import type { ReactNode } from 'react'
import { versioned } from '@/lib/versioned'
import { byteDefsMarkup, groundMarkup, poolGradient } from './byte-ground'
import { headerPicture, LoadEarly, pictureVars } from './header-picture'
import { LiveDrawing } from './live-drawing'
import Navbar from './navbar'
import { PhoneBytes } from './phone-bytes'

const ROWS = 30

export const GROUND_BOX = { x: 0, y: 0, width: 1440, height: ROWS * 11 }
/** The part phones see: the middle, enlarged. */
export const GROUND_PHONE_BOX = { ...GROUND_BOX, x: 360, width: 720 }

/** The bytes behind the title. */
export const headerGround = async () =>
  `<defs>${await byteDefsMarkup({ rows: ROWS })}${poolGradient('pool', 760, 240, 900, false)}</defs>${groundMarkup('pool')}`

const GROUND_VIEW = `0 0 ${GROUND_BOX.width} ${GROUND_BOX.height}`

/** The bytes for computers, served as a file of their own (app/pictures/live). */
export const groundLive = async () =>
  `<svg aria-hidden="true" viewBox="${GROUND_VIEW}" preserveAspectRatio="xMidYMin slice" class="hero-ground">${await headerGround()}</svg>`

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
  const live = await groundLive()
  const picture = headerPicture('ground', live)
  return (
    <header className='hero'>
      {!stage && (
        <>
          <LiveDrawing src={versioned('/pictures/live/ground.txt', live)} viewBox={GROUND_VIEW} className='hero-ground' />
          <LoadEarly picture={picture} />
          <div aria-hidden='true' className='flat-ground' style={pictureVars(picture)}>
            <PhoneBytes />
          </div>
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
