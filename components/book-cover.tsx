import type { ReactNode } from 'react'
import { COVERS, P, type Cover } from './book-cover-art'

/*
 * Looks up a post's cover. The artwork, palette and layout for each post live in
 * book-cover-art.tsx; this file owns the fallback for posts that don't have a
 * custom cover yet. lib/covers.ts adds the typography.
 */

const FALLBACK_PALETTES = Object.values(P)

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Generic cover for posts without a custom one: the title's UTF-8 bytes as bits. */
function fallbackArt(title: string, seed: number): ReactNode {
  const rand = rng(seed)
  const bytes = Array.from(new TextEncoder().encode(title)).slice(0, 10)
  while (bytes.length < 10) bytes.push(Math.floor(rand() * 256))
  const hot = Math.floor(rand() * 10)
  return bytes.flatMap((b, row) =>
    Array.from({ length: 8 }, (_, col) => {
      const x = 14 + col * 9.4
      const y = 4 + row * 9.4
      return (b >> (7 - col)) & 1 ? (
        <rect key={`${row}-${col}`} x={x} y={y} width={6.6} height={6.6} fill={row === hot ? 'var(--accent)' : 'var(--ink)'} />
      ) : (
        <rect key={`${row}-${col}`} x={x + 0.3} y={y + 0.3} width={6} height={6} fill='none' stroke='var(--ink)' strokeWidth={0.5} opacity={0.55} />
      )
    })
  )
}

export function coverFor(slug: string, title: string): Cover {
  const h = hash(slug)
  return (
    COVERS[slug] ?? {
      palette: FALLBACK_PALETTES[h % FALLBACK_PALETTES.length],
      layout: 'framed',
      art: fallbackArt(title, h),
    }
  )
}

const CJK = /[㐀-鿿぀-ヿ]/

/** "Lead: rest" becomes a bold line plus a quieter line; "Notes: X" keeps X bold. */
export function splitTitle(title: string): { label?: string; main: string; sub?: string } {
  const m = title.match(/^(.+?)[:：]\s*(.+)$/)
  if (!m) return { main: title }
  const [, lead, rest] = m
  return /^\S+$/.test(lead) && !CJK.test(lead) ? { label: lead, main: rest } : { main: lead, sub: rest }
}
