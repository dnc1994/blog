import type { CSSProperties } from 'react'
import { versioned } from '@/lib/versioned'

/** A header drawing's images (app/pictures): per theme, and lighter ones for phones. */
export type HeaderPicture = Record<'night' | 'day' | 'night-small' | 'day-small', string>

/** `drawing` is the markup the images are made from. */
export function headerPicture(name: string, drawing: string): HeaderPicture {
  const src = (variant: string) => versioned(`/pictures/${name}-${variant}.webp`, drawing)
  return { night: src('night'), day: src('day'), 'night-small': src('night-small'), 'day-small': src('day-small') }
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
    '[(document.documentElement.classList.contains("theme-light")?"day":"night")+(matchMedia("(max-width: 719px)").matches?"-small":"")]}'
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
