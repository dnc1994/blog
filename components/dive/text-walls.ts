// Canvas textures that turn real sentences from the posts into geometry:
// walls of text for the shaft and the plunge tunnel, and the ring of words
// that orbits each node. Everything is drawn once; motion is a texture offset.

type Three = typeof import('three')

export type WallLine = { text: string; color: string }

// next/font hashes family names, so read the real ones from the CSS variables.
function fontStack(variable: string, fallback: string) {
  const v = getComputedStyle(document.body).getPropertyValue(variable).trim()
  return v ? `${v}, ${fallback}` : fallback
}

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

/** Rows of sentences, tiling horizontally and vertically. */
export function wallTexture(
  THREE: Three,
  lines: WallLine[],
  opts: { width?: number; height?: number; rows?: number; seed?: number } = {}
) {
  const { width = 2048, height = 1024, rows = 20, seed = 7 } = opts
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const rowH = height / rows
  ctx.font = `500 ${Math.round(rowH * 0.6)}px ${fontStack('--mono', 'ui-monospace, monospace')}`
  ctx.textBaseline = 'middle'
  const rand = rng(seed)
  const gap = rowH * 1.6
  if (lines.length) {
    for (let r = 0; r < rows; r++) {
      let x = -rand() * width * 0.25
      let i = Math.floor(rand() * lines.length)
      while (x < width) {
        const line = lines[i % lines.length]
        ctx.globalAlpha = 0.3 + 0.7 * rand() * rand()
        ctx.fillStyle = line.color
        ctx.fillText(line.text, x, (r + 0.5) * rowH)
        x += ctx.measureText(line.text).width + gap
        i++
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

/** One sentence repeated around a band, for the ring orbiting a node. */
export function ringTexture(THREE: Three, text: string, color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 48
  const ctx = canvas.getContext('2d')!
  ctx.font = `500 27px ${fontStack('--mono', 'ui-monospace, monospace')}`
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  const unit = text + '  ·  '
  const w = ctx.measureText(unit).width || 1
  // squeeze a whole number of repeats around the band so the seam is clean
  const repeats = Math.max(1, Math.round(1024 / w))
  ctx.save()
  ctx.scale(1024 / (w * repeats), 1)
  for (let i = 0; i < repeats; i++) ctx.fillText(unit, i * w, 25)
  ctx.restore()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
