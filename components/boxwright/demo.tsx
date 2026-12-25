'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Board } from './board'
import { BUCKETS } from './level'
import { PlayableLevel } from './player'
import styles from './boxwright.module.css'

const BASE = '/boxwright/v1/'
const MODEL_MB = 14.2
const SHELF = 8

type SideId = 'pretrained' | 'rl'
type Made = { key: number; tiles: string; path: string; moves: number; hit: boolean; tries: number; ms: number }
type Try = { moves: number; hit: boolean }
type Side = {
  mb: number
  ready: boolean
  busy: boolean
  tiles: string
  tries: Try[]
  shown: Made | null
  shelf: Made[]
}

const SIDES: { id: SideId; title: string; rule: string }[] = [
  { id: 'pretrained', title: 'Pretrained', rule: 'retries until the solver agrees' },
  { id: 'rl', title: 'After RL', rule: 'one try, hit or miss' },
]
const EMPTY: Side = { mb: 0, ready: false, busy: false, tiles: '', tries: [], shown: null, shelf: [] }

export function LevelGenerator() {
  const [bucket, setBucket] = useState(5)
  const [state, setState] = useState<Record<SideId, Side>>({ pretrained: EMPTY, rl: EMPTY })
  const [phase, setPhase] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const workers = useRef<Partial<Record<SideId, Worker>>>({})
  const job = useRef(0)
  const left = useRef<Record<SideId, number>>({ pretrained: 0, rl: 0 })
  const bucketRef = useRef(bucket)
  bucketRef.current = bucket

  const patch = useCallback((id: SideId, f: (s: Side) => Partial<Side>) => {
    setState((all) => ({ ...all, [id]: { ...all[id], ...f(all[id]) } }))
  }, [])

  const ask = useCallback((id: SideId, hold: number) => {
    patch(id, () => ({ busy: true, tiles: '', tries: [] }))
    workers.current[id]?.postMessage({
      type: 'design',
      id: job.current,
      bucket: bucketRef.current,
      retry: id === 'pretrained',
      hold,
    })
  }, [patch])

  const design = useCallback(
    (count: number) => {
      job.current++
      for (const { id } of SIDES) {
        left.current[id] = count - 1
        ask(id, count > 1 ? 0 : 650)
      }
    },
    [ask]
  )

  const boot = useCallback(() => {
    setPhase('loading')
    let ready = 0
    for (const { id } of SIDES) {
      workers.current[id]?.terminate()
      const w = new Worker(`${BASE}worker.js`)
      workers.current[id] = w
      const fail = () => {
        SIDES.forEach((s) => workers.current[s.id]?.terminate())
        workers.current = {}
        setState({ pretrained: EMPTY, rl: EMPTY })
        setPhase('error')
      }
      w.onerror = fail
      w.onmessage = ({ data }) => {
        if (data.type === 'progress') patch(id, () => ({ mb: data.bytes / 1e6 }))
        else if (data.type === 'error') fail()
        else if (data.type === 'ready') {
          patch(id, () => ({ ready: true }))
          if (++ready === SIDES.length) {
            setPhase('ready')
            design(1)
          }
        } else if (data.id !== job.current) return
        else if (data.type === 'tiles') patch(id, () => ({ tiles: data.tiles }))
        else if (data.type === 'try') {
          const more = data.last && left.current[id] > 0
          patch(id, (s) => {
            const tries = [...s.tries, { moves: data.moves, hit: data.hit }]
            if (!data.last) return { tiles: data.tiles, tries }
            const made: Made = { key: Math.random(), tiles: data.tiles, path: data.path, moves: data.moves, hit: data.hit, tries: data.n, ms: data.ms }
            return { tiles: data.tiles, tries, busy: more, shown: made, shelf: [made, ...s.shelf].slice(0, SHELF) }
          })
          if (more) {
            left.current[id]--
            ask(id, 0)
          }
        }
      }
      w.postMessage({ type: 'load', name: id })
    }
  }, [ask, design, patch])

  useEffect(() => {
    const all = workers.current
    return () => Object.values(all).forEach((w) => w?.terminate())
  }, [])

  const busy = SIDES.some((s) => state[s.id].busy)
  const mb = state.pretrained.mb + state.rl.mb

  function pickBucket(b: number) {
    if (b === bucket) return
    job.current++ // drops whatever is still running
    setBucket(b)
    for (const { id } of SIDES) {
      left.current[id] = 0
      patch(id, () => ({ busy: false, tiles: '', tries: [], shown: null, shelf: [] }))
    }
  }

  return (
    <div className={styles.demo}>
      <div className={styles.demoBar}>
        <label className={styles.slider}>
          <span>
            shortest solution: <b>{BUCKETS[bucket]} moves</b>
          </span>
          <input
            type='range'
            min={0}
            max={9}
            value={bucket}
            aria-valuetext={`${BUCKETS[bucket]} moves`}
            onChange={(e) => pickBucket(+e.target.value)}
          />
        </label>
        <div className={styles.demoButtons}>
          {phase === 'ready' ? (
            <>
              <button type='button' className={styles.primary} disabled={busy} onClick={() => design(1)}>
                Design a level
              </button>
              <button type='button' className={styles.secondary} disabled={busy} onClick={() => design(SHELF)}>
                Design {SHELF}
              </button>
            </>
          ) : (
            <button type='button' className={styles.primary} disabled={phase === 'loading'} onClick={boot}>
              {phase === 'loading'
                ? `Loading ${Math.min(Math.round(mb), 28)} / ${Math.round(2 * MODEL_MB)} MB`
                : `Load the models (${Math.round(2 * MODEL_MB)} MB)`}
            </button>
          )}
        </div>
      </div>
      {phase === 'error' && (
        <p className={styles.readout} role='alert'>
          The models didn&apos;t load. Check the connection and try again; this needs a browser with WebAssembly SIMD.
        </p>
      )}
      <div className={styles.two}>
        {SIDES.map(({ id, title, rule }) => {
          const s = state[id]
          const misses = s.tries.filter((t) => !t.hit)
          const lastTry = s.tries[s.tries.length - 1]
          return (
            <section key={id} aria-label={title}>
              <div className={styles.sideHead}>
                <span className={id === 'rl' ? styles.keyRl : styles.keyPre} />
                <b>{title}</b>
                <span>{rule}</span>
              </div>
              {s.shown && !s.busy && s.shown.path ? (
                <PlayableLevel key={s.shown.key} tiles={s.shown.tiles} solution={s.shown.path} label={`Level by the ${title.toLowerCase()} model`} />
              ) : (
                <div className={styles.playable}>
                  <div className={styles.stage}>
                    <Board tiles={s.tiles} label='Level being written' />
                  </div>
                  <div className={styles.controls}>
                    <span className={styles.counter}>
                      {s.busy ? 'writing tile by tile' : s.shown ? 'no solution to play' : phase === 'ready' ? 'press Design a level' : 'waiting for the model'}
                    </span>
                  </div>
                  <div className={styles.pad} aria-hidden='true' />
                </div>
              )}
              <div className={styles.verdict} aria-live='polite'>
                {s.shown && !s.busy ? (
                  <>
                    <span className={s.shown.hit ? styles.hit : styles.miss}>
                      {s.shown.hit ? '✓ on target' : s.shown.moves ? '✗ off target' : '✗ unsolvable'}
                    </span>{' '}
                    {s.shown.moves > 0 && `${s.shown.moves} moves · `}
                    {s.shown.tries === 1 ? '1 try' : `${s.shown.tries} tries`} · {(s.shown.ms / 1000).toFixed(1)} s
                  </>
                ) : lastTry && s.busy ? (
                  <>
                    try {s.tries.length + 1} · rejected{' '}
                    {misses
                      .slice(-4)
                      .map((t) => t.moves || '∅')
                      .join(', ')}
                  </>
                ) : (
                  <>&nbsp;</>
                )}
              </div>
              <div className={styles.shelf}>
                {Array.from({ length: SHELF }, (_, i) => {
                  const m = s.shelf[i]
                  return m ? (
                    <button
                      key={m.key}
                      type='button'
                      aria-label={`Open level ${i + 1}, ${m.moves ? `${m.moves} moves` : 'unsolvable'}`}
                      aria-pressed={s.shown?.key === m.key}
                      data-miss={!m.hit || undefined}
                      onClick={() => patch(id, () => ({ shown: m, tiles: m.tiles }))}
                    >
                      <Board tiles={m.tiles} label='' />
                    </button>
                  ) : (
                    <span key={i} />
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
