'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

/**
 * Wraps server-drawn SVG whose links are plain <a> elements, and routes
 * same-site clicks through Next so they don't reload the page.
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

  return (
    <div
      ref={ref}
      className={className}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const href = (e.target as Element).closest('a')?.getAttribute('href')
        if (!href?.startsWith('/')) return
        e.preventDefault()
        router.push(href)
      }}
    >
      {children}
    </div>
  )
}
