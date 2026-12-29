'use client'

import { useEffect, useRef } from 'react'
import type * as T from 'three'
import type { DiveMap } from '@/lib/dive-map'
import { contrast } from '@/lib/contrast'
import type { DiveAudio } from './dive-audio'
import { createGlyphRain, cylinderColumns, glyphAtlas, ringColumns } from './glyph-rain'
import { CRTShader } from './crt-pass'
import { byteTexture, coverTexture, loadFonts, titleTexture } from './book-face'
import { wallTexture, type WallLine } from './text-walls'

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

// One colour for everything that isn't a book
const LINE = '#3AA99F'
const PAPER = '#E8F4F1'
// three writes a clear colour into the composer unconverted, so anything but black comes out as grey
const GROUND = 0x000000
// Books, and the lettering among them, are drawn on their own layer, past the bloom and the lens
const BOOKS = 1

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
      await loadFonts(map.nodes.map((n) => n.title).join('') + map.groups.map((g) => g.label).join('') + '0123456789')
      if (disposed || !mount.current) return

      const el = mount.current
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const touch = window.matchMedia('(hover: none)').matches
      const small = el.clientWidth < 700

      // ---------- renderer & post ----------
      const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2))
      renderer.setSize(el.clientWidth, el.clientHeight)
      renderer.setClearColor(GROUND, 1)
      el.appendChild(renderer.domElement)
      renderer.domElement.style.display = 'block'
      renderer.domElement.style.touchAction = 'none'
      renderer.domElement.style.cursor = 'grab'

      const scene = new THREE.Scene()
      // black, because fog on the additive lines would otherwise add up to grey
      const fog = new THREE.FogExp2(GROUND, 0.006)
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

      const booksTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4 })
      const sizeBooks = () => {
        const s = renderer.getDrawingBufferSize(new THREE.Vector2())
        booksTarget.setSize(s.x, s.y)
      }
      sizeBooks()
      crt.uniforms.tBooks.value = booksTarget.texture
      const renderBooks = () => {
        camera.layers.set(BOOKS)
        renderer.setRenderTarget(booksTarget)
        renderer.setClearColor(0x000000, 0)
        renderer.clear()
        renderer.render(scene, camera)
        renderer.setRenderTarget(null)
        renderer.setClearColor(GROUND, 1)
        camera.layers.set(0)
      }

      const atlas = glyphAtlas(THREE)
      const disposables: { dispose: () => void }[] = [atlas, booksTarget]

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

      for (const [key, list] of shelf) {
        const [year, group] = key.split('|')
        // stagger the walls sideways so books in different years don't hide each other
        const shift = Math.round(Math.sin((newestYear - Number(year)) * 2.4) * 2) * COL
        list.forEach((i, k) => place[i].set((k - (list.length - 1) / 2) * COL + shift, rowY(groupRow.get(group) ?? 4), wallZ(Number(year))))
      }
      const zFar = wallZ(oldestYear)

      const stacks = new THREE.Group()
      scene.add(stacks)
      const bookGeo = new THREE.PlaneGeometry(BOOK_W, BOOK_H)
      disposables.push(bookGeo)
      const ECHOES = small ? 3 : 5
      const trails: T.Texture[] = []
      const COVER_PX = small ? 320 : 400
      // four strips of bytes running back in time from a book's edges, fading out
      const beamGeo = new THREE.BufferGeometry()
      {
        const pos: number[] = [], uv: number[] = [], col: number[] = [], index: number[] = []
        const len = GAP * 1.7, w = 0.5
        const [hx, hy] = [BOOK_W / 2, BOOK_H / 2]
        const strips = [[-hx, hy, -hx + w, hy], [hx, hy, hx, hy - w], [hx, -hy, hx - w, -hy], [-hx, -hy, -hx, -hy + w]]
        strips.forEach(([x0, y0, x1, y1], k) => {
          pos.push(x0, y0, 0, x1, y1, 0, x0, y0, -len, x1, y1, -len)
          const shift = k * 0.27
          uv.push(shift, 1, shift, 0, shift + 1.5, 1, shift + 1.5, 0)
          col.push(1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0)
          index.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2)
        })
        beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
        beamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
        beamGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
        beamGeo.setIndex(index)
      }
      const books = map.nodes.map((n, i) => {
        const cover = coverTexture(THREE, n.cover, COVER_PX)
        disposables.push(cover)
        const mat = new THREE.MeshBasicMaterial({ map: cover, transparent: true })
        const book = new THREE.Mesh(bookGeo, mat)
        book.position.copy(place[i])
        const echoes: T.Mesh[] = []
        book.userData = { scale: 1, target: 1, light: 1, lightTo: 1, echoes, cover }
        book.layers.set(BOOKS)
        stacks.add(book)

        // the same boards at earlier and earlier moments, fading into the past
        for (let k = 1; k <= ECHOES; k++) {
          const echo = new THREE.Mesh(
            bookGeo,
            new THREE.MeshBasicMaterial({ color: n.cover.bg, transparent: true, opacity: 0.26 * (1 - k / (ECHOES + 1)), depthWrite: false })
          )
          echo.position.copy(place[i])
          echo.position.z -= k * 1.15
          echo.userData.opacity = echo.material.opacity
          echo.layers.set(BOOKS)
          echoes.push(echo)
          stacks.add(echo)
        }

        // and the bytes of its opening line, trailing off into the past
        const bytes = byteTexture(THREE, n.lines[0] ?? n.title, i + 1)
        trails.push(bytes)
        disposables.push(bytes)
        const beam = new THREE.Mesh(
          beamGeo,
          new THREE.MeshBasicMaterial({ map: bytes, color: LINE, vertexColors: true, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
        )
        beam.position.copy(place[i])
        stacks.add(beam)
        return book
      })
      // the lattice: shelves and uprights repeating in every direction
      const latPos: number[] = []
      const latCol: number[] = []
      const line = new THREE.Color(LINE)
      const seg = (a: [number, number, number], b: [number, number, number], k: number) => {
        latPos.push(...a, ...b)
        latCol.push(line.r * k, line.g * k, line.b * k, line.r * k, line.g * k, line.b * k)
      }
      const span = 46
      for (let year = newestYear + 1; year >= oldestYear - 2; year--) {
        const z = wallZ(year)
        for (let r = -4; r <= 8; r++) {
          const real = r >= 0 && r < map.groups.length && year <= newestYear && year >= oldestYear
          const y = rowY(r) - BOOK_H / 2 - 0.12
          seg([-span, y, z], [span, y, z], real ? 0.24 : 0.03)
        }
        for (let k = -14; k <= 14; k++) seg([(k + 0.5) * COL, -32, z], [(k + 0.5) * COL, 32, z], 0.02)
      }
      for (let k = -14; k <= 14; k += 2) {
        for (let r = -4; r <= 8; r++) {
          seg([(k + 0.5) * COL, rowY(r) - BOOK_H / 2 - 0.12, 24], [(k + 0.5) * COL, rowY(r) - BOOK_H / 2 - 0.12, zFar - 40], 0.04)
        }
      }
      const latGeo = new THREE.BufferGeometry()
      latGeo.setAttribute('position', new THREE.Float32BufferAttribute(latPos, 3))
      latGeo.setAttribute('color', new THREE.Float32BufferAttribute(latCol, 3))
      stacks.add(new THREE.LineSegments(latGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })))

      // signage: each shelf's topic on its lip, and the year standing behind its wall
      const topicTex = new Map(map.groups.map((g) => [g.id, titleTexture(THREE, [g.label], PAPER, 64)]))
      topicTex.forEach((t) => disposables.push(t.tex))
      const lettering = ({ tex, w, h }: ReturnType<typeof titleTexture>, em: number, color = '#ffffff') => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w * em, h * em),
          new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, depthWrite: false })
        )
        m.layers.set(BOOKS)
        stacks.add(m)
        return m
      }
      const labels: T.Mesh[] = []
      for (const [key, list] of shelf) {
        const t = topicTex.get(key.split('|')[1])
        if (!t) continue
        const em = 0.52
        const first = place[list[0]]
        const label = lettering(t, em)
        labels.push(label)
        label.position.set(first.x - BOOK_W / 2 + (t.w * em) / 2, first.y - BOOK_H / 2 - 0.12 - (t.h * em) / 2, first.z)
      }
      const years: T.Mesh[] = []
      for (let year = newestYear; year >= oldestYear; year--) {
        const t = titleTexture(THREE, [String(year)], '#ffffff', small ? 200 : 420)
        disposables.push(t.tex)
        const m = lettering(t, small ? 4.4 : 11, LINE)
        m.position.set(0, small ? 3.5 : 4.6, wallZ(year) - GAP * 0.5)
        years.push(m)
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
      const allLines: WallLine[] = map.nodes.flatMap((n) => n.lines.map((text, i) => ({ text, color: i % 3 ? LINE : PAPER })))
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
        const { tex: t, w, h } = titleTexture(THREE, n.cover.lines, PAPER, 72)
        disposables.push(t)
        const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })
        const s = new THREE.Sprite(mat)
        const a = i * 2.39996
        const y = SHAFT_END + 30 + ((i * 0.61803) % 1) * (SHAFT_TOP - SHAFT_END - 50)
        s.position.set(Math.cos(a) * (SHAFT_R - 2.2), y, Math.sin(a) * (SHAFT_R - 2.2))
        const em = Math.min(0.62, 5 / w)
        s.scale.set(w * em, h * em, 1)
        shaft.add(s)
        return s
      })

      const arenaRain = createGlyphRain(
        THREE,
        atlas,
        ringColumns(30, 150, small ? 70 : 150, CEIL_Y),
        { rows: 34, size: 1.5, color: LINE, head: PAPER, opacity: 0.4, fog: 0.0065, speed: [3, 9] }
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
      const dustMat = new THREE.PointsMaterial({ color: LINE, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.22, depthWrite: false })
      scene.add(new THREE.Points(dustGeo, dustMat))

      // ---------- interaction ----------
      const raycaster = new THREE.Raycaster()
      raycaster.layers.set(BOOKS)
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
          u.lightTo = focused === -1 || j === focused || j === hovered ? 1 : 0.22
        })
        renderer.domElement.style.cursor = hovered !== -1 ? 'pointer' : dragging ? 'grabbing' : 'grab'
      }

      const setHovered = (i: number) => {
        hovered = i
        applyEmphasis()
      }

      let sharp: T.Texture | null = null
      const blur = () => {
        if (focused === -1) return
        ;(books[focused].material as T.MeshBasicMaterial).map = books[focused].userData.cover
        sharp?.dispose()
        sharp = null
      }

      const focusOn = (i: number) => {
        if (phase !== 'explore' || arriving || i === focused) return
        blur()
        focused = i
        // the cover in your hands is redrawn large enough to read up close
        sharp = coverTexture(THREE, map.nodes[i].cover, 800)
        ;(books[i].material as T.MeshBasicMaterial).map = sharp
        camT.copy(place[i])
        camT.z += focusDistance()
        fovKick = reduced ? 0 : 1
        audio.current?.hold()
        if (!reduced) U.uAberration.value = Math.max(U.uAberration.value, 0.012)
        applyEmphasis()
        cb.current.onFocus(i)
      }

      const unfocus = (drift = true) => {
        if (focused === -1) return
        blur()
        focused = -1
        audio.current?.release()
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
        // lit by the book's own brightest colour
        const { bg, ink, accent } = n.cover
        const glow = contrast(accent, '#030505') > 4 ? accent : contrast(bg, '#030505') > contrast(ink, '#030505') ? bg : ink
        const lines = (n.lines.length ? n.lines : [n.title]).map((text, k) => ({ text, color: k === 0 ? PAPER : glow }))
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
        const ribMat = new THREE.LineBasicMaterial({ color: glow, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })
        for (let z = 0; z > -TUNNEL_LEN; z -= 14) {
          const pts: T.Vector3[] = []
          for (let k = 0; k <= 6; k++) {
            const a = (k / 6) * Math.PI * 2 + z * 0.02
            pts.push(new THREE.Vector3(Math.cos(a) * (TUNNEL_R + 0.4), Math.sin(a) * (TUNNEL_R + 0.4), z))
          }
          g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ribMat))
        }
        // the title waits at the far end and fills the view on impact
        const { tex: tt, w, h } = titleTexture(THREE, n.cover.lines, '#ffffff', 160)
        const title = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, transparent: true, depthWrite: false, fog: false }))
        title.scale.set(w, h, 1)
        title.layers.set(BOOKS)
        title.position.z = -TUNNEL_LEN + 40
        title.userData = { w, h }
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
        sizeBooks()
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
            U.uBlack.value = 0
            audio.current?.room()
            enterExplore()
            return
          }
          audio.current?.fall(BOOT / debugScale, DESCENT / debugScale)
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
            audio.current?.room()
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
              audio.current?.tunnel(TUNNEL / debugScale)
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
          const stopZ = tunnelTitle.position.z + Math.max(tunnelTitle.userData.h * 1.6, (tunnelTitle.userData.w * 1.12) / camera.aspect) / (2 * Math.tan((62 * Math.PI) / 360))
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
          // sound follows travel: it wears out with age, and speed is a little air
          const moved3 = camera.position.distanceTo(prevCam) / Math.max(dt, 0.001)
          prevCam.copy(camera.position)
          audio.current?.travel((WALL0 - (camera.position.z - focusDistance())) / (WALL0 - zFar), moved3 / 10)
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
        U.uDistortion.value = 0.06 * (1 - bloomMix)
        U.uNoise.value = 0.01 - 0.0088 * bloomMix
        // while a book is pulled close, lift it above the panel at the bottom
        const shiftTo = inStacks && focused !== -1 ? (small ? 0.09 : 0.1) : 0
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
          ;(u.echoes as T.Mesh[]).forEach((e) => ((e.material as T.MeshBasicMaterial).opacity = e.userData.opacity * near * u.light))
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

        labels.forEach((m) => {
          const near = clamp01((camera.position.z - m.position.z - 3) / 5)
          ;(m.material as T.MeshBasicMaterial).opacity = near * (focused !== -1 ? 0.2 : 0.9)
        })
        // only the year you are floating past stands lit
        years.forEach((m) => {
          const d = camera.position.z - m.position.z
          const mat = m.material as T.MeshBasicMaterial
          mat.opacity = 0.13 * clamp01((d - 9) / 6) * clamp01((34 - d) / 8) * (focused !== -1 ? 0.3 : 1)
          m.visible = mat.opacity > 0.004
        })

        const showBooks = phase === 'explore' || phase === 'diving' || phase === 'tunnel'
        U.uBooks.value = showBooks ? 1 : 0
        if (showBooks) renderBooks()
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
        sharp?.dispose()
        beamGeo.dispose()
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
