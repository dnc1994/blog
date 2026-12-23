import type { SVGProps } from 'react'

type LogoProps = SVGProps<SVGSVGElement>

export function PostSummarizerBotLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      <rect x='13' y='15' width='26' height='4' rx='2' className='fill-rurikon-400' />
      <rect x='13' y='24' width='38' height='4' rx='2' className='fill-rurikon-300' />
      <rect x='13' y='33' width='34' height='4' rx='2' className='fill-rurikon-300' />
      <rect x='13' y='42' width='20' height='4' rx='2' className='fill-rurikon-300' />
      <circle cx='47' cy='46' r='8.5' className='fill-rurikon-700' />
      <path d='M44 46.5L46.2 48.8L50.3 44.7' className='stroke-white' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}

export function BwCalendarLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      <rect x='12' y='16' width='40' height='34' rx='6' className='fill-white stroke-rurikon-300' />
      <rect x='12' y='16' width='40' height='10' rx='6' className='fill-rurikon-200' />
      <path d='M21 13V20M43 13V20' className='stroke-rurikon-500' strokeWidth='2.6' strokeLinecap='round' />
      <rect x='18' y='31' width='10' height='7' rx='2' className='fill-rurikon-700' />
      <rect x='31' y='31' width='6' height='7' rx='2' className='fill-rurikon-300' />
      <rect x='40' y='31' width='6' height='7' rx='2' className='fill-rurikon-300' />
      <rect x='18' y='41' width='6' height='4' rx='1.2' className='fill-rurikon-300' />
      <rect x='27' y='41' width='6' height='4' rx='1.2' className='fill-rurikon-300' />
      <rect x='36' y='41' width='6' height='4' rx='1.2' className='fill-rurikon-300' />
    </svg>
  )
}

export function RedactleZhLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      <rect x='12' y='14' width='40' height='36' rx='7' className='fill-white stroke-rurikon-300' />
      <rect x='18' y='21' width='22' height='4' rx='2' className='fill-rurikon-300' />
      <rect x='18' y='29' width='13' height='4' rx='2' className='fill-rurikon-300' />
      <rect x='35' y='29' width='11' height='4' rx='2' className='fill-rurikon-300' />
      <rect x='18' y='37' width='9' height='4' rx='2' className='fill-rurikon-300' />
      <rect x='31' y='37' width='15' height='4' rx='2' className='fill-rurikon-300' />
      <rect x='42' y='21' width='10' height='10' rx='2' className='fill-rurikon-700' />
      <path
        d='M45.1 24.3C45.4 23.8 46 23.5 46.6 23.5C47.6 23.5 48.4 24.3 48.4 25.3C48.4 26.1 47.9 26.7 47.2 27L46.6 27.2V28.1'
        className='stroke-white'
        strokeWidth='1.7'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <circle cx='46.6' cy='29.8' r='0.9' className='fill-white' />
      <circle cx='49.5' cy='49.5' r='6.8' className='fill-rurikon-700' />
      <path d='M46.7 49.4L48.6 51.3L52.3 47.7' className='stroke-white' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}

export function MagiLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Three terminal panels */}
      <rect x='10' y='18' width='13' height='16' rx='3' className='fill-white stroke-rurikon-300' />
      <rect x='25.5' y='18' width='13' height='16' rx='3' className='fill-white stroke-rurikon-300' />
      <rect x='41' y='18' width='13' height='16' rx='3' className='fill-white stroke-rurikon-300' />
      {/* Screen lines in each panel */}
      <rect x='12.5' y='22' width='8' height='1.5' rx='0.75' className='fill-rurikon-300' />
      <rect x='12.5' y='25.5' width='6' height='1.5' rx='0.75' className='fill-rurikon-300' />
      <rect x='28' y='22' width='8' height='1.5' rx='0.75' className='fill-rurikon-300' />
      <rect x='28' y='25.5' width='6' height='1.5' rx='0.75' className='fill-rurikon-300' />
      <rect x='43.5' y='22' width='8' height='1.5' rx='0.75' className='fill-rurikon-300' />
      <rect x='43.5' y='25.5' width='6' height='1.5' rx='0.75' className='fill-rurikon-300' />
      {/* Vote indicators — all green (consensus) */}
      <circle cx='16.5' cy='30.5' r='2.2' className='fill-rurikon-700' />
      <circle cx='32' cy='30.5' r='2.2' className='fill-rurikon-700' />
      <circle cx='47.5' cy='30.5' r='2.2' className='fill-rurikon-700' />
      {/* Connection lines to central verdict */}
      <line x1='16.5' y1='34' x2='16.5' y2='40' className='stroke-rurikon-400' strokeWidth='1.5' strokeLinecap='round' />
      <line x1='32' y1='34' x2='32' y2='40' className='stroke-rurikon-400' strokeWidth='1.5' strokeLinecap='round' />
      <line x1='47.5' y1='34' x2='47.5' y2='40' className='stroke-rurikon-400' strokeWidth='1.5' strokeLinecap='round' />
      <line x1='16.5' y1='40' x2='47.5' y2='40' className='stroke-rurikon-400' strokeWidth='1.5' strokeLinecap='round' />
      <line x1='32' y1='40' x2='32' y2='46' className='stroke-rurikon-500' strokeWidth='1.8' strokeLinecap='round' />
      {/* Central verdict node */}
      <circle cx='32' cy='49' r='4.5' className='fill-rurikon-700' />
      <path d='M29.8 49.2L31.5 51L34.5 47.2' className='stroke-white' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}

export function TasteLossTaxonomyLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      <circle cx='32' cy='16' r='4.5' className='fill-rurikon-700' />
      <line x1='32' y1='20.5' x2='32' y2='27' className='stroke-rurikon-400' strokeWidth='1.8' strokeLinecap='round' />
      <line x1='32' y1='27' x2='19' y2='34' className='stroke-rurikon-400' strokeWidth='1.8' strokeLinecap='round' />
      <line x1='32' y1='27' x2='45' y2='34' className='stroke-rurikon-400' strokeWidth='1.8' strokeLinecap='round' />
      <circle cx='19' cy='38' r='4' className='fill-rurikon-300' />
      <circle cx='45' cy='38' r='4' className='fill-rurikon-300' />
      <line x1='19' y1='42' x2='13' y2='48' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' />
      <line x1='19' y1='42' x2='25' y2='48' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' />
      <line x1='45' y1='42' x2='39' y2='48' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' />
      <line x1='45' y1='42' x2='51' y2='48' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' />
      <circle cx='13' cy='51' r='3' className='fill-rurikon-200' />
      <circle cx='25' cy='51' r='3' className='fill-rurikon-200' />
      <circle cx='39' cy='51' r='3' className='fill-rurikon-200' />
      <circle cx='51' cy='51' r='3' className='fill-rurikon-200' />
    </svg>
  )
}

export function HermesSidebarLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      <rect x='10' y='14' width='30' height='36' rx='5' className='fill-white stroke-rurikon-300' />
      <rect x='15' y='20' width='16' height='3' rx='1.5' className='fill-rurikon-300' />
      <rect x='15' y='27' width='20' height='3' rx='1.5' className='fill-rurikon-300' />
      <rect x='15' y='34' width='13' height='3' rx='1.5' className='fill-rurikon-300' />
      <rect x='44' y='14' width='10' height='36' rx='4' className='fill-rurikon-700' />
      <path d='M47 22L51 26L47 30' className='stroke-white' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' />
      <line x1='47' y1='38' x2='51' y2='38' className='stroke-white' strokeWidth='1.8' strokeLinecap='round' />
      <line x1='47' y1='42' x2='51' y2='42' className='stroke-white' strokeWidth='1.8' strokeLinecap='round' />
    </svg>
  )
}

export function BurningChariotLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Shell trajectory */}
      <path d='M27 33C31 17 44 12 52 22' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' strokeDasharray='2.5 3' />
      <circle cx='52' cy='22' r='2.6' className='fill-rurikon-700' />
      {/* Barrel */}
      <line x1='22' y1='38' x2='29' y2='30' className='stroke-rurikon-500' strokeWidth='3' strokeLinecap='round' />
      {/* Turret + hull */}
      <path d='M16 40C16 35.6 19.1 33 22.5 33C25.9 33 29 35.6 29 40Z' className='fill-rurikon-700' />
      <rect x='11' y='39.5' width='26' height='6.5' rx='3.25' className='fill-white stroke-rurikon-300' />
      <circle cx='16' cy='42.75' r='1.5' className='fill-rurikon-300' />
      <circle cx='24' cy='42.75' r='1.5' className='fill-rurikon-300' />
      <circle cx='32' cy='42.75' r='1.5' className='fill-rurikon-300' />
      {/* Cratered terrain */}
      <path d='M8 52C14 49 19 49.5 24 51C30 52.8 34 48 40 48C43 48 44 51.5 47 51.5C50 51.5 51 49 56 50' className='stroke-rurikon-400' strokeWidth='1.8' strokeLinecap='round' />
    </svg>
  )
}

export function FirecrackersLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Fuse cord */}
      <path d='M22 14V50' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' />
      {/* String of crackers, alternating sides */}
      <rect x='24' y='17' width='12' height='5' rx='2' className='fill-rurikon-700' />
      <rect x='8' y='25' width='12' height='5' rx='2' className='fill-white stroke-rurikon-300' />
      <rect x='24' y='33' width='12' height='5' rx='2' className='fill-rurikon-700' />
      <rect x='8' y='41' width='12' height='5' rx='2' className='fill-white stroke-rurikon-300' />
      {/* Burst at the lit end */}
      <circle cx='46' cy='44' r='2.6' className='fill-rurikon-signal' />
      <path d='M46 36V39M46 49V52M38 44H41M51 44H54M40.5 38.5L42.6 40.6M49.4 47.4L51.5 49.5M51.5 38.5L49.4 40.6M42.6 47.4L40.5 49.5' className='stroke-rurikon-signal' strokeWidth='1.8' strokeLinecap='round' />
      {/* Scattered red paper on the ground */}
      <path d='M28 53L31 52M34 55L37 54.5M40 53.5L42 55' className='stroke-rurikon-400' strokeWidth='1.6' strokeLinecap='round' />
    </svg>
  )
}

export function GlassBrainLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Transparent head in profile */}
      <path
        d='M22 52V45C16.5 41.5 13 35.8 13 29.5C13 19.3 21.3 12 31.5 12C41.7 12 49.5 19.3 49.5 28.5L53 36.5H49.5V42C49.5 44.2 47.7 46 45.5 46H40V52'
        className='fill-white stroke-rurikon-300'
        strokeWidth='1.8'
        strokeLinejoin='round'
      />
      {/* Memory ledger visible inside */}
      <rect x='20' y='21' width='18' height='3' rx='1.5' className='fill-rurikon-300' />
      <rect x='20' y='27.5' width='13' height='3' rx='1.5' className='fill-rurikon-300' />
      <rect x='20' y='34' width='16' height='3' rx='1.5' className='fill-rurikon-300' />
      <circle cx='41' cy='28.5' r='3.2' className='fill-rurikon-700' />
    </svg>
  )
}

export function XumingLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Hourglass frame */}
      <line x1='13' y1='13' x2='37' y2='13' className='stroke-rurikon-500' strokeWidth='2.6' strokeLinecap='round' />
      <line x1='13' y1='51' x2='37' y2='51' className='stroke-rurikon-500' strokeWidth='2.6' strokeLinecap='round' />
      <path
        d='M16 15C16 23 21 28 25 32C21 36 16 41 16 49H34C34 41 29 36 25 32C29 28 34 23 34 15Z'
        className='fill-white stroke-rurikon-300'
        strokeWidth='1.8'
        strokeLinejoin='round'
      />
      {/* Sand */}
      <path d='M20 20H30C29 24 27 27 25 29C23 27 21 24 20 20Z' className='fill-rurikon-300' />
      <line x1='25' y1='31' x2='25' y2='42' className='stroke-rurikon-300' strokeWidth='1.2' strokeDasharray='1.5 2' />
      <path d='M19 48C19.5 44.5 22 42.5 25 42.5C28 42.5 30.5 44.5 31 48Z' className='fill-rurikon-300' />
      {/* +1s badge */}
      <rect x='36' y='24' width='22' height='16' rx='5' className='fill-rurikon-700' />
      <path d='M40 32H45M42.5 29.5V34.5' className='stroke-white' strokeWidth='1.8' strokeLinecap='round' />
      <path d='M48 29.2L49.6 28V36' className='stroke-white' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' />
      <path d='M55 31C54.6 30.3 53.9 30 53.1 30C52.2 30 51.6 30.5 51.6 31.1C51.6 32.6 55.2 32 55.2 34.1C55.2 34.8 54.5 35.4 53.3 35.4C52.4 35.4 51.6 35 51.3 34.3' className='stroke-white' strokeWidth='1.4' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}

export function StillwaterLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Moon bridge closing into a circle with its reflection */}
      <path d='M10 36H20C20 23 44 23 44 36H54' className='stroke-rurikon-500' strokeWidth='2.4' strokeLinecap='round' strokeLinejoin='round' />
      <path d='M20 36C20 49 44 49 44 36' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' strokeDasharray='2.5 2.5' />
      {/* Water line */}
      <path d='M8 36H56' className='stroke-rurikon-200' strokeWidth='1.2' strokeLinecap='round' />
      <path d='M12 44H18M46 44H52M15 50H22M42 50H49' className='stroke-rurikon-200' strokeWidth='1.4' strokeLinecap='round' />
      {/* Duck drifting through the arch */}
      <path d='M26 36C26 32.5 28.5 31 31.5 31.5C32.2 29.2 34 28 35.8 28.8C37.4 29.5 37.6 31.4 36.6 32.6L38.6 33.2L36.4 34C36 35.2 35.6 36 35.6 36Z' className='fill-rurikon-700' />
      <circle cx='35.4' cy='30.6' r='0.7' className='fill-white' />
      <path d='M37.2 33.1L39.6 33.4' className='stroke-rurikon-signal' strokeWidth='1.6' strokeLinecap='round' />
    </svg>
  )
}

export function PocketPlanetLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Rock under the island */}
      <path d='M15 37L26 51L32 45L37 53L49 37Z' className='fill-rurikon-300' />
      {/* Island slab */}
      <rect x='12' y='32' width='40' height='7' rx='3.5' className='fill-white stroke-rurikon-400' />
      {/* Tree */}
      <path d='M24 32V26' className='stroke-rurikon-500' strokeWidth='2' strokeLinecap='round' />
      <circle cx='24' cy='22' r='5.5' className='fill-rurikon-700' />
      {/* Capsule */}
      <rect x='37' y='25' width='8' height='7' rx='3' className='fill-rurikon-400' />
      {/* Stardust */}
      <path d='M44 11L45.4 14.6L49 16L45.4 17.4L44 21L42.6 17.4L39 16L42.6 14.6Z' className='fill-rurikon-700' />
      <circle cx='33' cy='14' r='1.3' className='fill-rurikon-400' />
      <circle cx='52' cy='24' r='1.1' className='fill-rurikon-400' />
    </svg>
  )
}

export function ChonkHopLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Lily pad */}
      <ellipse cx='32' cy='48' rx='21' ry='5.5' className='fill-white stroke-rurikon-400' />
      {/* Fly */}
      <circle cx='50' cy='15' r='2' className='fill-rurikon-500' />
      <path d='M47 12.5L44.5 11M47.5 16L45 17.5' className='stroke-rurikon-300' strokeWidth='1.4' strokeLinecap='round' />
      {/* Eyes */}
      <circle cx='24' cy='23' r='5.5' className='fill-rurikon-700' />
      <circle cx='40' cy='23' r='5.5' className='fill-rurikon-700' />
      {/* Very round body */}
      <ellipse cx='32' cy='36' rx='16' ry='12.5' className='fill-rurikon-700' />
      <circle cx='24' cy='22.5' r='2.2' className='fill-white' />
      <circle cx='40' cy='22.5' r='2.2' className='fill-white' />
      <path d='M25 37C28 40.5 36 40.5 39 37' className='stroke-white' strokeWidth='2' strokeLinecap='round' />
    </svg>
  )
}

export function PositiveControlLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Launch switch plate */}
      <rect x='11' y='14' width='42' height='36' rx='6' className='fill-white stroke-rurikon-300' />
      {/* Key positions */}
      <path d='M21 37A11 11 0 0 1 43 37' className='stroke-rurikon-300' strokeWidth='1.8' strokeLinecap='round' strokeDasharray='2.5 3.2' />
      <circle cx='21' cy='37' r='1.8' className='fill-rurikon-400' />
      <circle cx='43' cy='37' r='2.6' className='fill-rurikon-700' />
      {/* Key, turned */}
      <circle cx='32' cy='37' r='5.5' className='fill-rurikon-200 stroke-rurikon-400' />
      <path d='M32 37L39.5 29.5' className='stroke-rurikon-700' strokeWidth='3.2' strokeLinecap='round' />
      {/* Status lamps */}
      <rect x='17' y='19' width='8' height='3.5' rx='1.75' className='fill-rurikon-300' />
      <rect x='28' y='19' width='8' height='3.5' rx='1.75' className='fill-rurikon-300' />
      <rect x='39' y='19' width='8' height='3.5' rx='1.75' className='fill-rurikon-700' />
    </svg>
  )
}

export function KindlewickLogo(props: LogoProps) {
  return (
    <svg viewBox='0 0 64 64' fill='none' aria-hidden='true' {...props}>
      <rect x='1.5' y='1.5' width='61' height='61' rx='14' className='fill-rurikon-50 stroke-rurikon-200' />
      {/* Ring of light */}
      <circle cx='32' cy='21' r='13' className='stroke-rurikon-300' strokeWidth='1.6' strokeLinecap='round' strokeDasharray='2.5 3.3' />
      {/* Flame */}
      <path d='M32 11C36 16 37.5 18.5 37.5 21.5C37.5 24.8 35 27 32 27C29 27 26.5 24.8 26.5 21.5C26.5 18.5 28 16 32 11Z' className='fill-rurikon-signal' />
      <path d='M32 25V31' className='stroke-rurikon-500' strokeWidth='2' strokeLinecap='round' />
      {/* Wick, the candle */}
      <path d='M28 48V52M36 48V52' className='stroke-rurikon-500' strokeWidth='2.6' strokeLinecap='round' />
      <rect x='23' y='31' width='18' height='18' rx='4' className='fill-rurikon-700' />
      <circle cx='28.5' cy='39' r='1.6' className='fill-rurikon-50' />
      <circle cx='35.5' cy='39' r='1.6' className='fill-rurikon-50' />
      <path d='M30 43.5C31 44.6 33 44.6 34 43.5' className='stroke-rurikon-50' strokeWidth='1.6' strokeLinecap='round' />
      {/* Ground, with a sprout coming back */}
      <path d='M11 53H53' className='stroke-rurikon-400' strokeWidth='1.8' strokeLinecap='round' />
      <path d='M48 53V47M48 49C48 46.5 50 45 52.5 45M48 50.5C48 48.5 46.5 47.5 44.5 47.5' className='stroke-rurikon-400' strokeWidth='1.6' strokeLinecap='round' />
    </svg>
  )
}
