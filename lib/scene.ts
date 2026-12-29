import { type CoverFace, coverMarkup, escapeHtml } from './cover-markup'
import { textWidth } from './title-metrics'

/*
 * A tiny orthographic renderer for books, used to stage still lifes in SVG.
 * World axes: x right, y away from the viewer, z up. Books are boxes; faces are
 * drawn with their cover art mapped on, and shadows are projected exactly, both
 * onto the ground and onto the other books.
 */

type V3 = [number, number, number]
type P2 = [number, number]

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]]
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3): V3 => mul(a, 1 / Math.sqrt(dot(a, a)))
const f1 = (n: number) => String(Math.round(n * 10) / 10)

function hull(points: P2[]): P2[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (pts.length < 3) return pts
  const half = (ps: P2[]) => {
    const r: P2[] = []
    for (const p of ps) {
      while (r.length > 1) {
        const [a, b] = [r[r.length - 2], r[r.length - 1]]
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break
        r.pop()
      }
      r.push(p)
    }
    return r.slice(0, -1)
  }
  return [...half(pts), ...half([...pts].reverse())]
}

/** What a book in a scene shows: a post's cover, or anything with a title and an address. */
export type SceneBook = {
  key: string
  title: string
  href: string
  address: string
  bg: string
  ink: string
  /** Front cover on a 200 x 300 board. */
  face: string
}

export function postBook(c: CoverFace & { title: string; href: string }): SceneBook {
  return { key: c.slug, title: c.title, href: c.href, address: c.offset, bg: c.bg, ink: c.ink, face: coverMarkup(c) }
}

type Box = { book?: SceneBook; O: V3; U: V3; V: V3; N: V3; W: number; H: number; t: number; C: V3[]; delay: number }

const SHADOW = '#160c08'
/** Outlines stacked into a soft edge. A blur filter per face costs phones too much memory. */
const PENUMBRA = [0, 4, 9, 14]

export class Scene {
  boxes: Box[] = []
  private ce: number
  private se: number
  private cam: V3
  private light: V3 = norm([-0.72, -0.95, 1.1])
  private ids = 0

  /** `id` prefixes every generated id, so several scenes can share a page. */
  constructor(private id: string, elevation = 26, private oy = 0) {
    const e = (elevation * Math.PI) / 180
    this.ce = Math.cos(e)
    this.se = Math.sin(e)
    this.cam = [0, -this.ce, this.se]
  }

  project(p: V3): P2 {
    return [p[0], this.oy - (p[2] * this.ce + p[1] * this.se)]
  }

  private poly(ps: V3[]) {
    return ps.map((p) => this.project(p).map(f1).join(',')).join(' ')
  }

  private matrix(o: V3, x: V3, y: V3) {
    const f = (v: V3) => [v[0], -(v[2] * this.ce + v[1] * this.se)]
    return `matrix(${[...f(x), ...f(y)].map((n) => n.toFixed(4)).join(' ')} ${this.project(o).map((n) => n.toFixed(2)).join(' ')})`
  }

  /** Adds a book of height `h` and thickness `t`: standing, or with `lie` flat on its back. */
  add(book: SceneBook, O: V3, h: number, t: number, { yaw = 0, lie = false, delay = 0 } = {}): Box {
    const w = (h * 2) / 3
    const a = (yaw * Math.PI) / 180
    const [s, c] = [Math.sin(a), Math.cos(a)]
    const [U, V, N]: V3[] = lie
      ? [[-s, c, 0], [-c, -s, 0], [0, 0, 1]]
      : [[c, s, 0], [0, 0, 1], [s, -c, 0]]
    const C: V3[] = []
    for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) C.push(add(add(add(O, U, i * w), V, j * h), N, k * t))
    const box = { book, O, U, V, N, W: w, H: h, t, C, delay }
    this.boxes.push(box)
    return box
  }

  /** Outline of a box's shadow on the plane through `at` with normal `n`. */
  private shadowOn(box: Box, at: V3, n: V3): P2[] | null {
    const facing = dot(this.light, n)
    if (facing <= 0.02) return null
    const height = (p: V3) => dot(add(p, at, -1), n)
    if (Math.max(...box.C.map(height)) <= 0.5) return null
    const pts = box.C.filter((p) => height(p) >= 0)
    for (let i = 0; i < 8; i++) {
      for (const m of [1, 2, 4]) {
        if (i & m) continue
        const [A, B] = [box.C[i], box.C[i | m]]
        const [da, db] = [height(A), height(B)]
        if (da * db < 0) pts.push(add(A, add(B, A, -1), da / (da - db)))
      }
    }
    const h = hull(pts.map((p) => this.project(add(p, this.light, -height(p) / facing))))
    return h.length > 2 ? h : null
  }

  /** The box's silhouette in the drawing. */
  outline(box: Box): P2[] {
    return hull(box.C.map((c) => this.project(c)))
  }

  /** Shadows on the ground: the cast ones, and the tight contact ones. */
  ground(): { cast: string; contact: string } {
    let cast = ''
    let contact = ''
    const polygon = (h: P2[]) => `<polygon points="${h.map((q) => q.map(Math.round).join(',')).join(' ')}"/>`
    for (const b of this.boxes) {
      const h = this.shadowOn(b, [0, 0, 0], [0, 0, 1])
      if (h) cast += polygon(h)
      if (Math.min(...b.C.map((c) => c[2])) < 2) {
        const foot = b.C.filter((c) => c[2] < b.t * 0.6 + 2).map((c): V3 => [c[0], c[1], 0])
        contact += polygon(hull(foot.map((p) => this.project(p))))
      }
    }
    return { cast, contact }
  }

  /** All visible faces of a book, shaded, with the shadows other boxes cast on it. */
  draw(box: Box): string {
    const { book, O, U, V, N, W, H, t } = box
    if (!book) return ''
    const { bg, ink } = book
    let out = ''
    const visible = (n: V3) => dot(n, this.cam) > 0.01

    const shade = (P: V3[], n: V3) => {
      const k = Math.max(0, dot(n, this.light)) / 0.43
      const pts = this.poly(P)
      out += k < 1
        ? `<polygon points="${pts}" fill="${SHADOW}" opacity="${Math.min(0.5, (1 - k) * 0.55).toFixed(2)}"/>`
        : `<polygon points="${pts}" fill="#fff" opacity="${Math.min(0.1, (k - 1) * 0.12).toFixed(2)}"/>`
      let cast = ''
      for (const other of this.boxes) {
        if (other === box) continue
        const h = this.shadowOn(other, P[0], n)
        if (h) cast += `M${h.map((q) => q.map(Math.round).join(' ')).join('L')}Z`
      }
      if (cast) {
        const id = `${this.id}c${++this.ids}`
        out += `<clipPath id="${id}"><polygon points="${pts}"/></clipPath><g clip-path="url(#${id})" fill="${SHADOW}" stroke="${SHADOW}">${PENUMBRA.map((w) => `<path d="${cast}" stroke-width="${w}" opacity=".1"/>`).join('')}</g>`
      }
    }
    // The block of leaves between the boards, seen edge-on.
    const pages = (P0: V3, X: V3, len: number) => {
      const c = 1.7
      const q = (x: number, h: number) => add(add(P0, X, x), N, h)
      out += `<polygon points="${this.poly([q(0, 0), q(len, 0), q(len, t), q(0, t)])}" fill="${bg}"/>`
      out += `<polygon points="${this.poly([q(0, c), q(len, c), q(len, t - c), q(0, t - c)])}" fill="#F7F3EA"/>`
      const m = Math.max(4, Math.floor(t / 3.4))
      let d = ''
      for (let i = 1; i < m; i++) {
        const h = c + ((t - 2 * c) * i) / m + (((i * 37) % 7) - 3) * 0.12
        d += `M${this.project(q(0, h)).map(f1).join(' ')}L${this.project(q(len, h)).map(f1).join(' ')}`
      }
      out += `<path d="${d}" stroke="#7d6a58" stroke-width=".7" opacity=".42" fill="none"/>`
    }
    const quad = (B: V3, X: V3, len: number): V3[] => [B, add(B, X, len), add(add(B, X, len), N, t), add(B, N, t)]

    if (visible(mul(V, -1))) { pages(O, U, W); shade(quad(O, U, W), mul(V, -1)) }
    if (visible(V)) { const B = add(O, V, H); pages(B, U, W); shade(quad(B, U, W), V) }
    if (visible(U)) { const B = add(O, U, W); pages(B, V, H); shade(quad(B, V, H), U) }
    if (visible(mul(U, -1))) {
      const k = H / 300
      const th = t / k
      const m = this.matrix(add(add(O, V, H), N, t), mul(V, -k), mul(N, -k))
      const small = Math.min(9.5, th * 0.36)
      const room = 300 - 38 - book.address.length * small * 0.62
      const size = Math.min(15, th * 0.5, room / textWidth(book.title))
      out +=
        `<g transform="${m}"><rect width="300" height="${f1(th)}" fill="${bg}"/>` +
        `<text class="cv-t" x="12" y="${f1(th / 2 + size * 0.35)}" font-size="${f1(size)}" letter-spacing="-.2" style="--ink:${ink}">${escapeHtml(book.title)}</text>` +
        `<text class="cv-f cv-m" x="288" y="${f1(th / 2 + small * 0.35)}" text-anchor="end" font-size="${f1(small)}" style="--ink:${ink}">${escapeHtml(book.address)}</text></g>`
      shade(quad(O, V, H), mul(U, -1))
    }
    if (visible(N)) {
      const m = this.matrix(add(add(O, V, H), N, t), mul(U, W / 200), mul(V, -H / 300))
      out +=
        `<g transform="${m}">${book.face}<rect width="2.2" height="300" fill="#fff" opacity=".16"/><rect x="7" width="1" height="300" fill="#000" opacity=".22"/>` +
        `<rect x="8" width="1.4" height="300" fill="#fff" opacity=".14"/><rect width="200" height="300" fill="url(#${this.id}sheen)"/></g>`
      const Q = add(O, N, t)
      shade([Q, add(Q, U, W), add(add(Q, U, W), V, H), add(Q, V, H)], N)
      if (N[2] < 0.5) {
        const a = this.project(add(Q, V, H))
        const b = this.project(add(add(Q, V, H), U, W))
        out += `<path d="M${a.map(f1).join(' ')}L${b.map(f1).join(' ')}" stroke="#fff" opacity=".35"/>`
      }
    }
    return out
  }

  /**
   * A book lying open, its foot towards the viewer. `<g id="{id}spread">` must
   * hold both pages on a 400 x 300 board. Leaves curve down into the gutter, so
   * the spread is cut into strips that each follow the page's slope.
   */
  open(O: V3, W: number, H: number, yaw: number, cover: string, left = 15, right = 24): { defs: string; body: string } {
    const n = 26
    const a = (yaw * Math.PI) / 180
    const U: V3 = [Math.cos(a), Math.sin(a), 0]
    const V: V3 = [-Math.sin(a), Math.cos(a), 0]
    const at = (x: number, y: number, z: number): V3 => add(add(add(O, U, x), V, y), [0, 0, 1], z)
    const height = (q: number, t: number) =>
      t * (0.3 + 0.7 * (1 - Math.exp(-q * 9))) + (q < 1 ? 15 * Math.pow(Math.max(0, Math.sin(Math.min(1, q * 1.02) * Math.PI)), 0.8) * (1 - q * 0.55) : 0)
    let defs = ''
    const g = 4
    let body = `<polygon points="${this.poly([at(-W - g, -g, 0), at(W + g, -g, 0), at(W + g, H + g, 0), at(-W - g, H + g, 0)])}" fill="${cover}"/>`
    for (const [side, t] of [[-1, left], [1, right]]) {
      const xs = Array.from({ length: n + 1 }, (_, i) => Math.pow(i / n, 1.35))
      const top = xs.map((q) => at(side * W * q, 0, height(q, t)))
      body += `<polygon points="${this.poly([...top, at(side * W, 0, 1.5), at(0, 0, 1.5)])}" fill="#F3EEE4"/>`
      for (let k = 1; k < 7; k++) {
        const line = xs.map((q) => this.project(at(side * W * q, 0, 1.5 + ((height(q, t) - 1.5) * k) / 7)).map(f1).join(' '))
        body += `<path d="M${line.join('L')}" fill="none" stroke="#7d6a58" stroke-width=".7" opacity=".45"/>`
      }
      // Light across the page, collected per strip and turned into one gradient.
      const p0 = this.project([0, 0, 0])
      const pv = this.project(V)
      const dl = Math.hypot(pv[0] - p0[0], pv[1] - p0[1])
      const dir: P2 = [-(pv[1] - p0[1]) / dl, (pv[0] - p0[0]) / dl]
      const along = (p: V3) => { const q = this.project(p); return q[0] * dir[0] + q[1] * dir[1] }
      const stops: P2[] = []
      for (let i = 0; i < n; i++) {
        const [q0, q1] = [xs[i], xs[i + 1]]
        const [z0, z1] = [height(q0, t), height(q1, t)]
        const A = at(side * W * q0, H, z0)
        const B = at(side * W * q1, H, z1)
        const w = 200 * (q1 - q0)
        let X = mul(add(B, A, -1), 1 / w)
        let P = A
        let x0 = 200 + 200 * q0
        if (side < 0) { P = B; X = mul(X, -1); x0 = 200 - 200 * q1 }
        const id = `${this.id}p${++this.ids}`
        defs += `<clipPath id="${id}"><rect x="${(x0 - 2).toFixed(2)}" width="${(w + 4).toFixed(2)}" height="300"/></clipPath>`
        body += `<g transform="${this.matrix(add(P, X, -x0), X, mul(V, -H / 300))}"><g clip-path="url(#${id})"><use href="#${this.id}spread"/></g></g>`
        stops.push([along(at((side * W * (q0 + q1)) / 2, 0, (z0 + z1) / 2)), Math.max(0, dot(norm(cross(X, V)), this.light)) / 0.64])
      }
      stops.sort((p, q) => p[0] - q[0])
      const [s0, s1] = [stops[0][0], stops[n - 1][0]]
      const gid = `${this.id}g${side + 1}`
      defs +=
        `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f1(s0 * dir[0])}" y1="${f1(s0 * dir[1])}" x2="${f1(s1 * dir[0])}" y2="${f1(s1 * dir[1])}">` +
        stops.map(([x, k]) => `<stop offset="${((x - s0) / (s1 - s0)).toFixed(3)}" stop-color="${k < 1 ? '#3a1210' : '#fff'}" stop-opacity="${(k < 1 ? Math.min(0.55, (1 - k) * 0.75) : Math.min(0.25, (k - 1) * 0.5)).toFixed(3)}"/>`).join('') +
        '</linearGradient>'
      body += `<polygon points="${this.poly([...top, ...[...xs].reverse().map((q) => at(side * W * q, H, height(q, t)))])}" fill="url(#${gid})"/>`
    }
    const lift = 20
    const C: V3[] = []
    for (const x of [-W - g, W + g]) for (const y of [-g, H + g]) for (const z of [0, lift]) C.push(at(x, y, z))
    this.boxes.push({ O, U, V, N: [0, 0, 1], W, H, t: lift, C, delay: 1 })
    return { defs, body }
  }

  /** The gradient that `draw` refers to. */
  defs(): string {
    return `<linearGradient id="${this.id}sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".13"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>`
  }
}
