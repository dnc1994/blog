'use client'

import { useEffect, useRef, useState } from 'react'
import cn from 'clsx'
import { Picture } from './picture'
import styles from './pufferfish.module.css'

const BEATS = ['You give her the letter.', 'Out on the road, a lamp comes on.', 'Then the next, and the next, the whole way you came.']
const ALT = 'Night. The diver stands in her own small pool of light and looks down a winding road, where the lamps have come on one after another into the distance.'

/** A road whose lamps light as you scroll. Without JS or motion it is one lit picture and the three lines. */
export function LampRoad() {
  const road = useRef<HTMLElement>(null)
  const [live, setLive] = useState(false)
  const [beat, setBeat] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setLive(true)
    let frame = 0
    const update = () => {
      frame = 0
      const box = road.current?.getBoundingClientRect()
      if (!box) return
      const done = -box.top / (box.height - window.innerHeight)
      setBeat(Math.min(2, Math.max(0, Math.floor(done * 3))))
    }
    const onScroll = () => { frame ||= requestAnimationFrame(update) }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section ref={road} className={cn(styles.bleed, styles.road, live && styles.live)}>
      <div className={styles.view}>
        {live ? (
          [0, 1, 2].map((i) => (
            <Picture key={i} name={`lamps-${i}`} alt={i === 2 ? ALT : ''} sizes='max(100vw, 178vh)' eager className={i <= beat ? styles.on : undefined} />
          ))
        ) : (
          <Picture name='lamps-2' alt={ALT} sizes='100vw' />
        )}
        <div className={styles.beats}>
          {BEATS.map((text, i) => <p key={text} className={i === beat ? styles.on : undefined}>{text}</p>)}
        </div>
      </div>
    </section>
  )
}
