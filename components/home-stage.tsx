import { bytePatch, clamp01, seeded } from '@/lib/bytes'
import { escapeHtml } from '@/lib/cover-markup'
import type { PostCover } from '@/lib/covers'
import { Scene, postBook } from '@/lib/scene'
import { TRACKING, wrapTitle } from '@/lib/title-metrics'
import { softShadow } from '@/lib/soft-shadow'
import { byteDefsMarkup, groundMarkup, poolGradient, undecodedMarkup } from './byte-ground'
import { FlatPicture, type Spot } from './flat-picture'
import { LiveDrawing } from './live-drawing'
import { SoftLinks } from './soft-links'

/*
 * The home header: the pinned posts (app/featured.ts) arranged as a still life.
 * Night and day each have their own arrangement. The order in featured.ts picks
 * the place: the second post gets the middle of the table, the sixth lies open.
 */

export type Arrangement = 'table' | 'rows'

/** Rows of bytes the stage needs, and where they start. */
export const STAGE_GROUND = { rows: 98, y: -176 }

const HEIGHT = 726
/** The picture for touch devices includes the bytes that run up behind the title. */
export const STAGE_BOX = { x: 0, y: STAGE_GROUND.y, width: 1440, height: HEIGHT - STAGE_GROUND.y }

const thickness = (words: number, k: number) => 14 + Math.min(words, 3000) * k

type Slot = [index: number, x: number, y: number, yaw: number, height: number]

function arrange(scene: Scene, pinned: PostCover[], arrangement: Arrangement) {
  const stand = ([i, x, y, yaw, h]: Slot, z: number, k: number, delay: number) => {
    const p = pinned[i]
    if (p) scene.add(postBook(p), [x, y, z], h, thickness(p.words, k), { yaw, delay })
  }
  if (arrangement === 'rows') {
    const back: Slot[] = [[0, 74, 215, 12, 410], [1, 398, 215, -9, 446], [6, 742, 215, 11, 424], [5, 1022, 215, -8, 424]]
    const front: Slot[] = [[7, 216, -128, -7, 300], [2, 524, -128, 10, 318], [3, 826, -128, -9, 300], [4, 1240, -128, 9, 276]]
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
    const t = thickness(p.words, 0.022) + 4
    scene.add(postBook(p), [1398 + dx, -62 + n * 4, z], 430, t, { yaw, lie: true, delay: 3 + n })
    z += t + 0.5
  })
  stand([4, 1084, 70, 13, 338], z, 0.03, 7)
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

/** The header as SVG markup, and where its books are. It draws `#bytes` and the covers' artwork by reference. */
export async function stageDrawing(pinned: PostCover[], arrangement: Arrangement): Promise<{ markup: string; spots: Spot[] }> {
  const id = arrangement[0]
  const scene = new Scene(id, 26, 512)
  arrange(scene, pinned, arrangement)
  const open = arrangement === 'table' ? pinned[5] : undefined
  const lying = open && scene.open([306, -262, 0], 240, 360, -5, open.ink)

  const { cast, contact } = scene.ground()
  const day = arrangement === 'rows'
  const shadow = await softShadow({ x: -100, y: -180, width: 1640, height: 1100 }, [
    { shapes: cast, blur: 13, opacity: day ? 0.55 : 0.8 },
    { shapes: contact, blur: 5, opacity: 0.95 },
  ])
  const { rows, y } = STAGE_GROUND
  const patch = bytePatch({ y, cols: 80, rows }, (px, py) => Math.pow(clamp01((262 - px + 0.12 * (py - 350)) / 120), 0.9), seeded(11))

  const defs =
    scene.defs() +
    (open ? spread(id, open) + lying!.defs : '') +
    poolGradient(`${id}pool`, 760, 440, 820, true) +
    `<clipPath id="${id}jag"><path d="${patch}"/></clipPath>` +
    (day ? `<mask id="${id}shadow" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="726">${shadow}</mask>` : '')

  const link = (href: string, title: string, delay: number, body: string) =>
    `<a href="${href}" class="bk" aria-label="${escapeHtml(title)}" style="animation-delay:${(0.07 * delay).toFixed(2)}s">${body}</a>`
  const books = scene.boxes
    .map((b) => (b.book ? link(b.book.href, b.book.title, b.delay, scene.draw(b)) : ''))
    .join('')

  const spots = scene.boxes.flatMap((b) => {
    const target = b.book ?? open
    return target ? [{ href: target.href, title: target.title, outline: scene.outline(b) }] : []
  })
  const markup =
    `<defs>${defs}</defs>${groundMarkup(`${id}pool`)}` +
    (day ? `<g mask="url(#${id}shadow)"><use href="#bytes" fill="#2b1500"/></g>` : shadow) +
    books +
    (open ? link(open.href, open.title, 1, lying!.body) : '') +
    (day ? '' : undecodedMarkup(`${id}jag`, y, 1080))
  return { markup, spots }
}

const LABEL = 'Pinned posts, as books'

export async function HomeStage({ pinned }: { pinned: PostCover[] }) {
  const night = await stageDrawing(pinned, 'table')
  const day = await stageDrawing(pinned, 'rows')
  const live = [night, day]
    .map((d, i) => `<svg viewBox="0 0 1440 ${HEIGHT}" role="group" aria-label="${LABEL}" class="${i ? 'day-only' : 'night-only'}">${d.markup}</svg>`)
    .join('')
  return (
    <SoftLinks className='stage' centerOnPhones>
      <LiveDrawing html={`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${await byteDefsMarkup(STAGE_GROUND)}</defs></svg>${live}`} />
      <div className='night-only'>
        <FlatPicture night='home-night' box={STAGE_BOX} spots={night.spots} label={LABEL} />
      </div>
      <div className='day-only'>
        <FlatPicture night='home-day' box={STAGE_BOX} spots={day.spots} label={LABEL} />
      </div>
    </SoftLinks>
  )
}
