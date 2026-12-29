import type { ReactNode } from 'react'

/*
 * Colours and icon for each curated list, keyed by its folder name. `bg` is the
 * tile, `box` the file box standing on it, `ink` everything printed on the box.
 */

export type ListStyle = { bg: string; box: string; ink: string; icon: ReactNode }

const LIST_STYLES: Record<string, ListStyle> = {
  'ai-research': {
    bg: '#8FB8DE',
    box: '#1A2A4F',
    ink: '#FFFCF0',
    icon: (
      <>
        <path d="M16 18L84 18" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 18L84 39" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 18L84 60" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 18L84 82" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 39L84 18" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 39L84 39" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 39L84 60" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 39L84 82" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 60L84 18" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 60L84 39" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 60L84 60" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 60L84 82" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 82L84 18" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 82L84 39" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 82L84 60" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 82L84 82" fill="none" stroke="#FFFCF0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="16" cy="18" r="7" fill="#FFFCF0" />
        <circle cx="84" cy="18" r="7" fill="#FFFCF0" />
        <circle cx="16" cy="39" r="7" fill="#FFFCF0" />
        <circle cx="84" cy="39" r="7" fill="#FFFCF0" />
        <circle cx="16" cy="60" r="7" fill="#FFFCF0" />
        <circle cx="84" cy="60" r="7" fill="#FFFCF0" />
        <circle cx="16" cy="82" r="7" fill="#FFFCF0" />
        <circle cx="84" cy="82" r="7" fill="#FFFCF0" />
      </>
    ),
  },
  'building-agents': {
    bg: '#5A1422',
    box: '#DA702C',
    ink: '#100F0F',
    icon: (
      <>
        <path d="M50 16A34 34 0 1 1 20 34" fill="none" stroke="#100F0F" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M32 28L8 26L20 48Z" fill="#100F0F" />
        <circle cx="50" cy="50" r="13" fill="#100F0F" />
        <circle cx="50" cy="50" r="5" fill="#DA702C" />
      </>
    ),
  },
  'design': {
    bg: '#DA702C',
    box: '#5A1422',
    ink: '#F0CFC6',
    icon: (
      <>
        <circle cx="32" cy="32" r="22" fill="#F0CFC6" />
        <rect x="52" y="52" width="38" height="38" fill="#F0CFC6" />
        <path d="M72 8L92 44H52Z" fill="none" stroke="#F0CFC6" strokeWidth="5" />
        <path d="M12 66H42M12 77H42M12 88H42" fill="none" stroke="#F0CFC6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  'digital-self': {
    bg: '#1A2A4F',
    box: '#8FB8DE',
    ink: '#12204A',
    icon: (
      <>
        <path d="M22 62V48A28 28 0 0 1 78 48V58M34 74V48A16 16 0 0 1 66 48V66M50 46V82M22 76V74M66 78V82M78 70V74M34 86V84" fill="none" stroke="#12204A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  'games-and-interactives': {
    bg: '#BFE8D9',
    box: '#D14D41',
    ink: '#100F0F',
    icon: (
      <>
        <path d="M50 30C64 30 84 24 96 40C82 44 74 58 60 62L50 92L40 62C26 58 18 44 4 40C16 24 36 30 50 30Z" fill="#100F0F" />
        <circle cx="43" cy="40" r="2.6" fill="#D14D41" />
        <circle cx="57" cy="40" r="2.6" fill="#D14D41" />
        <path d="M44 22Q41 26 44 30M56 22Q59 26 56 30" fill="none" stroke="#100F0F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  'sci-fi': {
    bg: '#3A2C63',
    box: '#D9CFEA',
    ink: '#261C4A',
    icon: (
      <>
        <circle cx="50" cy="50" r="24" fill="#261C4A" />
        <g transform="rotate(-18 50 50)"><path d="M27 50A46 11 0 1 0 73 50" fill="none" stroke="#261C4A" strokeWidth="5.5" />
        </g>
        <path d="M82 8L84.0 14.0L90 16L84.0 18.0L82 24L80.0 18.0L74 16L80.0 14.0Z" fill="#261C4A" />
        <path d="M18 8L19.5 12.5L24 14L19.5 15.5L18 20L16.5 15.5L12 14L16.5 12.5Z" fill="#261C4A" />
      </>
    ),
  },
  'taxonomy': {
    bg: '#D0A215',
    box: '#205E58',
    ink: '#F6E2A0',
    icon: (
      <>
        <path d="M50 24V44M20 62V44H80V62M50 44V62" fill="none" stroke="#F6E2A0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="50" cy="16" r="11" fill="#F6E2A0" />
        <rect x="10" y="62" width="21" height="21" fill="#F6E2A0" />
        <path d="M50 60L63 83H37Z" fill="#F6E2A0" />
        <circle cx="80" cy="73" r="11" fill="#F6E2A0" />
      </>
    ),
  },
  'working-with-ai': {
    bg: '#24837B',
    box: '#F6E2A0',
    ink: '#122F2C',
    icon: (
      <>
        <path d="M14 10L52 46L35 48L45 70L35 75L25 53L14 66Z" fill="#122F2C" />
        <path d="M88 92L50 56L67 54L57 32L67 27L77 49L88 36Z" fill="none" stroke="#122F2C" strokeWidth="4.5" strokeLinejoin="round" />
      </>
    ),
  },
}

// A list without an entry above still gets a box, just without an icon.
const PLAIN: ListStyle = { bg: '#A6AB80', box: '#1C1B1A', ink: '#F2F0E5', icon: null }

export const listStyle = (slug: string): ListStyle => LIST_STYLES[slug] ?? PLAIN
