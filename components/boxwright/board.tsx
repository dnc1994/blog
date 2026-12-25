import type { ReactNode } from 'react'
import { parse, SIZE, start, type Position } from './level'
import styles from './boxwright.module.css'

/*
 * One Sokoban level as a picture. Walls that touch the room are raised blocks;
 * solid rock further out fades into the background, so the room's shape is what
 * you see first. Pure SVG with no hooks: usable from server and client.
 */

const U = 10 // one tile in SVG units
const xy = (i: number) => [(i % SIZE) * U, Math.floor(i / SIZE) * U] as const

export function Crate({ done }: { done?: boolean }) {
  return (
    <g className={done ? styles.crateDone : styles.crate}>
      <rect x={1} y={1} width={8} height={8.2} rx={1.1} className={styles.crateSide} />
      <rect x={1} y={0.8} width={8} height={7.3} rx={1.1} className={styles.crateTop} />
      <path d='M2.6 2.3L7.4 6.6M7.4 2.3L2.6 6.6' className={styles.crateLine} />
      <rect x={2.1} y={1.9} width={5.8} height={5.1} rx={0.5} className={styles.crateLine} />
    </g>
  )
}

export function Player({ facing = 2 }: { facing?: number }) {
  const [dx, dy] = [
    [0, -1.1],
    [1.3, 0],
    [0, 0.7],
    [-1.3, 0],
  ][facing]
  return (
    <g>
      <ellipse cx={5} cy={8.4} rx={2.9} ry={0.9} className={styles.shadow} />
      <rect x={2} y={1.3} width={6} height={7} rx={3} className={styles.player} />
      {facing !== 0 && (
        <>
          <circle cx={3.9 + dx} cy={4.2 + dy} r={0.62} className={styles.eye} />
          <circle cx={6.1 + dx} cy={4.2 + dy} r={0.62} className={styles.eye} />
        </>
      )}
    </g>
  )
}

export function Goal() {
  return (
    <g className={styles.goal}>
      <circle cx={5} cy={5} r={2.5} />
      <circle cx={5} cy={5} r={0.8} />
    </g>
  )
}

export function Board({
  tiles,
  position,
  label,
  className,
  children,
}: {
  /** 100 characters, or fewer while a level is still being written. */
  tiles: string
  position?: Position
  label?: string
  className?: string
  children?: ReactNode
}) {
  const level = parse(tiles)
  const pos = position ?? start(level)
  const partial = tiles.length < SIZE * SIZE
  const open = (r: number, c: number) =>
    r >= 0 && c >= 0 && r < SIZE && c < SIZE && r * SIZE + c < tiles.length && !level.walls[r * SIZE + c]
  const nearRoom = (i: number) => {
    const [r, c] = [Math.floor(i / SIZE), i % SIZE]
    return [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => open(r + dr, c + dc)))
  }
  const [cx, cy] = xy(tiles.length)

  return (
    <svg
      viewBox='0 0 100 100'
      role='img'
      aria-label={label ?? 'Sokoban level'}
      className={[styles.board, className].filter(Boolean).join(' ')}
    >
      <rect width={100} height={100} className={styles.rock} />
      {Array.from(tiles).map((_, i) => {
        const [x, y] = xy(i)
        if (!level.walls[i])
          return (
            <g key={i}>
              <rect x={x} y={y} width={U + 0.05} height={U + 0.05} className={styles.floor} />
              <circle cx={x + 5} cy={y + 5} r={0.35} className={styles.dot} />
            </g>
          )
        if (!nearRoom(i)) return partial ? <rect key={i} x={x + 4} y={y + 4} width={2} height={2} className={styles.wallFar} /> : null
        const face = open(Math.floor(i / SIZE) + 1, i % SIZE)
        return (
          <g key={i}>
            <rect x={x - 0.05} y={y - 0.05} width={U + 0.1} height={U + 0.1} className={styles.wall} />
            {face && <rect x={x - 0.05} y={y + 7.2} width={U + 0.1} height={2.85} className={styles.wallFace} />}
          </g>
        )
      })}
      {level.goals.map((g, i) => {
        const [x, y] = xy(i)
        return g ? (
          <g key={i} transform={`translate(${x} ${y})`}>
            <Goal />
          </g>
        ) : null
      })}
      {pos.boxes.map((b, i) => {
        const [x, y] = xy(b)
        return (
          <g key={i} className={styles.mover} style={{ transform: `translate(${x}px, ${y}px)` }}>
            <Crate done={level.goals[b]} />
          </g>
        )
      })}
      {pos.player >= 0 && (
        <g
          className={styles.mover}
          style={{ transform: `translate(${xy(pos.player)[0]}px, ${xy(pos.player)[1]}px)` }}
        >
          <Player facing={pos.facing} />
        </g>
      )}
      {partial && <rect x={cx + 1} y={cy + 1} width={8} height={8} className={styles.cursor} />}
      {children}
    </svg>
  )
}

/** The key to the drawings: what each tile means. */
export function Legend() {
  const item = (art: ReactNode, name: string) => (
    <span className={styles.legendItem}>
      <svg viewBox='0 0 10 10' aria-hidden='true'>
        <rect width={10} height={10} className={styles.floor} />
        {art}
      </svg>
      {name}
    </span>
  )
  return (
    <div className={styles.legend}>
      {item(<Player />, 'player')}
      {item(<Crate />, 'box')}
      {item(<Goal />, 'goal')}
      {item(<Crate done />, 'box on goal')}
    </div>
  )
}

export type Example = { t: string; m: number }

/** A row of levels under one heading. */
export function LevelRow({ title, note, levels }: { title: string; note?: string; levels: Example[] }) {
  return (
    <div className={styles.row}>
      <div className={styles.rowHead}>
        <span className={styles.rowTitle}>{title}</span>
        {note && <span className={styles.rowNote}>{note}</span>}
      </div>
      <div className={styles.rowGrid}>
        {levels.map((l, i) => (
          <div key={i}>
            <Board tiles={l.t} label={`${title}, example ${i + 1}: solvable in ${l.m} moves`} />
            <div className={styles.moves}>{l.m} moves</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Figure({ children, caption }: { children: ReactNode; caption?: ReactNode }) {
  return (
    <div className={styles.figure} role='group'>
      {children}
      {caption && <p className={styles.caption}>{caption}</p>}
    </div>
  )
}
