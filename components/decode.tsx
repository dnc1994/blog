'use client'

import cn from 'clsx'
import { useCallback, useEffect, useRef, useState } from 'react'

const GLYPHS = '01#$%&*+<>/\\|=?@ABCDEF░▒▓'

function scramble(chars: string[], progress: number): string {
  const revealed = Math.floor(progress * chars.length)
  let out = ''
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    out +=
      i < revealed || ch === ' '
        ? ch
        : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
  }
  return out
}

const matches = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches
const prefersReducedMotion = () => matches('(prefers-reduced-motion: reduce)')

type Options = {
  /** ms before it plays on mount */
  delay?: number
  /** total ms for a full decode */
  duration?: number
  /** play on phones too; for text that appears after the page has loaded */
  touch?: boolean
}

/**
 * Returns the string to display while it "decodes" from noise, once, on mount.
 * Server render and first client render show the real
 * text, so markup is identical and crawlers see real content.
 */
export function useDecode(text: string, { delay = 0, duration = 700, touch = false }: Options = {}) {
  const chars = useRef(Array.from(text))
  const [display, setDisplay] = useState(text)
  const [progress, setProgress] = useState(1)
  const [pending, setPending] = useState(true)
  const frame = useRef<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    chars.current = Array.from(text)
    setDisplay(text)
  }, [text])

  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (timer.current !== null) clearTimeout(timer.current)
    frame.current = null
    timer.current = null
  }

  const play = useCallback(() => {
    stop()
    const start = performance.now()
    let last = 0
    setPending(false)
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      // Re-roll the noise ~30 times a second, not every frame
      if (now - last > 33 || p === 1) {
        last = now
        setProgress(p)
        setDisplay(p === 1 ? text : scramble(chars.current, p))
      }
      if (p < 1) frame.current = requestAnimationFrame(tick)
      else frame.current = null
    }
    setDisplay(scramble(chars.current, 0))
    setProgress(0)
    frame.current = requestAnimationFrame(tick)
  }, [text, duration])

  useEffect(() => {
    // Phones show the text at once (globals.css): scripts arrive too late there to hide it first
    if (prefersReducedMotion() || (!touch && matches('(hover: none)'))) {
      setPending(false)
      return
    }
    // Show noise immediately, start resolving after the stagger delay
    setDisplay(scramble(chars.current, 0))
    setProgress(0)
    setPending(false)
    timer.current = setTimeout(play, delay)
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { display, progress, pending }
}

/**
 * Text that decodes from noise once, on mount. Never again: a title that
 * scrambles under the pointer can't be read or copied. The noise is laid over
 * the real text, which keeps its place, so lines never move.
 */
export function DecodeText({
  text,
  delay = 0,
  duration,
  touch,
  className = 'inline-block',
}: {
  text: string
  /** ms before it plays on mount */
  delay?: number
  duration?: number
  touch?: boolean
  /** Replaces the default `inline-block` */
  className?: string
}) {
  const { display, progress, pending } = useDecode(text, { delay, duration, touch })
  const busy = progress < 1
  return (
    <span className={cn('relative', className)}>
      <span className={cn(pending && 'decode-pending', busy && 'text-transparent')}>{text}</span>
      {busy && (
        <span aria-hidden='true' className='pointer-events-none absolute inset-0 select-none overflow-hidden'>
          {display}
        </span>
      )}
    </span>
  )
}
