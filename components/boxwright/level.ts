/* Sokoban levels as 100-character strings, row by row (no newlines). */

export const SIZE = 10

export type Level = {
  walls: boolean[]
  goals: boolean[]
  boxes: number[]
  player: number
}

export type Dir = 0 | 1 | 2 | 3 // up, right, down, left

export type Position = {
  boxes: number[]
  player: number
  facing: Dir
  moves: number
}

/** Difficulty buckets 0-9: moves in the shortest solution. */
export const BUCKETS = ['≤ 20', '21–24', '25–27', '28–31', '32–34', '35–38', '39–43', '44–49', '50–58', '≥ 59']
const EDGES = [21, 25, 28, 32, 35, 39, 44, 50, 59]

export function bucketOf(moves: number): number {
  return EDGES.filter((e) => moves >= e).length
}

export function parse(tiles: string): Level {
  const cells = Array.from(tiles)
  const at = (set: string) => cells.flatMap((c, i) => (set.includes(c) ? [i] : []))
  return {
    walls: cells.map((c) => c === '#'),
    goals: cells.map((c) => '.*+'.includes(c)),
    boxes: at('$*'),
    player: at('@+')[0] ?? -1,
  }
}

export function start(level: Level): Position {
  return { boxes: level.boxes, player: level.player, facing: 2, moves: 0 }
}

function step(cell: number, dir: Dir): number {
  const r = Math.floor(cell / SIZE) + [-1, 0, 1, 0][dir]
  const c = (cell % SIZE) + [0, 1, 0, -1][dir]
  return r < 0 || c < 0 || r >= SIZE || c >= SIZE ? -1 : r * SIZE + c
}

/** One move or push; returns null when blocked. */
export function move(level: Level, p: Position, dir: Dir): Position | null {
  const to = step(p.player, dir)
  if (to < 0 || level.walls[to]) return null
  const hit = p.boxes.indexOf(to)
  if (hit < 0) return { boxes: p.boxes, player: to, facing: dir, moves: p.moves + 1 }
  const beyond = step(to, dir)
  if (beyond < 0 || level.walls[beyond] || p.boxes.includes(beyond)) return null
  // Boxes keep their index, so each one animates as itself.
  return { boxes: p.boxes.map((b, i) => (i === hit ? beyond : b)), player: to, facing: dir, moves: p.moves + 1 }
}

export function solved(level: Level, p: Position): boolean {
  return p.boxes.length > 0 && p.boxes.every((b) => level.goals[b])
}

/** "rUdL" -> directions (case only marks pushes). */
export function pathDirs(path: string): Dir[] {
  return Array.from(path.toLowerCase()).map((c) => 'urdl'.indexOf(c) as Dir)
}
