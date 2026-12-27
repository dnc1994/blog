import { bytePatch, clamp01, seeded } from '@/lib/bytes'
import { escapeHtml } from '@/lib/cover-markup'
import type { PostCover } from '@/lib/covers'
import { Scene, postBook } from '@/lib/scene'
import { TRACKING, wrapTitle } from '@/lib/title-metrics'
import { groundMarkup, poolGradient, undecodedMarkup } from './byte-ground'
import { SoftLinks } from './soft-links'

/*
 * The home header: the pinned posts (app/featured.ts) arranged as a still life.
 * Night and day each have their own arrangement. The order in featured.ts picks
 * the place: the second post gets the middle of the table, the sixth lies open.
 */

export type Arrangement = 'table' | 'rows'

/** Rows of bytes the stage needs, and where they start. */
export const STAGE_GROUND = { rows: 98, y: -176 }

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

function stageMarkup(id: string, pinned: PostCover[], arrangement: Arrangement): string {
  const scene = new Scene(id, 26, 512)
  arrange(scene, pinned, arrangement)
  const open = arrangement === 'table' ? pinned[5] : undefined
  const lying = open && scene.open([306, -262, 0], 240, 360, -5, open.ink)

  const { cast, contact } = scene.ground()
  const shadows = (soft: number, tight: number) =>
    `<g opacity="${soft}" filter="url(#${id}b2)">${cast}</g><g opacity="${tight}" filter="url(#${id}b3)">${contact}</g>`
  const { rows, y } = STAGE_GROUND
  const patch = bytePatch({ y, cols: 80, rows }, (px, py) => Math.pow(clamp01((262 - px + 0.12 * (py - 350)) / 120), 0.9), seeded(11))

  const defs =
    scene.defs() +
    (open ? spread(id, open) + lying!.defs : '') +
    poolGradient(`${id}pool`, 760, 440, 820, true) +
    `<clipPath id="${id}jag"><path d="${patch}"/></clipPath>` +
    `<mask id="${id}shadow" maskUnits="userSpaceOnUse" x="-100" y="-180" width="1640" height="1100"><g fill="#fff">${shadows(0.55, 0.95)}</g></mask>`

  const link = (href: string, title: string, delay: number, body: string) =>
    `<a href="${href}" class="bk" aria-label="${escapeHtml(title)}" style="animation-delay:${(0.07 * delay).toFixed(2)}s">${body}</a>`
  const books = scene.boxes
    .map((b) => (b.book ? link(b.book.href, b.book.title, b.delay, scene.draw(b)) : ''))
    .join('')

  return (
    `<defs>${defs}</defs>${groundMarkup(`${id}pool`)}` +
    `<g class="night" fill="#080B0B">${shadows(0.8, 0.95)}</g>` +
    `<g class="day" mask="url(#${id}shadow)"><use href="#bytes" fill="#2b1500"/></g>` +
    books +
    (open ? link(open.href, open.title, 1, lying!.body) : '') +
    undecodedMarkup(`${id}jag`, y, 1080)
  )
}

export function HomeStage({ pinned }: { pinned: PostCover[] }) {
  return (
    <SoftLinks className='stage' centerOnPhones>
      {(['table', 'rows'] as const).map((a) => (
        <svg
          key={a}
          viewBox='0 0 1440 726'
          role='group'
          aria-label='Pinned posts, as books'
          className={a === 'table' ? 'night-only' : 'day-only'}
          dangerouslySetInnerHTML={{ __html: stageMarkup(a[0], pinned, a) }}
        />
      ))}
    </SoftLinks>
  )
}
