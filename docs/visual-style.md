# Visual style: Theseus

The site's design since December 2026, named after the ship in *Blindsight* and the ship rebuilt plank by plank. It grew out of the Memory Dump theme (November 2026) and keeps its bytes and its terminal. The minimal design before both is on branch `design-v1`; see `2026-03-21-visual-style-rework.md`.

One idea carries it: **every post is a book, and the books come out of a memory dump.** Two themes tell it differently:

- **Night** (default): black ground, bytes lit teal. Pictures start as bytes and clear from the left; the left edge never fully decodes. That edge stops before the first book: bytes never cover a cover or spine, apart from the bottom edge of an article's art.
- **Day** (`html.theme-light`): mustard ground. Books are fully decoded and their shadows are made of bytes.

The bytes are real: the hex of the site's own post titles.

## Where things live

| File | Holds |
| --- | --- |
| `app/globals.css` | Colour tokens for both themes, element defaults, effects (decode, glitch) |
| `app/theme.css` | Page frames and components as plain classes, in the components layer |
| `lib/bytes.ts`, `components/byte-ground.tsx` | The byte grid, the undecoded patch, the light on it |
| `lib/scene.ts` | Projects books as boxes: standing, lying, open, with shadows |
| `lib/covers.ts`, `lib/cover-markup.ts` | A post as a cover, drawn on a 200 x 300 board |
| `lib/title-metrics.ts` | Character widths, used to fit titles at build time |

## Colour

Reading text and small UI use the `rurikon-*` scale. Each step has a fixed role in both themes:

| Token | Role | Night | Day |
| --- | --- | --- | --- |
| `--background` | page | `#080B0B` | `#F6F9FC` |
| `rurikon-50` | surfaces, code blocks | `#0E1615` | `#E9EFF6` |
| `rurikon-200` | borders, link underlines | `#2E4A46` | `#A9BBD0` |
| `rurikon-300` / `400` | muted / secondary text | `#8FA39C` / `#A9BAB4` | `#4D5F7C` / `#3F5070` |
| `rurikon-500` | body text | `#D3DAD6` | `#1D2433` |
| `rurikon-600` | headings | `#FFFDF5` | `#1A2A4F` |
| `rurikon-accent` | links, active items | `#3AA99F` | `#1F5F9E` |
| `rurikon-signal` | warnings | `#DA702C` | `#B04A10` |
| `rurikon-ghost` | decoration only, fails contrast | `#3E5C57` | `#A9BBD0` |

Page blocks have their own pairs: `--hero`/`--hi` (headers), `--rbg`/`--rin`/`--dim`/`--acc`/`--line` (post lists), `--ebg`/`--ein` (plain sections).

Covers, experiment tiles, file boxes, cassettes and the fiction section are artwork: fixed colours, the same in both themes. An article's title page takes its cover's accent colour, and picks whichever ink reads best on it.

Keep text at 4.5:1 or better.

## Type

- **Schibsted Grotesk** for everything. Titles are weight 800, set tight (`-0.035em` to `-0.045em`).
- **JetBrains Mono** for bytes, addresses, dates in lists, code and the terminal. Every page loads `JetBrainsMonoBasic.woff2` (basic characters, no ligatures); only code gets the full file. To rebuild the basic one: `python3 -m fontTools.subset app/_fonts/JetBrainsMonoVariable.woff2 --unicodes=U+20-7E,U+A0,U+A9,U+B7,U+D7,U+2013,U+2014,U+2018-201D,U+2022,U+2026,U+2191,U+2193,U+2212 --layout-features=kern,mark --flavor=woff2`.
- **Noto Sans SC** at 700 to 900 for Chinese in titles, through `--font-title`. The file only has the characters titles use. After adding a post with a Chinese title, the build says if any are missing; rebuild with `npm run fonts:cjk` (see `scripts/title-font.mjs`). Chinese body text uses system fonts.

## Pages

- **Home**: the header is the still life of the posts in `app/featured.ts`, so there is no separate pinned section. The mission line sits right under the title, above the books, so it is on the first screen at every size. Then recent posts (stories left out, since they come next), fiction, games, podcasts and friends. Side projects stay off it. The colophon appears here only.
- **Posts**: a shelf of all posts as spines, newest first, thickness by length. The black book without a title at the far end opens `/dive`; don't label or explain it. Tag filter and view are in the URL (`?tag=`, `?view=books`).
- **Articles**: an opened book. Cover art left, with bytes only along its bottom edge so the picture stays readable, title page right, then a contents column with byte offsets and a 41rem text column. Below 1100px the contents become a drawer. Side titles sit in the margin from 1440px.
- **Experiments**: illustrated tiles. **Curation**: file boxes with a card per item; a list's own page unpacks its box.
- **Dive**: always dark. Books are the brightest thing; everything else is near-black with one faint teal line, and grain, glow and fringing stay behind the books. Years and shelf names in title type, one hint that goes away. Its sound is a place (hull, paper, murmuring), with one chord at the end; nothing answers a hover.
- **Everything else**: `components/plain-page.tsx`.

Never put gradient-filled SVG text on a page phones see: iPhones paint each piece of it through its own off-screen image. Bytes on touch devices are build-time images (`app/pictures`), including the ground behind plain page titles on tablets. On phones plain titles have no bytes behind them: there the picture was the last thing to load.

All sections share one heading (`section-head.tsx`): big title left, link right.

## Terminal

The footer, colophon and hidden shell are the terminal. Footer and colophon have scanlines in both themes: teal on black at night, ink on the header's mustard by day.

## Motion

The night header clears once on load; by day the books are set down. Covers lift on hover, and titles on the home page and on posts decode once on load, never on hover, so they can be read and copied. All of it stops under `prefers-reduced-motion`.

## Don't

- No scallop or fan-shell mark: it reads as Huawei's logo.
- No SVG blur filters, and no new masks or blend layers in the headers without measuring: Safari keeps each one at full screen resolution. Blurred book shadows took the home page to 1.3 GB. Use `softShadow()` in `lib/soft-shadow.ts`, which blurs at build time. Even without them the live drawings are too heavy for phones, which get images instead (`app/pictures`).
- No text-only sections on the home page: say it with a colour block or an object.
