import type { CSSProperties } from 'react'
import { versioned } from '@/lib/versioned'

/** A header drawing's images (app/pictures): per theme, and lighter ones for phones. `-books` has only the books, sharp, to lay over the AVIF; `-rest` those off screen at first. */
export type HeaderPicture = Record<'night' | 'day', string> &
  Partial<Record<'night-small' | 'day-small' | 'night-avif' | 'day-avif' | 'night-books' | 'day-books' | 'night-rest' | 'day-rest', string>>

/** The small images also come as AVIF, at about half the size. Browsers that pass this test can show it; app/theme.css asks the same. */
const AVIF = 'image-set(url("a") type("image/avif"))'

/** `drawing` is the markup the images are made from. */
export function headerPicture(name: string, drawing: string, { phones = true, books = false, rest = false } = {}): HeaderPicture {
  const src = (file: string) => versioned(`/pictures/${name}-${file}`, drawing)
  return {
    night: src('night.webp'),
    day: src('day.webp'),
    ...(phones && {
      'night-small': src('night-small.webp'),
      'day-small': src('day-small.webp'),
      'night-avif': src('night-small.avif'),
      'day-avif': src('day-small.avif'),
    }),
    ...(books && { 'night-books': src('night-books.avif'), 'day-books': src('day-books.avif') }),
    ...(rest && { 'night-rest': src('night-rest.avif'), 'day-rest': src('day-rest.avif') }),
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
    `if(matchMedia("(pointer: coarse)").matches)(function(p,t,a){function load(s){if(!s)return;var i=new Image;i.fetchPriority="high";i.src=s}` +
    'var s=matchMedia("(max-width: 719px)").matches;load(p[t+(s?a?"-avif":"-small":"")]);' +
    'if(s&&a&&p[t+"-books"])load(p[t+"-books"])' +
    `})(${JSON.stringify(picture)},document.documentElement.classList.contains("theme-light")?"day":"night",` +
    `CSS.supports("background-image",${JSON.stringify(AVIF)}))`
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
