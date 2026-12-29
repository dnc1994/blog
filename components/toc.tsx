'use client'

import { useEffect, useRef, useState } from 'react'
import cn from 'clsx'
import type { Heading } from '@/lib/article'

/** Whether the text is in view, rather than the header or the footer, and the last heading that scrolled past the top. */
function useReadingPosition(headings: Heading[]) {
  const column = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState('')
  const [reading, setReading] = useState(false)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let current = ''
      for (const h of headings) {
        const el = document.getElementById(h.id)
        if (el && el.getBoundingClientRect().top < 140) current = h.id
      }
      setActive(current)
      const text = column.current?.parentElement?.getBoundingClientRect()
      const middle = window.innerHeight / 2
      setReading(!!text && text.top < middle && text.bottom > middle)
    }
    const onScroll = () => { frame ||= requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [headings])
  return { column, active, reading }
}

/** Contents with byte offsets: a sticky column when there is room, a drawer otherwise. */
export function Toc({ headings }: { headings: Heading[] }) {
  const { column, active, reading } = useReadingPosition(headings)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (headings.length < 2) return <div className='toc-column' />
  const top = Math.min(...headings.map((h) => h.level))

  return (
    <div ref={column} className='toc-column'>
      <button
        type='button'
        className='toc-button'
        data-away={reading || open ? undefined : ''}
        aria-expanded={open}
        aria-label={open ? 'Close table of contents' : 'Open table of contents'}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' aria-hidden='true'>
          <path d={open ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h10'} />
        </svg>
      </button>
      <nav aria-label='Contents' className={cn('toc', open && 'toc-open')}>
        <ul>
          {headings.map((h) => (
            <li key={h.id} data-level={h.level - top}>
              <a href={`#${h.id}`} aria-current={active === h.id ? 'location' : undefined} onClick={() => setOpen(false)}>
                {h.text}
                <span aria-hidden='true'>{h.offset}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
