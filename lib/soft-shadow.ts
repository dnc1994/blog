import sharp from 'sharp'

type Area = { x: number; y: number; width: number; height: number }
type Layer = { shapes: string; blur: number; opacity: number }

/** Blurred shapes don't need detail, so one pixel covers this many units. */
const SCALE = 4

/**
 * Blurs shadow shapes at build time and returns them as a small <image>, black
 * with alpha. SVG blur filters look the same but are kept at full screen
 * resolution while the page is open: in Safari's engine they took the home page
 * past 1 GB, enough for a phone to kill the tab. Don't bring them back.
 */
export async function softShadow({ x, y, width, height }: Area, layers: Layer[]): Promise<string> {
  const groups = layers
    .map(
      (l, i) =>
        `<filter id="b${i}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${width}" height="${height}"><feGaussianBlur stdDeviation="${l.blur}"/></filter>` +
        `<g opacity="${l.opacity}" filter="url(#b${i})">${l.shapes}</g>`
    )
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width / SCALE}" height="${height / SCALE}" viewBox="${x} ${y} ${width} ${height}">${groups}</svg>`
  const image = await sharp(Buffer.from(svg)).webp({ quality: 60, alphaQuality: 80 }).toBuffer()
  return `<image x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none" href="data:image/webp;base64,${image.toString('base64')}"/>`
}
