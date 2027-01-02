import { toHex } from './dump'

/*
 * The byte ground behind every header: the site's own post titles as hex, laid
 * out on a fixed grid so that masks and patches can be cut along whole bytes.
 */

/** Grid cell for one byte, in the header's drawing units. */
export const CELL_W = 18
export const CELL_H = 11

/** Small seeded generator, so every build draws the same picture. */
export function seeded(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Rows of hex text covering cols x rows cells, as <text> elements. */
export function byteField(
  titles: string[],
  { x = 0, y = 0, cols, rows, fromRow = 0 }: { x?: number; y?: number; cols: number; rows: number; fromRow?: number }
): string {
  const bytes = toHex(titles.join(' '), Infinity).split(' ')
  let out = ''
  for (let r = fromRow; r < rows; r++) {
    const line = Array.from({ length: cols }, (_, c) => bytes[(r * cols + c) % bytes.length])
    out += `<text x="${x}" y="${(y + r * CELL_H + 9.2).toFixed(1)}" textLength="${cols * CELL_W - 4}">${line.join('\u00a0')}</text>`
  }
  return out
}

/** The same rows as plain text, one line each. */
export function byteLines(titles: string[], cols: number, rows: number): string {
  const bytes = toHex(titles.join(' '), Infinity).split(' ')
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => bytes[(r * cols + c) % bytes.length]).join(' ')).join('\n')
}

/** A path covering whole cells, each included with probability `p(x, y)`. */
export function bytePatch(
  { x = 0, y = 0, cols, rows }: { x?: number; y?: number; cols: number; rows: number },
  p: (x: number, y: number) => number,
  random: () => number
): string {
  let d = ''
  for (let r = 0; r < rows; r++) {
    let start = -1
    for (let c = 0; c <= cols; c++) {
      const on = c < cols && random() < p(x + c * CELL_W + 9, y + r * CELL_H + 5)
      if (on && start < 0) start = c
      if (!on && start >= 0) {
        const w = (c - start) * CELL_W
        d += `M${x + start * CELL_W - 2} ${y + r * CELL_H}h${w}v${CELL_H}h-${w}z`
        start = -1
      }
    }
  }
  return d
}

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
