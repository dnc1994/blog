'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

/** Up to this many links load ahead of a tap; more would crowd out the page itself. */
const LOAD_AHEAD = 8

const siteHref = (target: EventTarget) => {
  const href = (target as Element).closest('a')?.getAttribute('href')
  return href?.startsWith('/') ? href : undefined
}

/**
 * Wraps server-drawn SVG whose links are plain <a> elements, and routes
 * same-site clicks through Next so they don't reload the page. Like Next's own
 * links they load ahead: a few at once, otherwise when touched or pointed at.
 */
export function SoftLinks({
  children,
  className,
  centerOnPhones = false,
}: {
  children: React.ReactNode
  className?: string
  /** Start a sideways-scrolling picture in the middle instead of at its left edge. */
  centerOnPhones?: boolean
}) {
  const router = useRouter()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (centerOnPhones && el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [centerOnPhones])

  useEffect(() => {
    const hrefs = new Set([...(ref.current?.querySelectorAll('a') ?? [])].flatMap((a) => siteHref(a) ?? []))
    if (hrefs.size <= LOAD_AHEAD) hrefs.forEach((href) => router.prefetch(href))
  }, [router])

  const loadAhead = (e: React.PointerEvent) => {
    const href = siteHref(e.target)
    if (href) router.prefetch(href)
  }

  return (
    <div
      ref={ref}
      className={className}
      onPointerOver={loadAhead}
      onPointerDown={loadAhead}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const href = siteHref(e.target)
        if (!href) return
        e.preventDefault()
        router.push(href)
      }}
    >
      {children}
    </div>
  )
}
