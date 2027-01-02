import { bytePatch, CELL_W, clamp01, seeded } from '@/lib/bytes'
import { escapeHtml } from '@/lib/cover-markup'
import type { PostCover } from '@/lib/covers'
import { Scene, postBook } from '@/lib/scene'
import { versioned } from '@/lib/versioned'
import { TRACKING, wrapTitle } from '@/lib/title-metrics'
import { softShadow } from '@/lib/soft-shadow'
import { byteDefsMarkup, groundMarkup, poolGradient, undecodedMarkup } from './byte-ground'
import { FlatPicture, type Spot } from './flat-picture'
import { headerPicture, LoadEarly } from './header-picture'
import { LiveDrawing } from './live-drawing'
import { SoftLinks } from './soft-links'

/*
 * The home header: the pinned posts (app/featured.ts) arranged as a still life.
 * Night and day each have their own arrangement. The order in featured.ts picks
 * the place: the second post gets the middle of the table, the sixth lies open.
 * There is room for nine.
 */

export type Arrangement = 'table' | 'rows'

/** Rows of bytes the stage needs, and where they start: far enough up to fill the header behind the title and intro. */
export const STAGE_GROUND = { rows: 90, y: -440 }

const HEIGHT = 545
/** Size of the books against the numbers in `arrange`. Keeps the header short enough to leave room for the text above it. */
const SCALE = 0.82
/** How far the books move together as they shrink; 1 leaves their middles where they are. */
const SPREAD = 0.94
/** The picture for touch devices includes the bytes that run up behind the title. */
export const STAGE_BOX = { x: 0, y: STAGE_GROUND.y, width: 1440, height: HEIGHT - STAGE_GROUND.y }
/** Where the books are in it, down to its bottom edge. Phones get them once more, sharp. */
export const STAGE_BOOKS_BOX = { x: 0, y: -40, width: 1440, height: HEIGHT + 40 }

const thickness = (words: number, k: number) => SCALE * (14 + Math.min(words, 3000) * k)
const middle = (x: number) => 720 + (x - 720) * SPREAD

type Slot = [index: number, x: number, y: number, yaw: number, height: number]

function arrange(scene: Scene, pinned: PostCover[], arrangement: Arrangement) {
  const stand = ([i, x, y, yaw, h]: Slot, z: number, k: number, delay: number) => {
    const p = pinned[i]
    if (p) scene.add(postBook(p), [middle(x + h / 3) - (SCALE * h) / 3, SCALE * y, z], SCALE * h, thickness(p.words, k), { yaw, delay })
  }
  if (arrangement === 'rows') {
    const back: Slot[] = [[5, 4, 215, 10, 410], [0, 294, 215, -8, 410], [1, 574, 215, 9, 440], [6, 868, 215, -9, 424], [8, 1158, 215, 9, 410]]
    const front: Slot[] = [[7, 296, -128, 8, 290], [2, 520, -128, -9, 300], [3, 748, -128, 9, 290], [4, 970, -128, -8, 276]]
    ;[...back, ...front].forEach((s, i) => stand(s, 0, 0.0155, i))
    return
  }
  stand([0, 104, 215, 17, 368], 0, 0.0155, 1)
  stand([2, 446, 225, -8, 404], 0, 0.0155, 2)
  stand([1, 604, -62, 15, 552], 0, 0.02, 3)
  let z = 0
  ;([[6, 0.6, 0], [7, -1.6, -12], [3, 1.8, -4]] as const).forEach(([i, yaw, dx], n) => {
    const p = pinned[i]
    if (!p) return
    const t = thickness(p.words, 0.022) + 3
    scene.add(postBook(p), [middle(1398 - 215 + dx) + SCALE * 215, SCALE * (-62 + n * 4), z], SCALE * 430, t, { yaw, lie: true, delay: 3 + n })
    z += t + 0.5
  })
  stand([4, 976, 70, 13, 318], z, 0.03, 7)
  stand([8, 1172, 84, -7, 318], z, 0.02, 8)
}

/** Both pages of the open book: title and first lines left, the artwork right. */
function spread(id: string, p: PostCover) {
  const size = Math.min(36, p.size * 1.1)
  const title = p.lines
    .map((l, i) => `<text class="cv-t" x="20" y="${52 + i * size}" font-size="${size}" letter-spacing="${size * TRACKING}">${escapeHtml(l)}</text>`)
    .join('')
  const top = 52 + p.lines.length * size - 6
  const text = wrapTitle(p.description, 11, 162)
    .slice(0, 4)
    .map((l, i) => `<text class="cv-f" x="20" y="${top + i * 18}" font-size="11">${escapeHtml(l)}</text>`)
    .join('')
  // Hotel California's road runs across the gutter, so its ground does too.
  const ground = p.slug === 'hotel-california-2025' ? `<rect y="234" width="201" height="66" fill="${p.ink}"/>` : ''
  return (
    `<g id="${id}spread" style="--bg:${p.bg};--ink:${p.ink};--accent:${p.accent}"><rect width="400" height="300" fill="${p.bg}"/>${ground}` +
    `<svg x="200" y="100" width="200" height="200" viewBox="0 0 100 100"><use href="#art-${p.slug}"/></svg>${title}${text}</g>`
  )
}

/** The header as SVG markup, its books and its bytes alone, and where they are. It draws `#bytes` and the covers' artwork by reference. */
export async function stageDrawing(pinned: PostCover[], arrangement: Arrangement): Promise<{ markup: string; books: string; ground: string; spots: Spot[] }> {
  const id = arrangement[0]
  const scene = new Scene(id, 26, 418)
  arrange(scene, pinned, arrangement)
  const open = arrangement === 'table' ? pinned[5] : undefined
  const lying = open && scene.open([middle(306), SCALE * -262, 0], SCALE * 240, SCALE * 360, -5, open.ink)

  const { cast, contact } = scene.ground()
  const day = arrangement === 'rows'
  const shadow = await softShadow({ x: -100, y: -180, width: 1640, height: 1100 }, [
    { shapes: cast, blur: 13, opacity: day ? 0.55 : 0.8 },
    { shapes: contact, blur: 5, opacity: 0.95 },
  ])
  const { rows, y } = STAGE_GROUND
  // The undecoded edge stops short of the leftmost book: bytes never cover a book.
  const edge = Math.min(...scene.boxes.flatMap((b) => scene.outline(b).map(([x]) => x))) - 8
  const patch = bytePatch({ y, cols: 80, rows }, (px) => (px + CELL_W / 2 > edge ? 0 : Math.pow(clamp01((edge - px) / 110), 0.9)), seeded(11))

  const defs =
    scene.defs() +
    (open ? spread(id, open) + lying!.defs : '') +
    poolGradient(`${id}pool`, 760, 330, 820, true) +
    `<clipPath id="${id}jag"><path d="${patch}"/></clipPath>` +
    (day ? `<mask id="${id}shadow" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="${HEIGHT}">${shadow}</mask>` : '')

  const link = (href: string, title: string, delay: number, body: string) =>
    `<a href="${href}" class="bk" aria-label="${escapeHtml(title)}" style="animation-delay:${(0.07 * delay).toFixed(2)}s">${body}</a>`
  const books =
    scene.boxes.map((b) => (b.book ? link(b.book.href, b.book.title, b.delay, scene.draw(b)) : '')).join('') +
    (open ? link(open.href, open.title, 1, lying!.body) : '')

  const spots = scene.boxes.flatMap((b) => {
    const target = b.book ?? open
    return target ? [{ href: target.href, title: target.title, outline: scene.outline(b) }] : []
  })
  const ground =
    `<defs>${defs}</defs>${groundMarkup(`${id}pool`)}` +
    (day ? `<g mask="url(#${id}shadow)"><use href="#bytes" fill="#2b1500"/></g>` : shadow)
  const markup =
    ground +
    books +
    (day ? '' : undecodedMarkup(`${id}jag`, y, HEIGHT - y))
  return { markup, books: `<defs>${defs}</defs>${books}`, ground, spots }
}

const LABEL = 'Pinned posts, as books'

/** The drawing for computers, served as a file of its own (app/pictures/live). */
export async function stageLive(pinned: PostCover[]): Promise<string> {
  const drawings = [await stageDrawing(pinned, 'table'), await stageDrawing(pinned, 'rows')].map(
    (d, i) => `<svg viewBox="0 0 1440 ${HEIGHT}" role="group" aria-label="${LABEL}" class="${i ? 'day-only' : 'night-only'}">${d.markup}</svg>`
  )
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${await byteDefsMarkup(STAGE_GROUND)}</defs></svg>${drawings.join('')}`
}

export async function HomeStage({ pinned }: { pinned: PostCover[] }) {
  const { spots: night } = await stageDrawing(pinned, 'table')
  const { spots: day } = await stageDrawing(pinned, 'rows')
  const live = await stageLive(pinned)
  const picture = headerPicture('home', live, { books: true })
  return (
    <SoftLinks className='stage' centerOnPhones>
      <LiveDrawing src={versioned('/pictures/live/home.txt', live)} viewBox={`0 0 1440 ${HEIGHT}`} />
      <LoadEarly picture={picture} />
      <div className='night-only'>
        <FlatPicture picture={picture} box={STAGE_BOX} spots={night} label={LABEL} bytes />
      </div>
      <div className='day-only'>
        <FlatPicture picture={picture} box={STAGE_BOX} spots={day} label={LABEL} bytes />
      </div>
    </SoftLinks>
  )
}
