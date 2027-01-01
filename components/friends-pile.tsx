import { versioned } from '@/lib/versioned'
import { FRIENDS } from '@/app/home-data'
import { CELL_H, CELL_W, byteField } from '@/lib/bytes'
import { escapeHtml } from '@/lib/cover-markup'
import { domain } from '@/lib/domain'
import { Scene } from '@/lib/scene'
import type { ViewBox } from '@/lib/picture'
import { softShadow } from '@/lib/soft-shadow'
import { groundTitles } from './byte-ground'
import { FlatPicture, type Spot } from './flat-picture'
import { LiveDrawing } from './live-drawing'

// How each book sits in the pile, from the bottom up.
const POSES = [
  { yaw: 0.3, dx: 0, h: 560, t: 56 },
  { yaw: -0.8, dx: -16, h: 540, t: 48 },
  { yaw: 0.6, dx: 10, h: 552, t: 54 },
  { yaw: -0.5, dx: -6, h: 520, t: 46 },
  { yaw: 0.9, dx: 14, h: 536, t: 52 },
  { yaw: -1.6, dx: -10, h: 500, t: 50 },
]

/** The pile as SVG markup, and where its books are. */
export async function pileDrawing(): Promise<{ markup: string; spots: Spot[]; box: ViewBox }> {
  const scene = new Scene('f')
  let z = 0
  const boxes = [...FRIENDS].reverse().map((f, i) => {
    const { yaw, dx, h, t } = POSES[i % POSES.length]
    const rings = [16, 38, 60, 82].map((r) => `<circle cx="100" cy="150" r="${r}"/>`).join('')
    const face = `<rect width="200" height="300" fill="${f.bg}"/><g fill="none" stroke="${f.ink}" stroke-width="9">${rings}</g>`
    const box = scene.add(
      { key: f.name, title: f.name, href: f.href, address: domain(f.href), bg: f.bg, ink: f.ink, face },
      [610 + dx, i * 9, z],
      h,
      t,
      { yaw, lie: true }
    )
    z += t + 0.5
    return box
  })

  const points = boxes.flatMap((b) => b.C.map((c) => scene.project(c)))
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const [x0, x1] = [Math.floor(Math.min(...xs) - 30), Math.ceil(Math.max(...xs) + 34)]
  const [y0, y1] = [Math.floor(Math.min(...ys) - 12), Math.ceil(Math.max(...ys) + 26)]
  const { cast, contact } = scene.ground()
  const field = byteField(await groundTitles(), {
    x: x0 - 100,
    y: y0 - 10,
    cols: Math.ceil((x1 - x0 + 200) / CELL_W),
    rows: Math.ceil((y1 - y0 + 60) / CELL_H),
  })
  const shadow = await softShadow({ x: x0 - 120, y: y0 - 40, width: x1 - x0 + 260, height: y1 - y0 + 120 }, [
    { shapes: cast + contact, blur: 9, opacity: 1 },
  ])
  const markup =
    `<defs>${scene.defs()}<g id="fbytes" class="bytes">${field}</g>` +
    `<mask id="fshadow" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="${x0 - 120}" y="${y0 - 40}" width="${x1 - x0 + 260}" height="${y1 - y0 + 120}">${shadow}</mask></defs>` +
    '<g mask="url(#fshadow)" aria-hidden="true"><use href="#fbytes" fill="#06231f"/></g>' +
    boxes
      .map((b) => `<a href="${b.book!.href}" target="_blank" rel="noopener noreferrer" class="bk" aria-label="${escapeHtml(b.book!.title)}">${scene.draw(b)}</a>`)
      .join('')
  return {
    markup,
    spots: boxes.map((b) => ({ href: b.book!.href, title: b.book!.title, outline: scene.outline(b) })),
    box: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 },
  }
}

const LABEL = "Friends' sites"

const viewBox = (box: ViewBox) => `${box.x} ${box.y} ${box.width} ${box.height}`

/** The drawing for computers, served as a file of its own (app/pictures/live). */
export async function pileLive(): Promise<string> {
  const { markup, box } = await pileDrawing()
  return `<svg viewBox="${viewBox(box)}" role="group" aria-label="${LABEL}">${markup}</svg>`
}

/** Friends' sites as a pile of books, casting a shadow made of bytes. */
export async function FriendsPile() {
  const { spots, box } = await pileDrawing()
  const live = await pileLive()
  return (
    <div className='pile'>
      <LiveDrawing src={versioned('/pictures/live/friends.txt', live)} viewBox={viewBox(box)} />
      <FlatPicture picture={{ night: versioned('/pictures/friends.webp', live), 'night-avif': versioned('/pictures/friends.avif', live) }} box={box} spots={spots} label={LABEL} />
    </div>
  )
}
