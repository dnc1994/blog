'use client'

import { useRef, useState, type CSSProperties } from 'react'
import cn from 'clsx'
import { Compare } from './compare'
import styles from './pufferfish.module.css'

type Place = { key: string; name: string; title: string; x: number; z: number }
type Chart = { img: string; label: string; x: number; z: number; size: number; places: Place[] }

const place = (key: string, name: string, title: string, x: number, z: number): Place => ({ key, name, title, x, z })

/* Positions are in metres, as in the game. The titles are the proposals' own. */
const WORLD: Chart = {
  img: 'mapw', label: 'The whole sea floor, 6 kilometres across', x: -4200, z: -3000, size: 6000,
  places: [
    place('canopy', 'The Canopy', 'The roof where the colour stops', -2950, -1950),
    place('regatta', 'The Regatta', 'Stopped mid-race, bow waves still standing', -900, -2150),
    place('station', 'The Glass Mushrooms', 'The garden that got out', 1050, -1700),
    place('lantern', 'The Lantern', 'Only one of the lights', -2425, -640),
    place('holders', 'The Holders', 'Hands on real water, one gap leaking', -3850, 0),
    place('bridge', 'The Crossing', 'The jam that never moved', -2202, 380),
    place('meridian', 'The Cupboards', 'A street of open drawers', -2950, 1950),
    place('long', 'The Long Fellow', 'Over the dune, into his mouth', -450, 2050),
    place('drain', 'The Drain', 'Everything still circling the hole', 950, 1750),
  ],
}
const SHELF: Chart = {
  img: 'maps', label: 'The Shelf, where you start', x: -760, z: -690, size: 1300,
  places: [
    place('boat', 'Old Headfirst', 'The circle where nothing grows', -70, -560),
    place('smokers', 'The Smokers', 'A kitchen sunk in hot pools', -440, -490),
    place('court', 'The Drowned Court', 'The king holds out his bowl', 215, -440),
    place('choir', 'The Choir', 'Standing inside one great instrument', -10, -250),
    place('kelp', 'The Standing Kelp', 'Something is asleep in the middle', -385, -190),
    place('halfribs', 'Halfribs', "Walk in through the whale's mouth", 212, -26),
    place('bell', 'The Bell', 'The pot hangs over the way out', 430, 37),
    place('legs', 'The Long Legs', 'The black mirror it stands in', -610, 30),
    place('water', 'The Last Water', 'Every boat went down with it', -172, 30),
    place('anna', 'The Merciful Anna', 'Torn open, with the cargo still falling', 104, 235),
    place('island', 'Nobody’s Island', 'The harbour is still tied up', -400, 250),
    place('breath', 'The Held Breath', 'Follow the chain to the anchor', 10, 500),
  ],
}
const ALL = [...WORLD.places, ...SHELF.places]

const percent = (v: number, origin: number, size: number) => ((v - origin) / size) * 100
const inside = (v: number) => `${Math.min(91, Math.max(9, v))}%`

/** All 21 landmarks where they stand, flipped between the game as it was and as proposed. */
export function LandmarkMap() {
  const [proposed, setProposed] = useState(true)
  const [open, setOpen] = useState(ALL.findIndex((p) => p.key === 'drain'))
  const viewer = useRef<HTMLDivElement>(null)
  const current = ALL[open]

  const pick = (key: string) => {
    setOpen(ALL.findIndex((p) => p.key === key))
    const box = viewer.current?.getBoundingClientRect()
    if (box && box.bottom > window.innerHeight) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      viewer.current?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
    }
  }
  const step = (by: number) => setOpen((open + by + ALL.length) % ALL.length)

  return (
    <section className={cn(styles.bleed, styles.review)} aria-label='Every landmark, now and proposed'>
      <div className={styles.reviewIn}>
        <div className={styles.reviewHead}>
          <p>Every landmark, now and proposed</p>
          <div role='group' aria-label='Show on the maps' className={styles.switch}>
            <button type='button' aria-pressed={!proposed} onClick={() => setProposed(false)}>Now</button>
            <button type='button' aria-pressed={proposed} onClick={() => setProposed(true)}>Proposed</button>
          </div>
        </div>
        <div className={styles.charts}>
          {[WORLD, SHELF].map((chart) => (
            <figure key={chart.img}>
              <div className={styles.chart}>
                <img
                  className={styles.ground}
                  src={`/the-pufferfish/${chart.img}.webp`}
                  srcSet={`/the-pufferfish/${chart.img}-small.webp 1000w, /the-pufferfish/${chart.img}.webp 2000w`}
                  sizes='(max-width: 899px) 100vw, 640px'
                  width={2000}
                  height={2000}
                  alt=''
                  loading='lazy'
                  decoding='async'
                  draggable={false}
                />
                {chart === WORLD && (
                  <span
                    aria-hidden='true'
                    className={styles.shelfBox}
                    style={{ left: `${percent(SHELF.x, WORLD.x, WORLD.size)}%`, top: `${percent(SHELF.z, WORLD.z, WORLD.size)}%`, width: `${(SHELF.size / WORLD.size) * 100}%` }}
                  >
                    The Shelf
                  </span>
                )}
                {chart.places.map((p) => (
                  <button
                    key={p.key}
                    type='button'
                    className={styles.pin}
                    data-proposed={proposed || undefined}
                    aria-pressed={p.key === current.key}
                    aria-label={`Compare ${p.name}`}
                    onClick={() => pick(p.key)}
                    style={{ left: inside(percent(p.x, chart.x, chart.size)), top: inside(percent(p.z, chart.z, chart.size)) } as CSSProperties}
                  >
                    <span className={styles.pinArt}>
                      <img src={`/the-pufferfish/places/${p.key}-before-pin.webp`} width={480} height={270} alt='' loading='lazy' decoding='async' draggable={false} />
                      <img src={`/the-pufferfish/places/${p.key}-after-pin.webp`} width={480} height={270} alt='' loading='lazy' decoding='async' draggable={false} />
                    </span>
                    <span className={styles.pinName}>{p.name}</span>
                  </button>
                ))}
              </div>
              <figcaption>{chart.label}</figcaption>
            </figure>
          ))}
        </div>
        <div ref={viewer} className={styles.viewer}>
          <Compare key={current.key} place={current.key} name={current.name} />
          <div className={styles.viewerFoot}>
            <p aria-live='polite'>
              <strong>{current.name}</strong>
              <span>{current.title}</span>
            </p>
            <div>
              <button type='button' onClick={() => step(-1)} aria-label='Previous landmark'>←</button>
              <span>{open + 1} / {ALL.length}</span>
              <button type='button' onClick={() => step(1)} aria-label='Next landmark'>→</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
