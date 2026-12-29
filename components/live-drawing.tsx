'use client'

import { useEffect, useRef } from 'react'

/** Phones and tablets: they get images instead, see app/theme.css. */
const TOUCH = '(pointer: coarse)'

/** Runs while the page is parsed, so the drawing doesn't wait for the page's scripts. */
const load = (src: string) =>
  `<script>(function(d){d.dataset.live="";if(!matchMedia("${TOUCH}").matches)fetch("${src}").then(function(r){return r.text()}).then(function(t){d.innerHTML=t})})(document.currentScript.parentNode)</script>`

/**
 * SVG that only computers get. It is a file of its own (app/pictures/live), so
 * phones never download it. `viewBox` holds its place until it arrives.
 */
export function LiveDrawing({ src, viewBox, className = '' }: { src: string; viewBox: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  // Reached by a link within the site, where inline scripts don't run
  useEffect(() => {
    const el = ref.current
    if (!el || el.dataset.live === '' || window.matchMedia(TOUCH).matches) return
    el.dataset.live = ''
    fetch(src)
      .then((r) => r.text())
      .then((html) => (el.innerHTML = html))
  }, [src])

  return <div ref={ref} className='live' suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `<svg viewBox="${viewBox}" class="${className}"></svg>${load(src)}` }} />
}
