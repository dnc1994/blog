'use client'

import cn from 'clsx'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { DiveMap } from '@/lib/dive-map'
import type { AudioRef, DiveApi, Hover, Phase } from './dive-scene'
import { createDiveAudio } from './dive-audio'
import { coverFor } from '@/components/book-cover'

// three.js only loads when someone actually dives
const DiveScene = dynamic(() => import('./dive-scene'), { ssr: false })

const BUTTON =
  'pointer-events-auto inline-flex h-11 items-center px-4 bg-[#030505]/80 text-[#E8F4F1] shadow-[inset_0_0_0_1px_#2E4A46] hover:text-[#5ED3C6] hover:shadow-[inset_0_0_0_1px_#3AA99F] transition-colors'

function BootLines({ count }: { count: number }) {
  const lines = [
    'LINGHAO.IO // NET TERMINAL',
    '> handshake ................. ok',
    '> authenticating guest ...... ok',
    `> mapping ${count} memory nodes ... ok`,
    '> releasing tether',
  ]
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setShown((n) => Math.min(lines.length, n + 1)), 290)
    return () => clearInterval(id)
  }, [lines.length])
  return (
    <div className='text-[13px] sm:text-sm leading-7 text-[#5ED3C6]'>
      {lines.slice(0, shown).map((l, i) => (
        <div key={i} className={i === 0 ? 'text-[#E8F4F1] tracking-[0.2em] mb-2' : ''}>
          {l}
        </div>
      ))}
      <span className='cursor-blink'>█</span>
    </div>
  )
}

export default function DiveExperience({ map }: { map: DiveMap }) {
  const router = useRouter()
  const [hover, setHover] = useState<Hover>(null)
  const [depth, setDepth] = useState(0)
  const [phase, setPhase] = useState<Phase>('loading')
  const [failed, setFailed] = useState(false)
  const [sound, setSound] = useState(false)
  const [focus, setFocus] = useState(-1)
  const [year, setYear] = useState(0)
  const [travelled, setTravelled] = useState(false)
  const api = useRef<DiveApi | null>(null)
  const audio = useRef<AudioRef>({ current: null })
  const last = useRef('')
  const lastNode = useRef(-1)

  const onHover = useCallback((h: Hover) => {
    const key = h ? `${h.index}:${Math.round(h.x / 2)}:${Math.round(h.y / 2)}` : ''
    if (key !== last.current) {
      last.current = key
      if (h) lastNode.current = h.index
      setHover(h)
    }
  }, [])

  const open = useCallback((slug: string) => router.push(`/posts/${slug}`), [router])

  const ensureAudio = () => {
    if (!audio.current.current) audio.current.current = createDiveAudio()
    return audio.current.current
  }

  const jackIn = useCallback(
    (withSound: boolean) => {
      if (!api.current) return
      if (withSound) {
        ensureAudio()?.setEnabled(true)
        setSound(true)
      }
      api.current.jackIn(audio.current)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const toggleSound = () => {
    const next = !sound
    const a = next ? ensureAudio() : audio.current.current
    a?.setEnabled(next)
    if (next && phase === 'explore') a?.room()
    setSound(next)
  }

  // Enter jacks in from the gate
  useEffect(() => {
    if (phase !== 'ready') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') jackIn(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, jackIn])

  // In the stacks: arrows pull the next book close, Enter plunges, Esc puts it back
  useEffect(() => {
    if (phase !== 'explore') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') api.current?.hop(1)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') api.current?.hop(-1)
      else if (e.key === 'Enter') api.current?.plunge()
      else if (e.key === 'Escape') api.current?.back()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  useEffect(() => () => audio.current.current?.dispose(), [])

  useEffect(() => {
    if (focus !== -1) setTravelled(true)
  }, [focus])

  const gate = phase === 'loading' || phase === 'ready'
  const exploring = phase === 'explore' || phase === 'diving'
  const here = phase === 'explore' && focus !== -1 ? map.nodes[focus] : null
  const plunging = phase === 'tunnel' ? map.nodes[focus !== -1 ? focus : lastNode.current] : null
  const node = hover ? map.nodes[hover.index] : null
  const groupLabel = (id: string) => map.groups.find((g) => g.id === id)?.label
  // the hint has done its job once you move
  const travel = () => year > 0 && setTravelled(true)

  return (
    <div className='fixed inset-0 z-50 overflow-hidden bg-[#030505] text-[#B5CFC9] font-mono' onWheel={travel} onPointerDown={travel}>
      {!failed && (
        <DiveScene
          map={map}
          onHover={onHover}
          onOpen={open}
          onDepth={setDepth}
          onPhase={setPhase}
          onFocus={setFocus}
          onYear={setYear}
          onReady={(a) => (api.current = a)}
          onFail={() => setFailed(true)}
        />
      )}

      {/* Cover artwork for the scene to paint onto its books (read by dive-scene) */}
      <div aria-hidden='true' className='absolute h-0 w-0 overflow-hidden'>
        {map.nodes.map((n) => (
          <svg key={n.slug} data-cover={n.slug} viewBox='0 0 100 100'>
            {coverFor(n.slug, n.title).art}
          </svg>
        ))}
      </div>

      {/* Gate */}
      {!failed && (
        <div
          className={cn(
            'absolute inset-0 z-20 flex items-center justify-center px-6 transition-opacity duration-700',
            gate ? 'opacity-100' : 'opacity-0 pointer-events-none'
          )}
          style={{ background: 'radial-gradient(ellipse at center, rgba(3,5,5,0.55) 0%, rgba(3,5,5,0.92) 70%)' }}
        >
          <div className='max-w-xl text-center'>
            <p className='text-xs text-[#5ED3C6]'>net dive · linghao.io</p>
            <h1 className='glitch glitch-jitter mt-5 font-sans font-extrabold text-[clamp(3rem,11vw,6.5rem)] leading-[0.9] tracking-[-0.045em] text-[#E8F4F1]'>
              Into the net
            </h1>
            <p className='mt-6 font-sans text-base sm:text-lg leading-relaxed text-[#B5CFC9]'>
              Fall into the stacks: {map.nodes.length} volumes, every year of them at once.
              Everything down there is written in their own words.
            </p>
            <div className='mt-10 flex flex-col sm:flex-row items-center justify-center gap-3'>
              <button
                type='button'
                disabled={phase !== 'ready'}
                onClick={() => jackIn(true)}
                className='min-w-48 px-6 py-3.5 bg-[#3AA99F] text-[#030505] font-sans font-extrabold text-base hover:bg-[#5ED3C6] disabled:opacity-50 disabled:cursor-wait transition-colors'
              >
                {phase === 'ready' ? 'Jack in ↵' : 'Calibrating…'}
              </button>
              <button
                type='button'
                disabled={phase !== 'ready'}
                onClick={() => jackIn(false)}
                className='px-4 py-3.5 font-sans font-bold text-sm text-[#8FB3AC] hover:text-[#5ED3C6] disabled:opacity-50 transition-colors'
              >
                jack in silently
              </button>
            </div>
            <p className='mt-6 text-[11px] text-[#6E8F89]'>sound on · headphones recommended</p>
          </div>
          <Link
            href='/'
            className={cn(BUTTON, 'absolute top-4 right-4 sm:top-7 sm:right-7 font-sans text-sm font-bold')}
          >
            Surface ↑
          </Link>
        </div>
      )}

      {/* Boot sequence */}
      {phase === 'boot' && (
        <div className='absolute inset-0 z-10 flex items-center justify-center px-6 pointer-events-none'>
          <BootLines count={map.nodes.length} />
        </div>
      )}

      {/* Descent readout */}
      <div
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-[12%] z-10 text-center transition-opacity duration-500',
          phase === 'descent' ? 'opacity-100' : 'opacity-0'
        )}
      >
        <div className='text-xs text-[#5ED3C6]'>descending</div>
        <div className='mt-1 font-sans text-5xl sm:text-7xl font-extrabold tabular-nums tracking-[-0.045em] text-[#E8F4F1] glitch'>
          {String(depth).padStart(4, '0')}
        </div>
      </div>

      {/* Plunge readout */}
      {plunging && (
        <div aria-hidden='true' className='pointer-events-none absolute inset-x-0 bottom-[12%] z-10 px-6 text-center'>
          <div className='text-xs text-[#5ED3C6]'>decoding memory</div>
          <div className='mt-2 text-xs tracking-[0.12em] text-[#8FB3AC]'>{plunging.date}</div>
        </div>
      )}

      {/* Hover label */}
      {exploring && node && hover && (
        <div
          className='pointer-events-none absolute z-10 -translate-x-1/2 w-max max-w-[min(20rem,80vw)] bg-[#E8F4F1] px-3 py-2 font-sans text-[#080B0B]'
          style={{ left: hover.x, top: hover.y + 14 }}
        >
          <div className='text-base font-extrabold leading-tight tracking-[-0.02em]'>{node.title}</div>
          <div className='mt-1 font-mono text-[11px]'>{node.date}</div>
        </div>
      )}

      {/* The post you have travelled to; its cover above already says the title */}
      {here && (
        <div className='absolute inset-x-0 bottom-0 z-20 flex justify-center bg-gradient-to-t from-[#030505] from-55% to-transparent px-5 pt-16 pb-6 sm:pb-9 pointer-events-none'>
          <div key={here.slug} className='pointer-events-auto w-full max-w-md text-center'>
            <h2 className='sr-only'>{here.title}</h2>
            <p className='font-mono text-[11px] text-[#8FA39C]'>
              {here.date} · {groupLabel(here.group)}
            </p>
            {here.lines[0] && <p className='mt-1.5 line-clamp-3 font-sans text-sm leading-normal text-[#D3DAD6]'>{here.lines[0]}</p>}
            <div className='mt-4 flex items-center justify-center gap-2 font-sans text-sm font-bold'>
              <button type='button' onClick={() => api.current?.hop(-1)} className={BUTTON} aria-label='Next newer book'>
                ←
              </button>
              <button type='button' onClick={() => api.current?.plunge()} className='h-11 px-6 bg-[#3AA99F] text-[#030505] font-extrabold hover:bg-[#5ED3C6] transition-colors'>
                Plunge in
              </button>
              <button type='button' onClick={() => api.current?.hop(1)} className={BUTTON} aria-label='Next older book'>
                →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HUD */}
      <div
        className={cn(
          'pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-7 font-sans transition-opacity duration-700',
          gate || phase === 'boot' ? 'opacity-0' : 'opacity-100'
        )}
      >
        <div className='flex items-start justify-between gap-4'>
          <div className='text-[clamp(2.75rem,9vw,5rem)] font-extrabold leading-[0.8] tracking-[-0.045em] tabular-nums text-[#FFFDF5]'>
            {phase === 'explore' && year ? year : ''}
          </div>
          <div className='flex gap-2 text-sm font-bold'>
            <button type='button' onClick={toggleSound} aria-pressed={sound} className={BUTTON}>
              Sound {sound ? 'on' : 'off'}
            </button>
            <Link href='/' className={BUTTON}>
              Surface ↑
            </Link>
          </div>
        </div>

        <p
          className={cn(
            'text-center text-base font-bold text-[#FFFDF5] transition-opacity duration-700',
            phase === 'explore' && year && !travelled && !here ? 'opacity-100' : 'opacity-0'
          )}
        >
          <span className='bg-[#030505]/80 px-3 py-1.5 [@media(hover:none)]:hidden'>Scroll to travel back, click a book</span>
          <span className='hidden bg-[#030505]/80 px-3 py-1.5 [@media(hover:none)]:inline'>Swipe up to travel back, tap a book</span>
        </p>
      </div>

      {/* No WebGL: still useful */}
      {failed && (
        <div className='absolute inset-0 overflow-y-auto px-5 pt-28 pb-16 sm:px-10'>
          <p className='mb-6 text-xs tracking-[0.16em] text-[#DA702C]'>NO WEBGL ON THIS DEVICE · SHOWING THE MAP AS TEXT</p>
          <div className='grid gap-8 sm:grid-cols-2 lg:grid-cols-3'>
            {map.groups.map((g) => (
              <section key={g.id}>
                <h2 className='mb-2 text-xs tracking-[0.14em]' style={{ color: g.color }}>
                  {g.label.toUpperCase()}
                </h2>
                <ul className='space-y-1 font-sans text-sm'>
                  {map.nodes.filter((n) => n.group === g.id).map((n) => (
                    <li key={n.slug}>
                      <Link href={`/posts/${n.slug}`} className='hover:text-[#5ED3C6]'>
                        {n.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* Screen readers get the map as a list */}
      {!failed && (
        <nav aria-label='All posts on the map' className='sr-only'>
          <ul>
            {map.nodes.map((n) => (
              <li key={n.slug}>
                <Link href={`/posts/${n.slug}`}>{n.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  )
}
