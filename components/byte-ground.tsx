import { byteField } from '@/lib/bytes'
import { getDedupedArticlesFromSection } from '@/lib/articles'

/** Column and row counts that cover a 1440-unit-wide header. */
const COLS = 82

/** The titles whose bytes fill every header, newest first. */
export async function groundTitles(): Promise<string[]> {
  const posts = await getDedupedArticlesFromSection('posts')
  return posts.sort((a, b) => b.date.localeCompare(a.date)).map((p) => p.title)
}

/** `#bytes`, the grid of hex that headers draw, light through and cut. */
export async function byteDefsMarkup({ rows, y = 0 }: { rows: number; y?: number }): Promise<string> {
  return `<g id="bytes" class="bytes">${byteField(await groundTitles(), { y, cols: COLS, rows })}</g>`
}

/** Defines `#bytes` for the drawings on a page. */
export async function ByteDefs(ground: { rows: number; y?: number }) {
  return (
    <svg aria-hidden='true' width='0' height='0' className='absolute'>
      <defs dangerouslySetInnerHTML={{ __html: await byteDefsMarkup(ground) }} />
    </svg>
  )
}

/** Teal light falling on the bytes at night, centred on (cx, cy). */
export const poolGradient = (id: string, cx: number, cy: number, r: number, bright: boolean) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}" gradientTransform="translate(0 ${(cy * 0.4).toFixed(0)}) scale(1 .6)">` +
  (bright
    ? '<stop offset="0" stop-color="#3AA99F"/><stop offset=".45" stop-color="#1F6B64"/>'
    : '<stop offset="0" stop-color="#1F645D"/><stop offset=".5" stop-color="#194640"/>') +
  '<stop offset="1" stop-color="#15302D"/></radialGradient>'

/** The plain ground: lit teal at night, a faint print on mustard by day. */
export const groundMarkup = (pool: string) =>
  `<g class="night"><use href="#bytes" fill="url(#${pool})"/></g><g class="day"><use href="#bytes" fill="#7a5200" opacity=".13"/></g>`

/**
 * Night only: the part of a picture that hasn't been decoded yet. Multiplying
 * white bytes on black over the picture leaves it showing only through the
 * bytes. `patch` stays that way; `scan` clears once as the page loads.
 */
export const undecodedMarkup = (clip: string, y: number, height: number) => {
  const sheet = `<rect x="-10" y="${y}" width="1500" height="${height}" fill="#080B0B"/>`
  return (
    '<g class="night" style="pointer-events:none">' +
    `<g clip-path="url(#${clip})" style="mix-blend-mode:multiply"><g>${sheet}<use href="#bytes" fill="#fff" stroke="#fff" stroke-width=".5"/></g></g>` +
    `<g class="scan" style="mix-blend-mode:multiply"><g>${sheet}<use href="#bytes" fill="#fff"/></g></g></g>`
  )
}
