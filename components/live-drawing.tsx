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

const PHONE = '(pointer: coarse) and (max-width: 719px)'

/** Text bytes (phone-bytes.tsx), which only phones get. They wait for the picture that lights them, so they never show in one flat colour. */
export function BytesFile({ src }: { src: string }) {
  const ref = useRef<HTMLDivElement>(null)

  // `el` is this element, whose parent knows the pictures
  const show =
    `if(el.dataset.loaded!==""&&matchMedia("${PHONE}").matches){el.dataset.loaded="";` +
    'var css=getComputedStyle(el.parentNode),t=document.documentElement.classList.contains("theme-light")?["day","night"]:["night","day"],' +
    'pic=function(t){return new Promise(function(ok){var i=new Image;i.onload=i.onerror=ok;i.src=css.getPropertyValue("--"+t+"-veil").trim().replace(/^url\\(["\']?|["\']?\\)$/g,"")})};' +
    `Promise.all([fetch("${src}",{priority:"high"}).then(function(r){return r.text()}),pic(t[0])]).then(function(r){el.textContent=r[0];pic(t[1])})}`

  // Reached by a link within the site, where inline scripts don't run
  useEffect(() => {
    if (ref.current) new Function('el', show)(ref.current)
  }, [show])

  const [html] = useState({ __html: `<script>(function(el){${show}})(document.currentScript.parentNode)</script>` })
  return <div ref={ref} aria-hidden='true' className='phone-bytes' suppressHydrationWarning dangerouslySetInnerHTML={html} />
}

/** Covers' artwork (coverArtMarkup) for a page with so many covers that it would hold up the page's top. */
export function CoverArtFile({ src }: { src: string }) {
  return <SvgFile src={src} className='absolute' />
}
