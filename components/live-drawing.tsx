'use client'

import { useEffect, useRef, useState } from 'react'

/** Phones and tablets: they get images instead, see app/theme.css. */
const TOUCH = '(pointer: coarse)'

type Props = { src: string; className: string; computersOnly?: boolean; placeholder?: string }

/** SVG kept in a file of its own (app/pictures/live) rather than in the page. */
function SvgFile({ src, className, computersOnly = false, placeholder = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  // Reached by a link within the site, where inline scripts don't run
  useEffect(() => {
    const el = ref.current
    if (!el || el.dataset.loaded === '' || (computersOnly && window.matchMedia(TOUCH).matches)) return
    el.dataset.loaded = ''
    fetch(src)
      .then((r) => r.text())
      .then((html) => (el.innerHTML = html))
  }, [src, computersOnly])

  // Runs while the page is parsed, so the file doesn't wait for the page's scripts
  const load =
    `<script>(function(d){d.dataset.loaded="";if(${computersOnly ? `!matchMedia("${TOUCH}").matches` : 'true'})` +
    `fetch("${src}",{priority:"${computersOnly ? 'high' : 'low'}"}).then(function(r){return r.text()}).then(function(t){d.innerHTML=t})})(document.currentScript.parentNode)</script>`

  // The same object on every render: React compares it by identity, and given a new
  // one (a tag filter, a change of view) it would put this back over the drawing
  const [html] = useState({ __html: placeholder + load })

  return <div ref={ref} className={className} suppressHydrationWarning dangerouslySetInnerHTML={html} />
}

/** A drawing that only computers get, so phones never download it. `viewBox` holds its place until it arrives. */
export function LiveDrawing({ src, viewBox, className = '' }: { src: string; viewBox: string; className?: string }) {
  return <SvgFile computersOnly src={src} className='live' placeholder={`<svg viewBox="${viewBox}" class="${className}"></svg>`} />
}

/** Covers' artwork (coverArtMarkup) for a page with so many covers that it would hold up the page's top. */
export function CoverArtFile({ src }: { src: string }) {
  return <SvgFile src={src} className='absolute' />
}
