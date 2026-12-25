'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Board } from './board'
import { move, parse, pathDirs, solved, start, type Dir, type Position } from './level'
import styles from './boxwright.module.css'

const KEYS: Record<string, Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }
const STEP_MS = 230

/** A level you can play, or watch being solved. */
export function PlayableLevel({
  tiles,
  solution,
  autoplay = false,
  label,
}: {
  tiles: string
  /** Shortest solution as a LURD path. */
  solution: string
  /** Play the solution once when it scrolls into view. */
  autoplay?: boolean
  label?: string
}) {
  const level = useMemo(() => parse(tiles), [tiles])
  const dirs = useMemo(() => pathDirs(solution), [solution])
  const [history, setHistory] = useState<Position[]>(() => [start(level)])
  const [replay, setReplay] = useState<number | null>(null) // next index into dirs
  const root = useRef<HTMLDivElement>(null)

  const position = history[history.length - 1]
  const done = solved(level, position)
  const watching = replay !== null

  const reset = useCallback(() => {
    setReplay(null)
    setHistory([start(level)])
  }, [level])

  const watch = useCallback(() => {
    setHistory([start(level)])
    setReplay(0)
  }, [level])

  const go = useCallback(
    (dir: Dir) => {
      setReplay(null)
      setHistory((h) => {
        const last = h[h.length - 1]
        const next = solved(level, last) ? null : move(level, last, dir)
        return next ? [...h, next] : h
      })
    },
    [level]
  )

  useEffect(() => {
    if (replay === null) return
    if (replay >= dirs.length) {
      setReplay(null)
      return
    }
    const t = setTimeout(() => {
      setHistory((h) => {
        const next = move(level, h[h.length - 1], dirs[replay])
        return next ? [...h, next] : h
      })
      setReplay(replay + 1)
    }, replay === 0 ? 450 : STEP_MS)
    return () => clearTimeout(t)
  }, [replay, dirs, level])

  useEffect(() => {
    if (!autoplay || !root.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        watch()
      },
      { threshold: 0.7 }
    )
    io.observe(root.current)
    return () => io.disconnect()
  }, [autoplay, watch])

  return (
    <div ref={root} className={styles.playable}>
      <div
        tabIndex={0}
        role='application'
        aria-label={`${label ?? 'Playable Sokoban level'}. Use the arrow keys to move.`}
        className={styles.stage}
        onKeyDown={(e) => {
          if (e.metaKey || e.ctrlKey || e.altKey) return
          if (e.key in KEYS) {
            e.preventDefault()
            go(KEYS[e.key])
          } else if (e.key === 'z' || e.key === 'Backspace') {
            e.preventDefault()
            setReplay(null)
            setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))
          } else if (e.key === 'r') reset()
        }}
      >
        <Board tiles={tiles} position={position} label={label} />
      </div>
      <div className={styles.controls}>
        <span className={styles.counter} aria-live='off'>
          {done ? 'solved · ' : ''}
          {position.moves}/{dirs.length} moves
        </span>
        <span className={styles.buttons}>
          <button type='button' onClick={() => (watching ? setReplay(null) : watch())}>
            {watching ? 'pause' : 'solve it'}
          </button>
          <button
            type='button'
            disabled={history.length < 2}
            onClick={() => {
              setReplay(null)
              setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))
            }}
          >
            undo
          </button>
          <button type='button' disabled={history.length < 2} onClick={reset}>
            reset
          </button>
        </span>
      </div>
      <div className={styles.pad} aria-label='Move'>
        {(
          [
            [3, '←', 'left'],
            [0, '↑', 'up'],
            [2, '↓', 'down'],
            [1, '→', 'right'],
          ] as [Dir, string, string][]
        ).map(([d, arrow, name]) => (
          <button key={d} type='button' aria-label={name} onClick={() => go(d)}>
            {arrow}
          </button>
        ))}
      </div>
    </div>
  )
}
