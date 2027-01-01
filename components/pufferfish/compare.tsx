'use client'

import { useState, type CSSProperties } from 'react'
import styles from './pufferfish.module.css'

/** Before and after of one landmark, with a divider to drag across. */
export function Compare({ place, name, start = 50 }: { place: string; name: string; start?: number }) {
  const [at, setAt] = useState(start)
  const src = (when: string) => `/the-pufferfish/places/${place}-${when}.webp`
  return (
    <div className={styles.compare} style={{ '--at': `${at}%` } as CSSProperties}>
      <img src={src('before')} width={1600} height={900} alt={`${name} before`} loading='lazy' decoding='async' draggable={false} />
      <img src={src('after')} width={1600} height={900} alt={`${name} as proposed`} loading='lazy' decoding='async' draggable={false} className={styles.after} />
      <span aria-hidden='true' className={styles.divider} />
      <span aria-hidden='true' className={styles.tagNow}>Now</span>
      <span aria-hidden='true' className={styles.tagNext}>Proposed</span>
      <input
        type='range'
        min={0}
        max={100}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        aria-label={`${name}: how much of the picture shows the current version`}
      />
    </div>
  )
}
