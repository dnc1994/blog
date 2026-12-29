import type { ReactNode } from 'react'

/*
 * One illustration per experiment, keyed by the id in data.tsx.
 *
 * House style matches the book covers: flat shapes on a 100 x 100 canvas, a
 * few fixed colours, one idea per picture. `blurb` is the short line shown on
 * the tile; the full description stays in data.tsx. An experiment without an
 * entry here falls back to its logo on a neutral tile.
 */

export type Tile = { bg: string; ink: string; blurb: string; art: ReactNode }

export const TILES: Record<string, Tile> = {
  'pocket-planet': {
    bg: '#3A2C63',
    ink: '#FFFCF0',
    blurb: "A zen idle game on a small floating island.",
    art: (
      <>
        <path d="M17 16L18.0 19.0L21 20L18.0 21.0L17 24L16.0 21.0L13 20L16.0 19.0Z" fill="#F6E2A0" />
        <path d="M84 22.5L85.4 26.6L89.5 28L85.4 29.4L84 33.5L82.6 29.4L78.5 28L82.6 26.6Z" fill="#F6E2A0" />
        <path d="M76 78.8L76.8 81.2L79.2 82L76.8 82.8L76 85.2L75.2 82.8L72.8 82L75.2 81.2Z" fill="#F6E2A0" />
        <path d="M17 50H83C80 66 68 74 60 78L51 91L43 78C32 74 20 66 17 50Z" fill="#DA702C" />
        <ellipse cx="50" cy="50" rx="33" ry="7.5" fill="#FFFCF0" />
        <path d="M38 50V32" stroke="#DA702C" strokeWidth="3" />
        <circle cx="38" cy="26" r="11" fill="#F6E2A0" />
        <path d="M56 50V39L64 32L72 39V50Z" fill="#DA702C" />
        <rect x="62" y="42" width="4.5" height="8" fill="#3A2C63" />
      </>
    ),
  },
  'chonk-hop': {
    bg: '#BFE8D9',
    ink: '#122F2C',
    blurb: "A one-finger frog hopper: hold to charge, let go to leap, eat flies, get fat.",
    art: (
      <>
        <path d="M8 80C20 24 62 14 82 52" fill="none" stroke="#122F2C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 5" />
        <path d="M22 78C20 56 34 44 52 44C72 44 82 58 80 78Z" fill="#2C4A3A" />
        <circle cx="38" cy="42" r="10" fill="#2C4A3A" />
        <circle cx="64" cy="42" r="10" fill="#2C4A3A" />
        <circle cx="38" cy="41" r="5.8" fill="#FFFCF0" />
        <circle cx="64" cy="41" r="5.8" fill="#FFFCF0" />
        <circle cx="39.5" cy="41" r="2.8" fill="#122F2C" />
        <circle cx="65.5" cy="41" r="2.8" fill="#122F2C" />
        <path d="M36 61Q51 70 66 61" fill="none" stroke="#BFE8D9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 78H92V84H10Z" fill="#205EA6" />
        <path d="M14 78Q22 68 32 78ZM70 78Q80 68 88 78Z" fill="#2C4A3A" />
        <circle cx="84" cy="20" r="2.6" fill="#122F2C" />
        <path d="M84 18Q79 12 78 17M84 18Q89 12 90 17" fill="none" stroke="#122F2C" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  'positive-control': {
    bg: '#D14D41',
    ink: '#100F0F',
    blurb: "Walk one US nuclear launch order down the whole chain of command.",
    art: (
      <>
        <path d="M27 22V10H73V22" fill="none" stroke="#100F0F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 5" />
        <circle cx="27" cy="50" r="19" fill="#100F0F" />
        <circle cx="27" cy="50" r="13" fill="#F2F0E5" />
        <g transform="rotate(38 27 50)"><rect x="24.5" y="33" width="5" height="34" rx="1.5" fill="#100F0F" />
        <circle cx="27" cy="28" r="8.5" fill="none" stroke="#100F0F" strokeWidth="5" />
        </g>
        <circle cx="73" cy="50" r="19" fill="#100F0F" />
        <circle cx="73" cy="50" r="13" fill="#F2F0E5" />
        <g transform="rotate(38 73 50)"><rect x="70.5" y="33" width="5" height="34" rx="1.5" fill="#100F0F" />
        <circle cx="73" cy="28" r="8.5" fill="none" stroke="#100F0F" strokeWidth="5" />
        </g>
        <rect x="8" y="80" width="84" height="5" fill="#100F0F" />
        <circle cx="20" cy="90.5" r="2.2" fill="#FFFCF0" />
        <circle cx="30" cy="90.5" r="2.2" fill="#FFFCF0" />
        <circle cx="40" cy="90.5" r="2.2" fill="#FFFCF0" />
        <circle cx="50" cy="90.5" r="2.2" fill="#FFFCF0" />
        <circle cx="60" cy="90.5" r="2.2" fill="#100F0F" />
        <circle cx="70" cy="90.5" r="2.2" fill="#100F0F" />
        <circle cx="80" cy="90.5" r="2.2" fill="#100F0F" />
      </>
    ),
  },
  'stillwater': {
    bg: '#C6DDE8',
    ink: '#12253B',
    blurb: "Be a duck and drift through one slow day on a river in Jiangnan.",
    art: (
      <>
        <path d="M6 76Q14 72 22 76T38 76" fill="none" stroke="#12253B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M56 74Q64 70 72 74T88 74" fill="none" stroke="#12253B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M24 86Q32 82 40 86T56 86" fill="none" stroke="#12253B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M60 90Q68 86 76 90T92 90" fill="none" stroke="#12253B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M24 56C30 60 40 58 46 54C44 44 44 32 57 30C68 29 73 38 70 46C68 52 74 54 74 62C74 70 64 73 50 73C34 73 25 68 24 56Z" fill="#FFFCF0" />
        <path d="M70 37L83 41L70 45Z" fill="#DA702C" />
        <circle cx="62" cy="38" r="2" fill="#12253B" />
        <path d="M40 62Q50 68 60 61" fill="none" stroke="#12253B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="20" cy="22" r="9" fill="#D14D41" />
      </>
    ),
  },
  'firecrackers': {
    bg: '#1A2A4F',
    ink: '#FFFCF0',
    blurb: "Chinese New Year’s Eve in a southern village, pockets full of firecrackers.",
    art: (
      <>
        <path d="M6 12H70" fill="none" stroke="#D0A215" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M50 12V66" fill="none" stroke="#D0A215" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <g transform="rotate(38 49 18)"><rect x="45" y="18" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="45" y="21" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(-38 51 18)"><rect x="47" y="18" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="47" y="21" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(38 49 28)"><rect x="45" y="28" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="45" y="31" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(-38 51 28)"><rect x="47" y="28" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="47" y="31" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(38 49 38)"><rect x="45" y="38" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="45" y="41" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(-38 51 38)"><rect x="47" y="38" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="47" y="41" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(38 49 48)"><rect x="45" y="48" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="45" y="51" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(-38 51 48)"><rect x="47" y="48" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="47" y="51" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(38 49 58)"><rect x="45" y="58" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="45" y="61" width="8" height="3" fill="#D0A215" />
        </g>
        <g transform="rotate(-38 51 58)"><rect x="47" y="58" width="8" height="19" rx="1.5" fill="#D14D41" />
        <rect x="47" y="61" width="8" height="3" fill="#D0A215" />
        </g>
        <path d="M69.0 80.0L57.4 83.1L63.4 93.4L53.1 87.4L50.0 99.0L46.9 87.4L36.6 93.4L42.6 83.1L31.0 80.0L42.6 76.9L36.6 66.6L46.9 72.6L50.0 61.0L53.1 72.6L63.4 66.6L57.4 76.9Z" fill="#F6E2A0" />
        <circle cx="50" cy="80" r="5" fill="#DA702C" />
        <circle cx="18" cy="70" r="1.8" fill="#D14D41" />
        <circle cx="82" cy="64" r="1.8" fill="#D14D41" />
        <circle cx="26" cy="90" r="1.8" fill="#D14D41" />
        <circle cx="79" cy="90" r="1.8" fill="#D14D41" />
        <circle cx="74" cy="76" r="1.8" fill="#D14D41" />
        <circle cx="22" cy="56" r="1.8" fill="#D14D41" />
      </>
    ),
  },
  'kindlewick': {
    bg: '#161514',
    ink: '#F2F0E5',
    blurb: "You are Wick, the last candle; kindle a dark land back to light.",
    art: (
      <>
        <rect x="37" y="46" width="26" height="40" fill="#F2F0E5" />
        <path d="M37 46H63V56Q60 62 57 56Q54 50 51 58Q48 66 44 57Q41 51 37 55Z" fill="#D0A215" />
        <path d="M50 46V39" fill="none" stroke="#F2F0E5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M50 10C60 22 61 30 57 36C53 41 47 41 43 36C39 30 42 22 50 10Z" fill="#D0A215" />
        <path d="M50 24C54 30 54 33 52 36C51 37.5 49 37.5 48 36C46 33 47 30 50 24Z" fill="#161514" />
        <rect x="26" y="86" width="48" height="4" fill="#F2F0E5" />
        <circle cx="45" cy="72" r="1.9" fill="#161514" />
        <circle cx="55" cy="72" r="1.9" fill="#161514" />
      </>
    ),
  },
  'xuming': {
    bg: '#D0A215',
    ink: '#100F0F',
    blurb: "An idle clicker made of Chinese memes. Every click buys one more second of life.",
    art: (
      <>
        <path d="M24 12H64M24 88H64" fill="none" stroke="#100F0F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M29 15H59C59 34 50 43 46 50C50 57 59 66 59 85H29C29 66 38 57 42 50C38 43 29 34 29 15Z" fill="#FFFCF0" />
        <path d="M34 29H54C52 37 47 43 44 47C41 43 36 37 34 29Z" fill="#D14D41" />
        <path d="M44 48V72" fill="none" stroke="#D14D41" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M31 84C32 74 38 69 44 69C50 69 56 74 57 84Z" fill="#D14D41" />
        <circle cx="74" cy="42" r="16" fill="#100F0F" />
        <text x="74" y="48" textAnchor="middle" fontSize="17" fontWeight="800" letterSpacing="-.8" fill="#FFFCF0">+1s</text>
        <path d="M69 68L74 62L79 68M74 63V76" fill="none" stroke="#100F0F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  'burning-chariot': {
    bg: '#A6AB80',
    ink: '#1C1B1A',
    blurb: "A browser remake of the turn-based tank classic, with wind and craters.",
    art: (
      <>
        <path d="M0 88Q14 76 30 78T56 84Q66 92 74 82Q86 70 100 74V100H0Z" fill="#1C1B1A" />
        <path d="M50 47C60 14 84 14 90 56" fill="none" stroke="#1C1B1A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 5" />
        <path d="M90 52L92.8 60.2L101 63L92.8 65.8L90 74L87.2 65.8L79 63L87.2 60.2Z" fill="#D14D41" />
        <path d="M90 57.5L91.4 61.6L95.5 63L91.4 64.4L90 68.5L88.6 64.4L84.5 63L88.6 61.6Z" fill="#F6E2A0" />
        <g transform="rotate(4 30 70)"><path d="M33 58L50 44" fill="none" stroke="#1C1B1A" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 63C18 53 24 49 31 49C38 49 44 53 44 63Z" fill="#D14D41" />
        <rect x="8" y="62" width="46" height="15" rx="7.5" fill="#1C1B1A" />
        <circle cx="16" cy="69.5" r="4" fill="#A6AB80" />
        <circle cx="26" cy="69.5" r="4" fill="#A6AB80" />
        <circle cx="36" cy="69.5" r="4" fill="#A6AB80" />
        <circle cx="46" cy="69.5" r="4" fill="#A6AB80" />
        </g>
        <path d="M30 49V34L42 38L30 42" fill="#F6E2A0" stroke="#1C1B1A" strokeWidth="1.6" />
      </>
    ),
  },
  'redactle-zh': {
    bg: '#F0CFC6',
    ink: '#5A1422',
    blurb: "A Wikipedia article a day, blacked out. Guess words until the title gives itself away.",
    art: (
      <>
        <rect x="10" y="8" width="80" height="84" fill="#FFFCF0" />
        <rect x="16.0" y="18" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="24.6" y="18" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="33.2" y="18" width="7.6" height="9.5" fill="#D0A215" />
        <text x="37.0" y="25.6" fontSize="7.6" fontWeight="900" textAnchor="middle" fill="#5A1422">维</text>
        <rect x="41.8" y="18" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="50.4" y="18" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="67.6" y="18" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="76.2" y="18" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="16.0" y="32" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="24.6" y="32" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="33.2" y="32" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="41.8" y="32" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="50.4" y="32" width="7.6" height="9.5" fill="#D0A215" />
        <text x="54.2" y="39.6" fontSize="7.6" fontWeight="900" textAnchor="middle" fill="#5A1422">百</text>
        <rect x="59.0" y="32" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="67.6" y="32" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="76.2" y="32" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="16.0" y="46" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="24.6" y="46" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="33.2" y="46" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="41.8" y="46" width="7.6" height="9.5" fill="#D0A215" />
        <text x="45.6" y="53.6" fontSize="7.6" fontWeight="900" textAnchor="middle" fill="#5A1422">科</text>
        <rect x="50.4" y="46" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="59.0" y="46" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="67.6" y="46" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="76.2" y="46" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="16.0" y="60" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="24.6" y="60" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="33.2" y="60" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="41.8" y="60" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="50.4" y="60" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="67.6" y="60" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="76.2" y="60" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="16.0" y="74" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="24.6" y="74" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="33.2" y="74" width="7.6" height="9.5" fill="#D0A215" />
        <text x="37.0" y="81.6" fontSize="7.6" fontWeight="900" textAnchor="middle" fill="#5A1422">?</text>
        <rect x="41.8" y="74" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="50.4" y="74" width="7.6" height="9.5" fill="#5A1422" />
        <rect x="59.0" y="74" width="7.6" height="9.5" fill="#5A1422" />
      </>
    ),
  },
  'glass-brain': {
    bg: '#D9CFEA',
    ink: '#261C4A',
    blurb: "An interactive replay of an AI assistant’s memory forming over a simulated year.",
    art: (
      <>
        <path d="M50 11C74 11 88 28 88 47C88 66 73 78 62 81V89H38V81C27 78 12 66 12 47C12 28 26 11 50 11Z" fill="none" stroke="#261C4A" strokeWidth="2.4" />
        <path d="M54.3 47.0L57.0 55.2M54.3 47.0L62.1 40.1M44.5 51.6L37.2 45.0M44.5 51.6L45.9 60.6M50.8 38.3L62.1 40.1M50.8 38.3L42.3 33.6M57.0 55.2L45.9 60.6M57.0 55.2L66.8 52.5M37.2 45.0L42.3 33.6M37.2 45.0L32.6 53.5M62.1 40.1L66.8 52.5M62.1 40.1L58.4 30.8M45.9 60.6L32.6 53.5M45.9 60.6L56.2 64.8M42.3 33.6L58.4 30.8M42.3 33.6L31.3 37.2M66.8 52.5L56.2 64.8M66.8 52.5L72.0 42.7M32.6 53.5L31.3 37.2M32.6 53.5L36.6 64.2M58.4 30.8L72.0 42.7M58.4 30.8L46.9 25.5M56.2 64.8L36.6 64.2M56.2 64.8L69.0 61.4M31.3 37.2L46.9 25.5M31.3 37.2L24.4 48.0M72.0 42.7L69.0 61.4M72.0 42.7L68.7 30.3M36.6 64.2L24.4 48.0M36.6 64.2L48.8 71.3M46.9 25.5L68.7 30.3M46.9 25.5L32.2 27.8M69.0 61.4L48.8 71.3M69.0 61.4L78.1 50.4M24.4 48.0L32.2 27.8M24.4 48.0L26.2 61.9M68.7 30.3L78.1 50.4M68.7 30.3L56.5 20.9M48.8 71.3L26.2 61.9M32.2 27.8L56.5 20.9" fill="none" stroke="#261C4A" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="54.3" cy="47.0" r="2.1" fill="#261C4A" />
        <circle cx="44.5" cy="51.6" r="2.1" fill="#261C4A" />
        <circle cx="50.8" cy="38.3" r="3.4" fill="#DA702C" />
        <circle cx="57.0" cy="55.2" r="2.1" fill="#261C4A" />
        <circle cx="37.2" cy="45.0" r="2.1" fill="#261C4A" />
        <circle cx="62.1" cy="40.1" r="2.1" fill="#261C4A" />
        <circle cx="45.9" cy="60.6" r="2.1" fill="#261C4A" />
        <circle cx="42.3" cy="33.6" r="2.1" fill="#261C4A" />
        <circle cx="66.8" cy="52.5" r="3.4" fill="#DA702C" />
        <circle cx="32.6" cy="53.5" r="2.1" fill="#261C4A" />
        <circle cx="58.4" cy="30.8" r="2.1" fill="#261C4A" />
        <circle cx="56.2" cy="64.8" r="2.1" fill="#261C4A" />
        <circle cx="31.3" cy="37.2" r="2.1" fill="#261C4A" />
        <circle cx="72.0" cy="42.7" r="2.1" fill="#261C4A" />
        <circle cx="36.6" cy="64.2" r="3.4" fill="#DA702C" />
        <circle cx="46.9" cy="25.5" r="2.1" fill="#261C4A" />
        <circle cx="69.0" cy="61.4" r="2.1" fill="#261C4A" />
        <circle cx="24.4" cy="48.0" r="2.1" fill="#261C4A" />
        <circle cx="68.7" cy="30.3" r="2.1" fill="#261C4A" />
        <circle cx="48.8" cy="71.3" r="2.1" fill="#261C4A" />
        <circle cx="32.2" cy="27.8" r="3.4" fill="#DA702C" />
        <circle cx="78.1" cy="50.4" r="2.1" fill="#261C4A" />
        <circle cx="26.2" cy="61.9" r="2.1" fill="#261C4A" />
        <circle cx="56.5" cy="20.9" r="2.1" fill="#261C4A" />
      </>
    ),
  },
  'taste-loss-taxonomy': {
    bg: '#205E58',
    ink: '#F6E2A0',
    blurb: "The ways bad model taste costs you, named and sorted.",
    art: (
      <>
        <path d="M50 26V42M50 42H24V56M50 42H76V56M24 68V78M12 86V78H36V86M76 68V78M64 86V78H88V86" fill="none" stroke="#F6E2A0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="50" cy="18" r="10" fill="#D14D41" />
        <rect x="15" y="53" width="18" height="18" fill="#F6E2A0" />
        <path d="M76 51L87 71H65Z" fill="#F6E2A0" />
        <circle cx="12" cy="89" r="5" fill="#F6E2A0" />
        <circle cx="36" cy="89" r="4" fill="none" stroke="#F6E2A0" strokeWidth="2" strokeDasharray="2 2.6" />
        <circle cx="64" cy="89" r="5" fill="#F6E2A0" />
        <circle cx="88" cy="89" r="5" fill="#D14D41" />
      </>
    ),
  },
  'magi': {
    bg: '#D14D41',
    ink: '#100F0F',
    blurb: "Three subsystems deliberate via LLM calls to reach a consensus.",
    art: (
      <>
        <path d="M50 30L26 70H74Z" fill="none" stroke="#100F0F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="50" cy="29" r="17" fill="#100F0F" />
        <circle cx="26" cy="70" r="17" fill="#100F0F" />
        <circle cx="74" cy="70" r="17" fill="#FFFCF0" />
        <circle cx="50" cy="29" r="6.5" fill="#D14D41" />
        <circle cx="26" cy="70" r="6.5" fill="#D14D41" />
        <circle cx="74" cy="70" r="6.5" fill="#D14D41" />
        <circle cx="50" cy="56" r="4" fill="#FFFCF0" />
      </>
    ),
  },
  'obsidian-hermes-sidebar': {
    bg: '#F6E2A0',
    ink: '#5A1422',
    blurb: "Ask the Hermes agent about the note you have open.",
    art: (
      <>
        <rect x="12" y="14" width="76" height="72" fill="#FFFCF0" />
        <rect x="54" y="14" width="34" height="72" fill="#5A1422" />
        <path d="M20 28H44M20 38H40M20 48H45M20 58H34" fill="none" stroke="#5A1422" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M61 60V36H68V48C72 52 80 54 82 60Z" fill="#DA702C" />
        <rect x="61" y="60" width="21" height="3.6" fill="#F6E2A0" />
        <path d="M63 40Q54 30 42 27Q50 43 63 45Z" fill="#8FB8DE" />
        <path d="M63 46Q54 36 42 37Q50 49 63 51Z" fill="#8FB8DE" />
        <path d="M63 52Q54 42 42 47Q50 55 63 57Z" fill="#8FB8DE" />
        <path d="M61 74H80" fill="none" stroke="#F0CFC6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  'post-summarizer-bot': {
    bg: '#8FB8DE',
    ink: '#12204A',
    blurb: "A Telegram bot that shortens long posts, and learns from your feedback.",
    art: (
      <>
        <path d="M20 8H62V70L41 84L20 70Z" fill="#FFFCF0" />
        <path d="M27 18H55M27 26H55M27 34H49M27 42H55M27 50H52M30 58H52" fill="none" stroke="#12204A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M45 66H92V92H45Z" fill="#D14D41" />
        <path d="M52 75H84M52 83H72" fill="none" stroke="#FFFCF0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="80" cy="28" r="13" fill="#12204A" />
        <path d="M73.5 28.500L78 33L86.5 24" fill="none" stroke="#FFFCF0" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  'bw-calendar': {
    bg: '#2A2826',
    ink: '#FFFCF0',
    blurb: "A private, minimalist Obsidian calendar for your own event logs.",
    art: (
      <>
        <rect x="14" y="18" width="72" height="70" fill="#FFFCF0" />
        <rect x="14" y="18" width="72" height="16" fill="#8FA39C" />
        <path d="M32 11V24M68 11V24" fill="none" stroke="#FFFCF0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="19.5" y="40" width="8" height="8" fill="#CFCBBd" />
        <rect x="32.6" y="40" width="8" height="8" fill="#CFCBBd" />
        <rect x="45.7" y="40" width="8" height="8" fill="#100F0F" />
        <rect x="58.8" y="40" width="8" height="8" fill="#100F0F" />
        <rect x="71.9" y="40" width="8" height="8" fill="#CFCBBd" />
        <rect x="19.5" y="52" width="8" height="8" fill="#CFCBBd" />
        <rect x="32.6" y="52" width="8" height="8" fill="#CFCBBd" />
        <rect x="45.7" y="52" width="8" height="8" fill="#100F0F" />
        <rect x="58.8" y="52" width="8" height="8" fill="#CFCBBd" />
        <rect x="71.9" y="52" width="8" height="8" fill="#CFCBBd" />
        <rect x="19.5" y="64" width="8" height="8" fill="#CFCBBd" />
        <rect x="32.6" y="64" width="8" height="8" fill="#100F0F" />
        <rect x="45.7" y="64" width="8" height="8" fill="#100F0F" />
        <rect x="58.8" y="64" width="8" height="8" fill="#100F0F" />
        <rect x="71.9" y="64" width="8" height="8" fill="#CFCBBd" />
        <rect x="19.5" y="76" width="8" height="8" fill="#CFCBBd" />
        <rect x="32.6" y="76" width="8" height="8" fill="#CFCBBd" />
        <rect x="45.7" y="76" width="8" height="8" fill="#CFCBBd" />
        <rect x="58.8" y="76" width="8" height="8" fill="#100F0F" />
      </>
    ),
  },
}
