import { versioned } from '@/lib/versioned'
import { CELL_H, CELL_W, bytePatch, clamp01, seeded } from '@/lib/bytes'
import { escapeHtml } from '@/lib/cover-markup'
import type { PostCover } from '@/lib/covers'
import { TRACKING, textWidth } from '@/lib/title-metrics'
import { byteDefsMarkup, groundMarkup, poolGradient, undecodedMarkup } from './byte-ground'
import { FlatPicture, type Spot } from './flat-picture'
import { headerPicture, LoadEarly } from './header-picture'
import { LiveDrawing } from './live-drawing'
import { SoftLinks } from './soft-links'

/*
 * The /posts header: every post as a spine on one shelf, newest first. Spine
 * width follows the post's length. Bytes start above the shelf so that they run
 * behind the page title too. After the oldest post stands a black book with no
 * title. It opens /dive; nothing on the page says so.
 */

const TOP = -330
const HEIGHT = 838
const BASE = 452
const LEFT = 40
const WIDTH = 1326
/** The black book, just past the last post. */
const DOOR = { x: LEFT + WIDTH + 6, width: 28, height: 372, href: '/dive', title: 'An untitled black book' }

export const SHELF_GROUND = { rows: Math.ceil(HEIGHT / CELL_H), y: TOP }
export const SHELF_BOX = { x: 0, y: TOP, width: 1440, height: HEIGHT }
/** Where the spines and years are in it, down to its bottom edge. Phones get them once more, sharp. */
export const SHELF_BOOKS_BOX = { x: 0, y: 30, width: 1440, height: TOP + HEIGHT - 30 }
/** That picture's two halves, by their left edge and width: what a phone shows first, and the rest. app/theme.css has their sizes too. */
export const SHELF_PARTS = { books: { x: 0, width: 580 }, rest: { x: 560, width: 880 } }

const f1 = (n: number) => String(Math.round(n * 10) / 10)

/** The shelf as SVG markup, its spines and its bytes alone, and where they are. */
export function shelfDrawing(posts: PostCover[]): { markup: string; books: string; ground: string; spots: Spot[] } {
  const spots: Spot[] = []
  // The longest post is nearly 100 times the shortest, so cap what width can show.
  const length = (p: PostCover) => Math.min(p.words, 7000)
  const min = Math.min(16.2, (WIDTH / posts.length) * 0.65)
  const perWord = (WIDTH - min * posts.length) / posts.reduce((n, p) => n + length(p), 0)

  let x = LEFT
  let spines = ''
  let years = ''
  let lastYear = ''
  let lastLabel = -Infinity
  for (const p of posts) {
    const w = min + perWord * length(p)
    const em = textWidth(p.title)
    // Stable, uneven heights so the row has a skyline.
    let h = 330 + ((p.slug.length * 7 + p.words) % 60)
    let size = Math.min(w * 0.6, 19, (h - 34) / em)
    if (size < 9.6) {
      h = Math.min(400, em * 9.6 + 34)
      size = Math.min(w * 0.6, 9.6, (h - 34) / em)
    }
    const y = BASE - h
    const edge = `h${f1(w - 2.8)}`
    spines +=
      `<a href="${p.href}" class="sp" aria-label="${escapeHtml(p.title)}">` +
      `<rect x="${f1(x + 1.4)}" y="${f1(y - 8)}" width="${f1(w - 2.8)}" height="9" fill="#EFE8D2"/>` +
      `<path d="M${f1(x + 1.4)} ${f1(y - 5.5)}${edge}M${f1(x + 1.4)} ${f1(y - 2.8)}${edge}" stroke="#B9AE90" stroke-width=".7"/>` +
      `<path d="M${f1(x)} ${f1(y + 0.5)}v-9h1.6v9zM${f1(x + w - 1.6)} ${f1(y + 0.5)}v-9h1.6v9z" fill="${p.bg}"/>` +
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${p.bg}"/>` +
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#round)"/>` +
      `<rect x="${f1(x)}" y="${BASE - 15}" width="${f1(w)}" height="5" fill="${p.accent}"/>` +
      `<text class="cv-t" transform="translate(${f1(x + w / 2 - size * 0.35)} ${f1(y + 13)}) rotate(90)" font-size="${f1(size)}" letter-spacing="${(size * TRACKING).toFixed(2)}" style="--ink:${p.ink}">${escapeHtml(p.title)}</text></a>`
    spots.push({ href: p.href, title: p.title, outline: [[x, y - 8], [x + w, y - 8], [x + w, BASE], [x, BASE]] })
    const year = p.date.slice(0, 4)
    if (year !== lastYear) {
      years += `<path d="M${f1(x + 1)} ${BASE + 6}v7" stroke="currentColor" stroke-width="2"/>`
      if (x - lastLabel > 42) {
        years += `<rect x="${f1(x - 3)}" y="${BASE + 14}" width="46" height="21" fill="var(--hero)"/><text x="${f1(x + 1)}" y="${BASE + 30}">${year}</text>`
        lastLabel = x
      }
      lastYear = year
    }
    x += w
  }

  const door = { ...DOOR, y: BASE - DOOR.height }
  const inside = door.width - 2.8
  spines +=
    `<a href="${door.href}" class="sp" aria-label="${door.title}">` +
    `<rect x="${door.x + 1.4}" y="${door.y - 8}" width="${inside}" height="9" fill="#1D2423"/>` +
    `<path d="M${door.x + 1.4} ${door.y - 5.5}h${inside}M${door.x + 1.4} ${door.y - 2.8}h${inside}" stroke="#3AA99F" stroke-opacity=".55" stroke-width=".7"/>` +
    `<rect x="${door.x}" y="${door.y}" width="${door.width}" height="${door.height}" fill="#030505"/>` +
    `<rect x="${door.x}" y="${door.y}" width="${door.width}" height="${door.height}" fill="url(#round)"/>` +
    `<rect x="${door.x}" y="${BASE - 15}" width="${door.width}" height="5" fill="#1D2423"/></a>`
  spots.push({
    href: door.href,
    title: door.title,
    outline: [[door.x, door.y - 8], [door.x + door.width, door.y - 8], [door.x + door.width, BASE], [door.x, BASE]],
  })

  // The undecoded edge stops at the first spine: bytes never cover a title.
  const patch = bytePatch({ y: -66, cols: 82, rows: 47 }, (px) => (px + CELL_W / 2 > LEFT ? 0 : clamp01((LEFT - px) / 30)), seeded(4))
  const defs =
    poolGradient('pool', 760, 200, 900, false) +
    `<clipPath id="jag"><path d="${patch}"/></clipPath>` +
    '<linearGradient id="round"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".16" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>' +
    '<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    `<mask id="under"><rect x="${LEFT}" y="${BASE}" width="1400" height="84" fill="url(#fade)"/></mask>`
  const books = `<g class="years" fill="currentColor">${years}</g>${spines}`
  const ground = `<defs>${defs}</defs>${groundMarkup('pool')}<g class="day" mask="url(#under)"><use href="#bytes" fill="#2b1500"/></g>`
  const markup =
    ground +
    books +
    undecodedMarkup('jag', TOP, BASE - TOP)
  return { markup, books: `<defs>${defs}</defs>${books}`, ground, spots }
}

const VIEW = `0 ${TOP} 1440 ${HEIGHT}`
const LABEL = 'Every post as a book spine, newest first'

/** The drawing for computers, served as a file of its own (app/pictures/live). */
export const shelfLive = async (posts: PostCover[]) =>
  `<svg viewBox="${VIEW}" role="group" aria-label="${LABEL}"><defs>${await byteDefsMarkup(SHELF_GROUND)}</defs>${shelfDrawing(posts).markup}</svg>`

export async function Shelf({ posts }: { posts: PostCover[] }) {
  const live = await shelfLive(posts)
  const picture = headerPicture('shelf', live, { books: true, rest: true })
  return (
    <SoftLinks className='shelf'>
      <LiveDrawing src={versioned('/pictures/live/shelf.txt', live)} viewBox={VIEW} />
      <LoadEarly picture={picture} />
      <FlatPicture picture={picture} box={SHELF_BOX} spots={shelfDrawing(posts).spots} label={LABEL} bytes />
    </SoftLinks>
  )
}
