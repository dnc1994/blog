import type { ViewBox } from '@/lib/picture'
import { pictureVars, type HeaderPicture } from './header-picture'
import { PhoneBytes } from './phone-bytes'

/** A link's outline, in the drawing's units. */
export type Spot = { href: string; title: string; outline: [number, number][] }

const pct = (n: number) => `${(n * 100).toFixed(2)}%`

/** A header drawing as an image (app/pictures) with its links laid over it. For touch devices. */
export function FlatPicture({ picture, box, spots, label, bytes = false }: { picture: Partial<HeaderPicture>; box: ViewBox; spots: Spot[]; label: string; bytes?: boolean }) {
  return (
    <div
      role='group'
      aria-label={label}
      className='flat'
      style={{ ...pictureVars(picture), aspectRatio: `${box.width} / ${box.height}` }}
    >
      {bytes && <PhoneBytes />}
      {spots.map(({ href, title, outline }) => {
        const xs = outline.map((p) => p[0])
        const ys = outline.map((p) => p[1])
        const [x, y] = [Math.min(...xs), Math.min(...ys)]
        const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y]
        return (
          <a
            key={href}
            href={href}
            aria-label={title}
            {...(href.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            style={{
              left: pct((x - box.x) / box.width),
              top: pct((y - box.y) / box.height),
              width: pct(w / box.width),
              height: pct(h / box.height),
              clipPath: `polygon(${outline.map((p) => `${pct((p[0] - x) / w)} ${pct((p[1] - y) / h)}`).join(',')})`,
            }}
          />
        )
      })}
    </div>
  )
}
