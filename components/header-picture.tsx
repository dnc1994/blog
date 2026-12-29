import type { CSSProperties } from 'react'
import { versioned } from '@/lib/versioned'

/** A header drawing's images (app/pictures): per theme, and lighter ones for phones. */
export type HeaderPicture = Record<'night' | 'day' | 'night-small' | 'day-small' | 'night-avif' | 'day-avif', string>

/** The small images also come as AVIF, at about half the size. Browsers that pass this test can show it; app/theme.css asks the same. */
const AVIF = 'image-set(url("a") type("image/avif"))'

/** `drawing` is the markup the images are made from. */
export function headerPicture(name: string, drawing: string): HeaderPicture {
  const src = (file: string) => versioned(`/pictures/${name}-${file}`, drawing)
  return {
    night: src('night.webp'),
    day: src('day.webp'),
    'night-small': src('night-small.webp'),
    'day-small': src('day-small.webp'),
    'night-avif': src('night-small.avif'),
    'day-avif': src('day-small.avif'),
  }
}

/** Hands the images to `.flat` and `.flat-ground` in app/theme.css. */
export const pictureVars = (picture: Partial<HeaderPicture>) =>
  Object.fromEntries(Object.entries(picture).map(([variant, src]) => [`--${variant}`, `url(${src})`])) as CSSProperties

/**
 * Starts loading the image as soon as the page's HTML arrives. As a CSS
 * background alone it would wait for the stylesheet first.
 */
export function LoadEarly({ picture }: { picture: HeaderPicture }) {
  const script =
    `if(matchMedia("(pointer: coarse)").matches){var i=new Image;i.fetchPriority="high";i.src=${JSON.stringify(picture)}` +
    '[(document.documentElement.classList.contains("theme-light")?"day":"night")+(matchMedia("(max-width: 719px)").matches?CSS.supports("background-image",' +
    `${JSON.stringify(AVIF)})?"-avif":"-small":"")]}`
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
