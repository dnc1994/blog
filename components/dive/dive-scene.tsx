'use client'

import { useEffect, useRef } from 'react'
import type * as T from 'three'
import type { DiveMap } from '@/lib/dive-map'
import { splitTitle } from '@/components/book-cover'
import type { DiveAudio } from './dive-audio'
import { createGlyphRain, cylinderColumns, glyphAtlas, ringColumns } from './glyph-rain'
import { CRTShader } from './crt-pass'
import { ringTexture, wallTexture, type WallLine } from './text-walls'

export type Hover = { index: number; x: number; y: number } | null
export type Phase = 'loading' | 'ready' | 'boot' | 'descent' | 'explore' | 'diving' | 'tunnel'
export type AudioRef = { current: DiveAudio | null }
export type DiveApi = {
  jackIn: (audio: AudioRef) => void
  /** Plunge into the book you have pulled close. */
  plunge: () => void
  /** +1 pulls the next older book close, -1 the next newer one. */
  hop: (dir: 1 | -1) => void
  /** Put the book back and float free. */
  back: () => void
}

type Props = {
  map: DiveMap
  onHover: (h: Hover) => void
  onOpen: (slug: string) => void
  onDepth: (depth: number) => void
  onPhase: (p: Phase) => void
  /** The book the visitor has pulled close (-1: none). */
  onFocus: (index: number) => void
  /** The year of the shelves the visitor is floating past. */
  onYear: (year: number) => void
  onReady: (api: DiveApi) => void
  onFail: () => void
}

// Choreography (seconds)
const BOOT = 1.7
const DESCENT = 5.2
const ARRIVE = 2.6
const APPROACH = 0.95
const TUNNEL = 2.7
// Geometry
const SHAFT_TOP = 330
const SHAFT_END = 44
const SHAFT_R = 7
const CEIL_Y = 28
// The plunge tunnel lives far below everything else, out of sight.
const TUNNEL_Y = -3000
const TUNNEL_LEN = 420
const TUNNEL_R = 5
// The stacks: a lattice of shelves. Depth is time (one wall of shelves per
// year, newest first), height is topic, and every book leaves a trail of its
// own words and ghost copies along the time axis.
const GAP = 14 // between years
const ROW = 4.7 // between topics
const COL = 3.3 // between books on a shelf
const BOOK_W = 2.4
const BOOK_H = 3.6
const WALL0 = -6 // z of the newest wall

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

function glowTexture(THREE: typeof import('three')) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.16, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.34, 'rgba(255,255,255,0.28)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function titleTexture(THREE: typeof import('three'), text: string, color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 96
  const ctx = canvas.getContext('2d')!
  ctx.font = '500 52px "Space Grotesk", "Inter", system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  let label = text
  while (ctx.measureText(label).width > 980 && label.length > 4) label = label.slice(0, -2)
  if (label !== text) label = label.trimEnd() + '…'
  ctx.fillText(label, 20, 50)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return { tex, aspect: Math.min(1, (ctx.measureText(label).width + 40) / 1024) }
}


// Draw a post's book cover onto a canvas. The artwork is the same SVG the
// /posts book view uses, read from hidden <svg data-cover> elements that
// dive-experience renders; typography is a canvas approximation of the CSS.
function coverTexture(THREE: typeof import('three'), slug: string, title: string, year: string) {
  const W = 320, H = 480
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const svg = document.querySelector<SVGSVGElement>(`svg[data-cover="${CSS.escape(slug)}"]`)
  const bg = svg?.dataset.bg ?? '#161514'
  const ink = svg?.dataset.ink ?? '#F2F0E5'
  const accent = svg?.dataset.accent ?? '#D0A215'
  const layout = svg?.dataset.layout ?? 'framed'
  const css = getComputedStyle(document.body)
  const display = css.getPropertyValue('--display').trim() || 'system-ui'
  const sans = css.getPropertyValue('--sans').trim() || 'system-ui'
  const mono = css.getPropertyValue('--mono').trim() || 'monospace'
  const pad = W * 0.07

  // where the art and the title go, per layout
  const art =
    layout === 'bleed' ? { x: 0, y: 0, s: W } : layout === 'inset' ? { x: W * 0.11, y: W * 0.08, s: W * 0.78 } : { x: pad, y: H - 44 - W * 0.86, s: W * 0.86 }
  const text = layout === 'framed' ? { y: pad, h: art.y - pad - 6 } : { y: art.y + art.s + W * 0.06, h: H - 44 - (art.y + art.s + W * 0.06) }

  const wrap = (s: string, max: number) => {
    const units = /[㐀-鿿぀-ヿ]/.test(s) ? Array.from(s) : s.split(' ')
    const join = units.length && units[0].length === 1 && /[㐀-鿿぀-ヿ]/.test(s) ? '' : ' '
    const lines: string[] = []
    let cur = ''
    for (const u of units) {
      const next = cur ? cur + join + u : u
      if (cur && ctx.measureText(next).width > max) {
        lines.push(cur)
        cur = u
      } else cur = next
    }
    if (cur) lines.push(cur)
    return lines
  }

  const paint = (image?: HTMLImageElement) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    if (image) {
      const inner = layout === 'framed' ? art.s * 0.9 : art.s
      const off = (art.s - inner) / 2
      ctx.drawImage(image, art.x + off, art.y + off, inner, inner)
    }
    if (layout === 'framed') {
      ctx.strokeStyle = ink
      ctx.lineWidth = 1.5
      ctx.strokeRect(art.x, art.y, art.s, art.s)
    }
    const { label, main, sub } = splitTitle(title)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, text.y - 2, W, text.h + 2)
    ctx.clip()
    ctx.fillStyle = ink
    ctx.textBaseline = 'top'
    let y = text.y
    if (label) {
      ctx.font = `italic 400 22px ${sans}`
      ctx.fillText(label, pad, y)
      y += 26
    }
    const weight = Array.from(main).reduce((n, c) => n + (/[㐀-鿿぀-ヿ]/.test(c) ? 2 : 1), 0)
    const size = (weight <= 12 ? 11.5 : weight <= 22 ? 9.6 : weight <= 34 ? 8.2 : 7) * (W / 100)
    ctx.font = `700 ${size}px ${display}, ${sans}`
    for (const l of wrap(main.toUpperCase(), W - pad * 2)) {
      ctx.fillText(l, pad, y)
      y += size * 1.06
    }
    if (sub) {
      ctx.font = `italic 400 22px ${sans}`
      y += 4
      for (const l of wrap(sub, W - pad * 2).slice(0, 3)) {
        ctx.fillText(l, pad, y)
        y += 25
      }
    }
    ctx.restore()
    ctx.font = `700 9px ${mono}`
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = ink
    ctx.fillText(`LINGHAO ZHANG · ${year}`, pad, H - 18)
  }

  paint()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  if (svg) {
    const clone = svg.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', '400')
    clone.setAttribute('height', '400')
    const markup = new XMLSerializer()
      .serializeToString(clone)
      .replace(/var\(--ink\)/g, ink)
      .replace(/var\(--accent\)/g, accent)
      .replace(/var\(--bg\)/g, bg)
    const image = new Image()
    image.onload = () => {
      paint(image)
      tex.needsUpdate = true
    }
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup)
  }
  return { tex, bg }
}

function labelTexture(THREE: typeof import('three'), text: string, color: string, px: number, font: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.font = `700 ${px}px ${font}`
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(text, 8, 66)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export default function DiveScene({ map, onHover, onOpen, onDepth, onPhase, onFocus, onYear, onReady, onFail }: Props) {
  const mount = useRef<HTMLDivElement>(null)
  const cb = useRef({ onHover, onOpen, onDepth, onPhase, onFocus, onYear })
  cb.current = { onHover, onOpen, onDepth, onPhase, onFocus, onYear }

  useEffect(() => {
    if (!hasWebGL()) {
      onFail()
      return
    }
    let disposed = false
    let cleanup = () => {}

    ;(async () => {
      const THREE = await import('three')
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { OutputPass }] = await Promise.all([
        import('three/examples/jsm/postprocessing/EffectComposer.js'),
        import('three/examples/jsm/postprocessing/RenderPass.js'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
        import('three/examples/jsm/postprocessing/ShaderPass.js'),
        import('three/examples/jsm/postprocessing/OutputPass.js'),
      ])
      // make sure canvas text uses the real fonts
      await document.fonts?.ready
      if (disposed || !mount.current) return

      const el = mount.current
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const touch = window.matchMedia('(hover: none)').matches
      const small = el.clientWidth < 700

      // ---------- renderer & post ----------
      const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2))
      renderer.setSize(el.clientWidth, el.clientHeight)
      renderer.setClearColor(0x030505, 1)
      el.appendChild(renderer.domElement)
      renderer.domElement.style.display = 'block'
      renderer.domElement.style.touchAction = 'none'
      renderer.domElement.style.cursor = 'grab'

      const scene = new THREE.Scene()
      const fog = new THREE.FogExp2(0x030505, 0.006)
      scene.fog = fog

      const camera = new THREE.PerspectiveCamera(55, el.clientWidth / el.clientHeight, 0.1, 900)
      camera.up.set(0, 0, -1)
      camera.position.set(0, SHAFT_TOP + 20, 0)
      camera.lookAt(0, 0, 0)

      const composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene, camera))
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(el.clientWidth / (small ? 2 : 1), el.clientHeight / (small ? 2 : 1)),
        small ? 0.7 : 0.9,
        0.5,
        0.28
      )
      composer.addPass(bloom)
      const crt = new ShaderPass(CRTShader)
      composer.addPass(crt)
      composer.addPass(new OutputPass())
      const U = crt.uniforms as Record<string, { value: number }>
      U.uBlack.value = 0.35

      const tex = glowTexture(THREE)
      const atlas = glyphAtlas(THREE)
      const groupColor = new Map(map.groups.map((g) => [g.id, new THREE.Color(g.color)]))
      const disposables: { dispose: () => void }[] = [tex, atlas]
      const tint = (group: string, white: number) =>
        '#' + (groupColor.get(group) ?? new THREE.Color('#3AA99F')).clone().lerp(new THREE.Color('#ffffff'), white).getHexString()
      const css = getComputedStyle(document.body)
      const displayFont = css.getPropertyValue('--display').trim() || 'system-ui'
      const monoFont = css.getPropertyValue('--mono').trim() || 'monospace'

      // ---------- the stacks ----------
      const yearOf = (i: number) => Number(map.nodes[i].date.slice(0, 4)) || 0
      // newest first: the order you travel in
      const order = map.nodes.map((_, i) => i).sort((a, b) => map.nodes[b].date.localeCompare(map.nodes[a].date))
      const newestYear = Math.max(...map.nodes.map((_, i) => yearOf(i)))
      const oldestYear = Math.min(...map.nodes.map((_, i) => yearOf(i)))
      const wallZ = (year: number) => WALL0 - (newestYear - year) * GAP
      const rowY = (row: number) => (2 - row) * ROW
      const groupRow = new Map(map.groups.map((g, i) => [g.id, i]))
      const shelf = new Map<string, number[]>()
      for (const i of order) {
        const key = `${yearOf(i)}|${map.nodes[i].group}`
        shelf.set(key, [...(shelf.get(key) ?? []), i])
      }
      const place = map.nodes.map(() => new THREE.Vector3())
      // each book's note: higher shelves sing higher, and neighbours on a shelf step up the scale
      const degree = map.nodes.map(() => 0)
      for (const [key, list] of shelf) {
        const [year, group] = key.split('|')
        // stagger the walls sideways so books in different years don't hide each other
        const shift = Math.round(Math.sin((newestYear - Number(year)) * 2.4) * 2) * COL
        list.forEach((i, k) => (degree[i] = map.groups.length - 1 - (groupRow.get(group) ?? 4) + k))
        list.forEach((i, k) => place[i].set((k - (list.length - 1) / 2) * COL + shift, rowY(groupRow.get(group) ?? 4), wallZ(Number(year))))
      }
      const zFar = wallZ(oldestYear)

      const stacks = new THREE.Group()
      scene.add(stacks)
      const bookGeo = new THREE.PlaneGeometry(BOOK_W, BOOK_H)
      disposables.push(bookGeo)
      const ECHOES = small ? 3 : 5
      const trails: T.Texture[] = []
      const cornerPos: number[] = []
      const cornerCol: number[] = []
      const books = map.nodes.map((n, i) => {
        const { tex: cover, bg } = coverTexture(THREE, n.slug, n.title, n.date.slice(0, 4))
        disposables.push(cover)
        const mat = new THREE.MeshBasicMaterial({ map: cover, transparent: true })
        mat.color.setScalar(0.6)
        const book = new THREE.Mesh(bookGeo, mat)
        book.position.copy(place[i])
        const echoes: T.Mesh[] = []
        book.userData = { scale: 1, target: 1, light: 0.6, lightTo: 0.6, echoes }
        stacks.add(book)

        // the same book at earlier and earlier moments, fading into the past
        for (let k = 1; k <= ECHOES; k++) {
          const echo = new THREE.Mesh(
            bookGeo,
            new THREE.MeshBasicMaterial({ map: cover, transparent: true, opacity: 0.2 * (1 - k / (ECHOES + 1.5)), depthWrite: false })
          )
          echo.position.copy(place[i])
          echo.position.z -= k * 1.15
          echo.userData.opacity = echo.material.opacity
          echoes.push(echo)
          stacks.add(echo)
        }

        // its outline, extruded along time
        const c = new THREE.Color(bg).lerp(new THREE.Color(tint(n.group, 0.2)), 0.5)
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const x = place[i].x + (sx * BOOK_W) / 2, y = place[i].y + (sy * BOOK_H) / 2, z = place[i].z
          cornerPos.push(x, y, z + GAP * 0.85, x, y, z, x, y, z, x, y, z - GAP * 1.9)
          cornerCol.push(0, 0, 0, c.r, c.g, c.b, c.r, c.g, c.b, 0, 0, 0)
        }

        // and its opening line, written along the shelf it sits on
        const line = ringTexture(THREE, n.lines[0] ?? n.title, tint(n.group, 0.5))
        line.repeat.x = 2
        trails.push(line)
        disposables.push(line)
        const len = GAP * 2.3
        const strip = new THREE.Mesh(
          new THREE.PlaneGeometry(len, (len * 48) / 1024 / 2),
          new THREE.MeshBasicMaterial({ map: line, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
        )
        strip.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
        strip.position.set(place[i].x, place[i].y - BOOK_H / 2 - 0.06, place[i].z - GAP * 0.35)
        stacks.add(strip)
        return book
      })
      const cornerGeo = new THREE.BufferGeometry()
      cornerGeo.setAttribute('position', new THREE.Float32BufferAttribute(cornerPos, 3))
      cornerGeo.setAttribute('color', new THREE.Float32BufferAttribute(cornerCol, 3))
      stacks.add(new THREE.LineSegments(cornerGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })))

      // the lattice: shelves and uprights repeating in every direction
      const latPos: number[] = []
      const latCol: number[] = []
      const seg = (a: [number, number, number], b: [number, number, number], c: T.Color, k: number) => {
        latPos.push(...a, ...b)
        latCol.push(c.r * k, c.g * k, c.b * k, c.r * k, c.g * k, c.b * k)
      }
      const teal = new THREE.Color('#3AA99F')
      const span = 46
      for (let year = newestYear + 1; year >= oldestYear - 2; year--) {
        const z = wallZ(year)
        for (let r = -4; r <= 8; r++) {
          const real = r >= 0 && r < map.groups.length && year <= newestYear && year >= oldestYear
          const y = rowY(r) - BOOK_H / 2 - 0.12
          seg([-span, y, z], [span, y, z], real ? groupColor.get(map.groups[r].id)! : teal, real ? 0.75 : 0.22)
        }
        for (let k = -14; k <= 14; k++) seg([(k + 0.5) * COL, -32, z], [(k + 0.5) * COL, 32, z], teal, 0.16)
      }
      for (let k = -14; k <= 14; k += 2) {
        for (let r = -4; r <= 8; r++) {
          seg([(k + 0.5) * COL, rowY(r) - BOOK_H / 2 - 0.12, 24], [(k + 0.5) * COL, rowY(r) - BOOK_H / 2 - 0.12, zFar - 40], teal, 0.14)
        }
      }
      const latGeo = new THREE.BufferGeometry()
      latGeo.setAttribute('position', new THREE.Float32BufferAttribute(latPos, 3))
      latGeo.setAttribute('color', new THREE.Float32BufferAttribute(latCol, 3))
      stacks.add(new THREE.LineSegments(latGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })))

      // signage: the year on every wall, the topic on every shelf
      const topicTex = map.groups.map((g) => {
        const t = labelTexture(THREE, g.label.toUpperCase(), tint(g.id, 0.25), 40, monoFont)
        disposables.push(t)
        return t
      })
      const sign = (t: T.Texture, x: number, y: number, z: number, w: number, opacity: number) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }))
        s.scale.set(w, w / 4, 1)
        s.center.set(0, 0.5)
        s.position.set(x, y, z)
        stacks.add(s)
      }
      for (let year = newestYear; year >= oldestYear; year--) {
        const t = labelTexture(THREE, String(year), '#DA702C', 104, displayFont)
        disposables.push(t)
        sign(t, -11.5, rowY(0) + 4.2, wallZ(year), 7, 0.95)
        topicTex.forEach((tt, r) => sign(tt, -11.5, rowY(r) - 1.3, wallZ(year), 4.6, 0.6))
      }

      // ---------- the shaft you fall through ----------
      const shaft = new THREE.Group()
      scene.add(shaft)
      const shaftRows = 36
      const shaftSize = 0.95
      const bandH = shaftRows * shaftSize * 1.05
      const bands = Math.ceil((SHAFT_TOP - SHAFT_END + 40) / bandH)
      const shaftRain = createGlyphRain(
        THREE,
        atlas,
        cylinderColumns(SHAFT_R, small ? 26 : 42, SHAFT_TOP + 20, bands, bandH),
        { rows: shaftRows, size: shaftSize, color: '#2FB3A5', head: '#E9FFFB', fog: 0.0075, speed: [8, 22] }
      )
      shaft.add(shaftRain.mesh)
      disposables.push(shaftRain.material, shaftRain.mesh.geometry)

      // the shaft walls are written in sentences from every post
      const allLines: WallLine[] = map.nodes.flatMap((n) => n.lines.map((text) => ({ text, color: tint(n.group, 0.3) })))
      const wallTex = wallTexture(THREE, allLines, small ? { width: 1024, height: 512, rows: 12 } : {})
      const wallR = SHAFT_R - 0.9
      const wallH = SHAFT_TOP - SHAFT_END + 70
      // one texture tile spans the circumference; keep glyphs square
      const tileH = 2 * Math.PI * wallR * 0.5
      wallTex.repeat.set(-1, wallH / tileH) // negative: read correctly from inside
      const wallMat = new THREE.MeshBasicMaterial({ map: wallTex, transparent: true, opacity: 0.85, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending })
      const wallGeo = new THREE.CylinderGeometry(wallR, wallR, wallH, 72, 1, true)
      const wall = new THREE.Mesh(wallGeo, wallMat)
      wall.position.y = SHAFT_END - 30 + wallH / 2
      shaft.add(wall)
      disposables.push(wallTex)

      const ringMat = new THREE.LineBasicMaterial({ color: 0x3aa99f, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })
      for (let y = SHAFT_TOP; y > SHAFT_END - 10; y -= 13) {
        const pts: T.Vector3[] = []
        const sides = y % 39 === 0 ? 6 : 64 // every third ring is a hexagon
        for (let i = 0; i <= sides; i++) {
          const a = (i / sides) * Math.PI * 2
          pts.push(new THREE.Vector3(Math.cos(a) * (SHAFT_R + 0.7), y, Math.sin(a) * (SHAFT_R + 0.7)))
        }
        shaft.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat))
      }

      // post titles flying past on the shaft walls
      const titleSprites = map.nodes.map((n, i) => {
        const color = '#' + (groupColor.get(n.group) ?? new THREE.Color('#3AA99F')).clone().lerp(new THREE.Color('#ffffff'), 0.35).getHexString()
        const { tex: t, aspect } = titleTexture(THREE, n.title, color)
        disposables.push(t)
        const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })
        const s = new THREE.Sprite(mat)
        const a = i * 2.39996
        const y = SHAFT_END + 30 + ((i * 0.61803) % 1) * (SHAFT_TOP - SHAFT_END - 50)
        s.position.set(Math.cos(a) * (SHAFT_R - 2.2), y, Math.sin(a) * (SHAFT_R - 2.2))
        // texture is 1024x96 with the title left-aligned; anchor the text's centre
        s.scale.set(9, 9 * (96 / 1024), 1)
        s.center.set(aspect / 2, 0.5)
        shaft.add(s)
        return s
      })

      const arenaRain = createGlyphRain(
        THREE,
        atlas,
        ringColumns(30, 150, small ? 70 : 150, CEIL_Y),
        { rows: 34, size: 1.5, color: '#2AA79B', head: '#C9FFF8', opacity: 1, fog: 0.0065, speed: [3, 9] }
      )
      scene.add(arenaRain.mesh)
      disposables.push(arenaRain.material, arenaRain.mesh.geometry)

      // dust everywhere
      const dustCount = small ? 900 : 1800
      const dustPos = new Float32Array(dustCount * 3)
      for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * 120
        dustPos[i * 3 + 1] = -40 + Math.random() * (SHAFT_TOP + 40)
        dustPos[i * 3 + 2] = 30 - Math.random() * 230
      }
      const dustGeo = new THREE.BufferGeometry()
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
      const dustMat = new THREE.PointsMaterial({ color: 0x3aa99f, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.4, depthWrite: false })
      scene.add(new THREE.Points(dustGeo, dustMat))

      // ---------- interaction ----------
      const raycaster = new THREE.Raycaster()
      const panV = new THREE.Vector3()
      const prevCam = new THREE.Vector3()
      const pointer = new THREE.Vector2(9, 9)
      const HOME = new THREE.Vector3(0, 4.6, 11)
      const camT = HOME.clone() // where the camera is heading
      const parallax = new THREE.Vector2()
      let hovered = -1
      let focused = -1
      let downAt = { x: 0, y: 0 }
      let lastAt = { x: 0, y: 0 }
      let dragging = false
      let moved = false
      let fovKick = 0
      let audio: AudioRef = { current: null }

      let phase: Phase = 'ready'
      let phaseStart = 0
      const setPhase = (p: Phase) => {
        phase = p
        phaseStart = performance.now()
        cb.current.onPhase(p)
      }

      const focusDistance = () => {
        const halfV = Math.tan((55 * Math.PI) / 360)
        // fit the cover's height on wide screens, its width on narrow ones
        return Math.max((BOOK_H * 0.5 * 1.9) / halfV, (BOOK_W * 0.5 * 1.6) / (halfV * camera.aspect))
      }
      const clampTarget = () => {
        camT.x = Math.min(13, Math.max(-13, camT.x))
        camT.y = Math.min(rowY(0) + 3, Math.max(rowY(map.groups.length - 1) - 3, camT.y))
        camT.z = Math.min(20, Math.max(zFar - 6, camT.z))
      }

      const applyEmphasis = () => {
        books.forEach((b, j) => {
          const u = b.userData
          u.target = j === focused ? 1.12 : j === hovered ? 1.08 : 1
          u.lightTo = j === focused || j === hovered ? 0.92 : focused !== -1 ? 0.38 : 0.6
        })
        renderer.domElement.style.cursor = hovered !== -1 ? 'pointer' : dragging ? 'grabbing' : 'grab'
      }

      // where a book sits across the screen, for stereo placement
      const panOf = (i: number) => Math.max(-1, Math.min(1, panV.copy(place[i]).project(camera).x))

      const setHovered = (i: number) => {
        if (i !== hovered && i !== -1 && i !== focused) audio.current?.note(degree[i], panOf(i), 'hover')
        hovered = i
        applyEmphasis()
      }

      const focusOn = (i: number) => {
        if (phase !== 'explore' || arriving || i === focused) return
        focused = i
        audio.current?.note(degree[i], panOf(i) * 0.5, 'focus')
        camT.copy(place[i])
        camT.z += focusDistance()
        fovKick = reduced ? 0 : 1
        if (!reduced) U.uAberration.value = Math.max(U.uAberration.value, 0.012)
        applyEmphasis()
        cb.current.onFocus(i)
      }

      const unfocus = (drift = true) => {
        if (focused === -1) return
        focused = -1
        if (drift) camT.z += 5
        clampTarget()
        applyEmphasis()
        cb.current.onFocus(-1)
      }

      const pick = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect()
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
        raycaster.setFromCamera(pointer, camera)
        const hit = raycaster.intersectObjects(books, false)[0]
        return hit ? books.findIndex((b) => b === hit.object) : -1
      }

      // the plunge: a tunnel whose walls are this post's own sentences
      let tunnel: T.Group | null = null
      let tunnelTex: T.Texture | null = null
      let tunnelTitle: T.Sprite | null = null
      const buildTunnel = (i: number) => {
        const n = map.nodes[i]
        const lines = (n.lines.length ? n.lines : [n.title]).map((text, k) => ({ text, color: tint(n.group, k === 0 ? 0.75 : 0.4) }))
        const t = wallTexture(THREE, lines, { ...(small ? { width: 1024, height: 512, rows: 10 } : { rows: 16 }), seed: i + 11 })
        const tile = 2 * Math.PI * TUNNEL_R * 0.5
        t.repeat.set(-1, TUNNEL_LEN / tile)
        const g = new THREE.Group()
        const wallMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(TUNNEL_R, TUNNEL_R, TUNNEL_LEN, 72, 1, true),
          new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 1, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending })
        )
        wallMesh.rotation.x = Math.PI / 2 // axis along z
        wallMesh.position.z = -TUNNEL_LEN / 2 + 10
        g.add(wallMesh)
        const ribMat = new THREE.LineBasicMaterial({ color: new THREE.Color(tint(n.group, 0.2)), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })
        for (let z = 0; z > -TUNNEL_LEN; z -= 14) {
          const pts: T.Vector3[] = []
          for (let k = 0; k <= 6; k++) {
            const a = (k / 6) * Math.PI * 2 + z * 0.02
            pts.push(new THREE.Vector3(Math.cos(a) * (TUNNEL_R + 0.4), Math.sin(a) * (TUNNEL_R + 0.4), z))
          }
          g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ribMat))
        }
        // the title waits at the far end and fills the view on impact
        const { tex: tt, aspect } = titleTexture(THREE, n.title, '#ffffff')
        const title = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
        title.scale.set(7, 7 * (96 / 1024), 1)
        title.center.set(aspect / 2, 0.5)
        title.position.z = -TUNNEL_LEN + 40
        title.userData.aspect = aspect
        g.add(title)
        g.position.y = TUNNEL_Y
        scene.add(g)
        disposables.push(t, tt)
        tunnel = g
        tunnelTex = t
        tunnelTitle = title
      }


      // dive into a book: fly at its cover, warp the lens, then the tunnel
      let diveTarget = -1
      const diveFrom = new THREE.Vector3()
      const startDive = (i: number) => {
        diveTarget = i
        if (!reduced) buildTunnel(i)
        diveFrom.copy(camera.position)
        audio.current?.plunge()
        setPhase('diving')
      }

      const onMove = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect()
        parallax.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1))
        if (phase !== 'explore' || arriving) return
        if (dragging) {
          const dx = e.clientX - lastAt.x, dy = e.clientY - lastAt.y
          lastAt = { x: e.clientX, y: e.clientY }
          if (!moved && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) {
            moved = true
            unfocus(false)
          }
          if (moved) {
            camT.x -= dx * 0.022
            // a finger swipes through the years; a mouse slides across the wall
            if (e.pointerType === 'touch') camT.z += dy * 0.09
            else camT.y += dy * 0.022
            clampTarget()
          }
          return
        }
        if (touch) return
        const i = pick(e.clientX, e.clientY)
        if (i !== hovered) setHovered(i)
      }
      const onDown = (e: PointerEvent) => {
        downAt = lastAt = { x: e.clientX, y: e.clientY }
        dragging = true
        moved = false
        renderer.domElement.setPointerCapture?.(e.pointerId)
        applyEmphasis()
      }
      const onUp = (e: PointerEvent) => {
        dragging = false
        applyEmphasis()
        if (phase !== 'explore' || arriving || moved) return
        // click a book to pull it close; click the one in your hands to plunge in
        const i = pick(e.clientX, e.clientY)
        if (i === -1) unfocus()
        else if (i === focused) startDive(i)
        else focusOn(i)
      }
      const onWheel = (e: WheelEvent) => {
        if (phase !== 'explore' || arriving) return
        e.preventDefault()
        unfocus(false)
        camT.z -= Math.max(-120, Math.min(120, e.deltaY)) * 0.035
        clampTarget()
      }
      renderer.domElement.addEventListener('pointermove', onMove)
      renderer.domElement.addEventListener('pointerdown', onDown)
      renderer.domElement.addEventListener('pointerup', onUp)
      renderer.domElement.addEventListener('wheel', onWheel, { passive: false })

      const onResize = () => {
        camera.aspect = el.clientWidth / el.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(el.clientWidth, el.clientHeight)
        composer.setSize(el.clientWidth, el.clientHeight)
      }
      window.addEventListener('resize', onResize)

      // ---------- choreography ----------
      const enterExplore = () => {
        camera.up.set(0, 1, 0)
        camera.position.copy(HOME)
        prevCam.copy(HOME)
        camT.copy(HOME)
        camera.lookAt(HOME.x, HOME.y, HOME.z - 12)
        shaft.visible = false
        fog.density = 0.0125
        setPhase('explore')
      }

      const api: DiveApi = {
        jackIn(a) {
          if (phase !== 'ready') return
          audio = a
          if (reduced) {
            audio.current?.drone()
            enterExplore()
            return
          }
          setPhase('boot')
        },
        plunge() {
          if (phase === 'explore' && !arriving && focused !== -1) startDive(focused)
        },
        hop(dir) {
          if (phase !== 'explore' || arriving) return
          if (focused === -1) {
            // start with the book nearest to where you are floating
            const ahead = camera.position.z - focusDistance()
            let best = order[0]
            let bestD = Infinity
            for (const i of order) {
              const d = Math.abs(place[i].z - ahead) * 2 + Math.abs(place[i].x - camera.position.x) + Math.abs(place[i].y - camera.position.y)
              if (d < bestD) {
                bestD = d
                best = i
              }
            }
            return focusOn(best)
          }
          const next = order[order.indexOf(focused) + dir]
          if (next !== undefined) focusOn(next)
        },
        back: () => {
          if (phase === 'explore') unfocus()
        },
      }

      const v = new THREE.Vector3()
      const look = new THREE.Vector3()
      const arrivalCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(0, SHAFT_END, 0),
        new THREE.Vector3(0, SHAFT_END - 22, 0.01),
        new THREE.Vector3(0, 12, HOME.z * 0.7),
        HOME.clone()
      )
      const upA = new THREE.Vector3(0, 0, -1)
      const upB = new THREE.Vector3(0, 1, 0)
      let raf = 0
      let lastYear = -1
      let last = performance.now()
      const debugScale = Number(new URLSearchParams(window.location.search).get('timescale')) || 1
      const timeScale = (reduced ? 0.25 : 1) * debugScale
      let clockT = 0
      let arriving = false
      let viewShift = 0
      let bloomMix = 0
      const bloomBase = small ? 0.7 : 0.9

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const rawDt = (now - last) / 1000
        const dt = Math.min(rawDt, 0.05)
        last = now
        clockT += dt * timeScale
        const t = ((now - phaseStart) / 1000) * debugScale

        shaftRain.material.uniforms.uTime.value = clockT
        arenaRain.material.uniforms.uTime.value = clockT
        U.uTime.value = clockT

        // frame-rate independent decay, so slow devices don't get a lingering flash
        U.uAberration.value += (0.0018 - U.uAberration.value) * (1 - Math.exp(-rawDt * 3 * debugScale))
        U.uFlash.value += (0 - U.uFlash.value) * (1 - Math.exp(-rawDt * 4 * debugScale))

        if (phase === 'ready') {
          // idle: hover at the mouth of the shaft, looking down
          camera.position.set(0, SHAFT_TOP + 20 + Math.sin(clockT * 0.6) * 1.5, 0)
          camera.lookAt(0, 0, 0)
        } else if (phase === 'boot') {
          const k = clamp01(t / BOOT)
          U.uBlack.value = 0.35 + 0.65 * Math.min(1, k * 3) * (1 - clamp01((k - 0.8) / 0.2))
          if (k >= 1) {
            U.uBlack.value = 0
            U.uFlash.value = 0.7
            U.uAberration.value = 0.03
            audio.current?.whoosh(DESCENT + 0.4)
            setPhase('descent')
          }
        } else if (phase === 'descent') {
          const k = clamp01(t / DESCENT)
          const e = easeInOut(k)
          const y = SHAFT_TOP + 20 + (SHAFT_END - SHAFT_TOP - 20) * e
          const speed = Math.sin(k * Math.PI) // 0 → 1 → 0
          const shake = speed * 0.14
          camera.position.set((Math.random() - 0.5) * shake, y, (Math.random() - 0.5) * shake)
          camera.up.copy(upA)
          camera.lookAt(0, 0, 0)
          camera.fov = 55 + 26 * speed
          camera.updateProjectionMatrix()
          shaftRain.material.uniforms.uBoost.value = speed * 0.8
          U.uAberration.value = Math.max(U.uAberration.value, 0.002 + speed * 0.008)
          fog.density = 0.004
          cb.current.onDepth(Math.round((SHAFT_TOP + 20 - y) * 11))
          if (k >= 1) {
            U.uFlash.value = 0.45
            U.uAberration.value = 0.02
            audio.current?.drone()
            audio.current?.arrive()
            arriving = true
            setPhase('explore')
          }
        } else if (phase === 'diving' && diveTarget !== -1) {
          const k = clamp01(t / APPROACH)
          const target = place[diveTarget]
          const e = easeInOut(k)
          v.copy(target).sub(diveFrom).multiplyScalar(e * 0.97).add(diveFrom)
          camera.position.copy(v)
          camera.lookAt(target)
          camera.fov = 55 + 50 * e
          camera.updateProjectionMatrix()
          U.uAberration.value = 0.002 + e * 0.04
          U.uFlash.value = Math.max(U.uFlash.value, clamp01((k - 0.7) / 0.3) * (tunnel ? 0.8 : 1))
          if (k >= 1 && diveTarget !== -1) {
            if (tunnel) {
              // through the cover and into the text
              camera.up.set(0, 1, 0)
              camera.position.set(0, TUNNEL_Y, 0)
              camera.lookAt(0, TUNNEL_Y, -TUNNEL_LEN)
              fog.density = 0.018
              audio.current?.tunnel(TUNNEL)
              setPhase('tunnel')
            } else {
              const slug = map.nodes[diveTarget].slug
              diveTarget = -1
              cb.current.onOpen(slug)
            }
          }
        } else if (phase === 'tunnel' && diveTarget !== -1 && tunnelTitle) {
          const k = clamp01(t / TUNNEL)
          const e = k * k * (3 - 2 * k) // accelerate away, brake into the title
          // stop where the whole title just fits the view
          const stopZ = tunnelTitle.position.z + Math.max(3.2, (7 * tunnelTitle.userData.aspect * 1.12) / (2 * Math.tan((62 * Math.PI) / 360) * camera.aspect))
          const z = stopZ * e
          const speed = Math.sin(k * Math.PI)
          const shake = speed * 0.1
          camera.position.set((Math.random() - 0.5) * shake, TUNNEL_Y + (Math.random() - 0.5) * shake, z)
          camera.up.set(Math.sin(k * 1.4), Math.cos(k * 1.4), 0) // slow roll
          camera.lookAt(0, TUNNEL_Y, z - 10)
          camera.fov = 62 + 34 * speed
          camera.updateProjectionMatrix()
          if (tunnelTex) tunnelTex.offset.x += dt * 0.05
          tunnelTitle.material.opacity = clamp01((k - 0.25) / 0.3)
          U.uAberration.value = Math.max(U.uAberration.value, 0.003 + speed * 0.014)
          U.uFlash.value = Math.max(U.uFlash.value, clamp01((k - 0.9) / 0.1))
          cb.current.onDepth(Math.round((SHAFT_TOP - SHAFT_END + 20) * 11 + 400 + -z * 22))
          if (k >= 1) {
            const slug = map.nodes[diveTarget].slug
            diveTarget = -1
            cb.current.onOpen(slug)
          }
        }

        // arrival: swing out of the bottom of the shaft to face the shelves
        if (phase === 'explore' && arriving) {
          const k = clamp01(t / ARRIVE)
          const e = easeOut(k)
          arrivalCurve.getPoint(e, v)
          camera.position.copy(v)
          camera.up.copy(upA).lerp(upB, e).normalize()
          look.set(0, HOME.y * e, -30 * e)
          camera.lookAt(look)
          camera.fov = 81 - 26 * e
          camera.updateProjectionMatrix()
          fog.density = 0.004 + (0.0125 - 0.004) * e
          shaftFade(1 - e)
          cb.current.onDepth(Math.round((SHAFT_TOP - SHAFT_END + 20) * 11 + e * 400))
          if (k >= 1) {
            arriving = false
            enterExplore()
          }
        } else if (phase === 'explore') {
          // float toward where you are heading; the view leans with the pointer
          const ease = reduced ? 1 : 1 - Math.exp(-dt * (focused !== -1 ? 4.2 : 3))
          camera.position.lerp(camT, ease)
          const lean = focused !== -1 ? 0.25 : 1
          const bob = reduced ? 0 : Math.sin(clockT * 0.5) * 0.12
          look.set(camera.position.x + parallax.x * 2.2 * lean, camera.position.y + parallax.y * 1.4 * lean + bob, camera.position.z - 12)
          camera.lookAt(look)
          fovKick += (0 - fovKick) * Math.min(1, dt * 3)
          camera.fov = 55 + 9 * fovKick
          camera.updateProjectionMatrix()
          // sound follows travel: older shelves are lower and darker, speed is a rush of air
          const moved3 = camera.position.distanceTo(prevCam) / Math.max(dt, 0.001)
          prevCam.copy(camera.position)
          audio.current?.travel((WALL0 - (camera.position.z - focusDistance())) / (WALL0 - zFar), moved3 / 24)
          const year = Math.min(newestYear, Math.max(oldestYear, Math.round(newestYear - (WALL0 - (camera.position.z - focusDistance())) / GAP)))
          if (year !== lastYear) {
            lastYear = year
            cb.current.onYear(year)
          }
        }

        const inStacks = phase === 'explore' && !arriving
        // the fall and the tunnel glow hard; the covers need their colours left alone
        const calm = phase === 'explore' || phase === 'diving' ? 1 : 0
        bloomMix += (calm - bloomMix) * Math.min(1, dt * 2.5)
        bloom.strength = bloomBase * (1 - 0.6 * bloomMix)
        bloom.threshold = 0.28 + 0.5 * bloomMix
        // while a book is pulled close, lift it above the panel at the bottom
        const shiftTo = inStacks && focused !== -1 ? (small ? 0.15 : 0.1) : 0
        if (Math.abs(shiftTo - viewShift) > 0.0005) {
          viewShift += (shiftTo - viewShift) * Math.min(1, dt * 4)
          const w = el.clientWidth, h = el.clientHeight
          camera.setViewOffset(w, h, 0, h * viewShift, w, h)
        } else if (viewShift !== shiftTo) {
          viewShift = shiftTo
          if (shiftTo === 0) camera.clearViewOffset()
        }

        books.forEach((b, j) => {
          const u = b.userData
          u.scale += (u.target - u.scale) * Math.min(1, dt * 8)
          b.scale.setScalar(u.scale)
          u.light += (u.lightTo - u.light) * Math.min(1, dt * 6)
          const m = b.material as T.MeshBasicMaterial
          m.color.setScalar(u.light)
          // books you are about to fly through thin out instead of filling the view
          const near = inStacks && j !== focused ? clamp01((camera.position.z - b.position.z - 1.2) / 3.2) : 1
          m.opacity = near
          ;(u.echoes as T.Mesh[]).forEach((e) => ((e.material as T.MeshBasicMaterial).opacity = e.userData.opacity * near))
        })
        if (!reduced) trails.forEach((tr, i) => (tr.offset.x -= dt * (0.012 + (i % 5) * 0.004) * timeScale))
        if (shaft.visible) wallTex.offset.x += dt * 0.012 * timeScale

        if (inStacks && hovered !== -1 && hovered !== focused && !dragging) {
          v.copy(place[hovered])
          v.y -= BOOK_H / 2
          v.project(camera)
          const rect = el.getBoundingClientRect()
          cb.current.onHover({ index: hovered, x: ((v.x + 1) / 2) * rect.width, y: ((1 - v.y) / 2) * rect.height })
        } else {
          cb.current.onHover(null)
        }

        composer.render(dt)
      }

      const shaftFade = (o: number) => {
        ringMat.opacity = 0.4 * o
        shaftRain.material.uniforms.uOpacity.value = o
        wallMat.opacity = 0.85 * o
        titleSprites.forEach((s) => ((s.material as T.SpriteMaterial).opacity = 0.9 * o))
      }

      raf = requestAnimationFrame(frame)
      setPhase('ready')
      onReady(api)

      cleanup = () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('resize', onResize)
        renderer.domElement.removeEventListener('pointermove', onMove)
        renderer.domElement.removeEventListener('pointerdown', onDown)
        renderer.domElement.removeEventListener('pointerup', onUp)
        renderer.domElement.removeEventListener('wheel', onWheel)
        scene.traverse((o) => {
          const obj = o as T.Mesh
          obj.geometry?.dispose?.()
          const mat = obj.material as T.Material | T.Material[] | undefined
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
          else mat?.dispose?.()
        })
        disposables.forEach((d) => d.dispose())
        composer.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    })().catch((err) => {
      console.error(err)
      onFail()
    })

    return () => {
      disposed = true
      cleanup()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map])

  return <div ref={mount} className='absolute inset-0' />
}
