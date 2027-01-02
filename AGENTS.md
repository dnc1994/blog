# AGENTS.md

Guidance for AI coding agents (Claude, Gemini, Codex, …) working in this repository. This is the single source of truth; `CLAUDE.md` and `GEMINI.md` only import it.

## Commands

```bash
npm run dev          # Dev server (Turbopack). Drafts are visible here.
npm run build        # Static export to dist/ + RSS feed. The definitive check.
npm run rss          # Regenerate dist/feed.xml only
npm run og-image     # Compress an image to an OG JPEG and upload to R2 (see script header)
npm run blog:image   # Replace a post's generated OG image with a picture (see script header)
npm run fonts:cjk    # Rebuild the Chinese title font (build warns when it lacks a character)
npm run deploy       # Manual Wrangler preview deploy (normally not needed)
npm run deploy:prod  # Manual Wrangler production deploy (normally not needed)
```

There is no test suite, and ESLint is not configured (`npm run lint` would start Next's interactive ESLint setup), so don't rely on it.

## Verification

After any TypeScript, component or MDX change, run `npm run build`; a failed build is the signal. For visual changes, serve `dist/` (e.g. `python3 -m http.server -d dist`) and check pages in a browser, in both themes and at phone width.

## Deploying and branches

Cloudflare Pages builds straight from GitHub (no GitHub Actions). **A push to `master` goes live on linghao.io immediately.** Every other branch gets a preview at `<branch-slug>.blog-29f.pages.dev` (e.g. `docs/foo` → `docs-foo.blog-29f.pages.dev`).

- Do work on a branch, build locally, push, and share the preview URL. Merge to `master` only when asked.
- Prefer `--no-ff` merges so a whole feature can be rolled back with one `git revert -m 1 <merge>`.
- The pre-redesign design is preserved on branch `design-v1`.

See `DEPLOYMENT.md` for details.

## Writing posts

Before drafting or editing the prose of a post, read the voice guide: `VOICE.md` on `master` in the private repo `dnc1994/soul.md`. Run its checklists on the finished draft before calling it done.

```bash
gh api repos/dnc1994/soul.md/contents/VOICE.md -H "Accept: application/vnd.github.raw"
```

- Fetch it each time, because it changes. This repo is public, so don't copy or quote the guide here.
- If you can't access it, say so instead of guessing at the voice.

## Architecture

Next.js 15 App Router, static export (`output: 'export'` → `dist/`), Tailwind CSS v4 (beta, configured in CSS), MDX content. `@/*` maps to the repo root.

### Content

Articles live in `app/[section]/_articles/*.mdx`, where section is `posts` or `misc`. Legacy `/notes/*` URLs are compatibility routes onto posts (`lib/legacy-notes.ts`). Each MDX file exports `metadata`:

```typescript
export const metadata = {
  title: 'Title',
  description: 'Brief description',    // OG/Twitter meta
  date: 'YYYY.MM.DD',
  tags: ['Tag1', 'Tag2'],
  // optional
  language: 'en' | 'zh',
  translationId: 'shared-slug',         // groups translations
  canonical: true,                      // the version shown in listings
  chinese: true,                        // Chinese typography
  image: 'https://r2.linghao.io/...',   // overrides the generated OG image (+ imageWidth / imageHeight)
  music: { youtube: 'id', title: '…', artist: '…' },  // floating player
  draft: true,                          // unpublished (see below)
}
```

- **Translations**: posts sharing a `translationId` get a language switcher; only `canonical: true` appears in listings, tags and the dive map; translations share its cover.
- **Drafts**: `draft: true` posts are excluded from `lib/articles.ts` listings (index pages, tags, RSS, home, `/dive`) and from `generateStaticParams`, so they have no page in the build even if committed. They remain routable in `next dev`. The one rule lives in `isHiddenDraft()` in `lib/articles.ts`; use it rather than re-checking `metadata.draft`. Treat them as non-existent in production counts.
- `lib/articles.ts` loads content: `getArticlesFromSection()`, `getDedupedArticlesFromSection()`, `getAllArticles()`. Dynamic imports use explicit string literals per section (webpack static analysis); don't refactor them into template literals.

### MDX components

`mdx-components.tsx` maps HTML elements and provides `<Card>`, `<BlockSideTitle title="…">`, `<InlineMath>` / `<BlockMath>` (KaTeX). Code blocks use Shiki with a CSS-variables theme; token colors live in `app/globals.css` for both themes.

### Design system ("Theseus")

Full reference: `docs/visual-style.md`. Essentials:

- **Idea**: every post is a book. At night (default) books decode out of a dump of the post titles in hex; by day (`html.theme-light`) they stand on mustard and cast shadows made of bytes. The theme class is set before paint by an inline script in `app/layout.tsx`; `components/theme-toggle.tsx` exposes `setSiteTheme()`.
- **CSS**: `app/globals.css` holds the colour tokens, element defaults and effects; `app/theme.css` holds the page frames and components as plain classes, in Tailwind's components layer.
- **Colour**: reading text and small UI use the `rurikon-*` Tailwind colours, never raw hex. Headers and lists use `--hero`, `--rbg`, `--ebg` and friends. Covers, tiles, file boxes and tapes are artwork with fixed palettes, the same in both themes.
- **Fonts** (self-hosted in `app/_fonts`): Schibsted Grotesk for everything, JetBrains Mono for code, bytes and the terminal, and Noto Sans SC cut down to the characters used in titles (`--font-title`).
- **Headers**: `page-header.tsx` for most pages, `home-stage.tsx` on `/`, `shelf.tsx` on `/posts`, `article-view.tsx` for articles. `byte-ground.tsx` draws the bytes they share.
- **Touch devices** get the home header, the /posts shelf and the friends pile as images, not SVG: the live drawings crashed iPhones. `app/pictures/[name]/route.ts` draws them during the build from the same markup (`lib/picture.ts`), so they never go stale. The SVGs for computers are separate files (`app/pictures/live`, loaded by `live-drawing.tsx`) so phones don't download them. `header-picture.tsx` picks the image (`-small` below 720px) and starts loading it before the stylesheet. Phones that show AVIF get layers instead of one picture: the bytes as real text (`phone-bytes.tsx`, one 2 KB file for the whole site), over it a tiny see-through `-veil` that gives them their light and shadow (`renderVeil()` in `lib/picture.ts`), then the books (`-books`, on /posts also `-rest`). Don't put bytes back into a phone picture: they make it so large that it has to be squeezed until either the bytes or the covers blur. After changing those drawings, compare `dist/pictures/*.webp` with the live page.
- **Article headers** show the cover art as an image on every device (`components/article-art.ts`, served from `app/pictures/posts/`): drawn live, it doubled the time a post took to appear on a phone.
- **Link previews (OG images)** are drawn during the build for every article: the same cover art with the title (`articleCard()` in `components/article-art.ts`, served from `app/pictures/social/`). New posts need nothing. Preview deploys point at their own images (`CF_PAGES_URL` in `lib/seo.ts`).
- **Covers**: `lib/covers.ts` turns a post into a cover; `flat-cover.tsx` shows it. A page that shows covers must also render `<CoverArtDefs>` with those posts (or `<CoverArtFile>`, as /posts does), because covers reference the artwork by id.
- **Terminal**: the footer (every page) and the colophon (home only) keep the terminal look in both themes.
- **Decode effect**: `components/decode.tsx` (`useDecode`, `<DecodeText>`) lays noise over the real text, which keeps its place. The `.decode-pending` CSS hides text until JS runs, with a fallback if hydration fails. Respects `prefers-reduced-motion`.

### Easter eggs

- **Hidden shell**: press `` ` `` anywhere (or the footer's `>_ shell`). UI in `components/shell/terminal.tsx`, mounted via `components/shell/shell-mount.tsx` in the layout. Commands are a pure function in `components/shell/commands.ts`: to add one, add a `case` to `run()` and a line to `HELP`.
- **`/dive`**: reached from the untitled black book at the end of the `/posts` shelf (`DOOR` in `components/shelf.tsx`) or the shell's `dive`; a fall into "the stacks": every post as its book cover in a lattice of shelves where depth is time (one wall per year, newest first) and height is topic. `lib/dive-map.ts` supplies each post's group, date and a few real sentences (`lines`) at build time; its TF-IDF layout and edges are currently unused by the scene. The client side in `components/dive/`:
  - `dive-experience.tsx`: gate, boot lines, HUD, the panel for the book pulled close, and fallbacks. It also renders hidden `<svg data-cover>` artwork that `book-face.ts` paints onto the books.
  - `dive-scene.tsx`: Three.js scene and phases `ready → boot → descent → explore → diving → tunnel`. In `explore` you float through the lattice (scroll or swipe travels through the years, drag slides across a wall); clicking a book or ←/→ pulls it close (`focusOn` / `hop`), and clicking it again or Enter plunges.
  - `book-face.ts`: canvas textures in the site's type: covers (a copy of `lib/cover-markup.ts`'s layout, so change both), title lettering, and the bytes each book trails.
  - `text-walls.ts`: canvas textures of the posts' sentences: the shaft walls and the plunge tunnel.
  - `glyph-rain.ts`: instanced glyph shader.
  - `crt-pass.ts`: post-processing pass. Books and lettering are on layer `BOOKS`, rendered to their own target and composited here, so grain, bloom and fringing never touch a cover.
  - `dive-audio.ts`: synthesized WebAudio sound (no files). It is a place rather than a score: air and hull resonances, distant creaks, paper, and unintelligible murmuring voices. It wears out like tape as you go back in time, hushes when a book is held, and has one chord, for the title. No sound on hover and no pitched effects. Levels can't be judged headlessly; pass `createDiveAudio` an `OfflineAudioContext` to render it and check peaks.

  Three.js is only loaded on this route. Append `?timescale=0.15` to slow the sequence for inspecting frames.

### Other pages

- `/experiments` (formerly `/projects`, redirected in `public/_redirects`): data in `app/experiments/data.tsx` (logos in `logos.tsx`). Each entry has a `kind`: `play` (games & interactives), `tools` (side projects) or `fiction`; an entry without a `url` is listed as 'soon'. Tile artwork and blurbs are in `tiles.tsx`, keyed by id; an entry without one falls back to its logo. The page lists fiction from posts tagged `Fiction`, and the home page shows the first six games and the four newest stories.
- `/gallery`: photos in `app/gallery/data.ts`, hosted on R2 (`r2.linghao.io`), lightbox in `gallery-grid.tsx`.
- `/lists`: curation hub (`app/lists/page.tsx`) with one folder per list (`ai-research`, `building-agents`, `design`, `digital-self`, `games-and-interactives`, `sci-fi`, `taxonomy`, `working-with-ai`), each with its own `data.ts`. Lists and their items are sorted alphabetically at render time, so data files can be in any order. Box colours and icons are in `app/lists/styles.tsx`.
- `/resume`: content in `app/resume/source.ts`, rendering in `page.tsx`. The recruiter PDF's `resume-pdf/main.tex` is generated from the same source: after editing `source.ts`, run `npm run resume:tex` and commit `main.tex` too. See `docs/resume.md`.
- Book covers: `/posts?view=books` shows posts as covers, and the home header arranges the nine posts hand-picked in `app/featured.ts` (their order decides the place; new posts are never pinned automatically; add a slug there only when asked). Each post has a hand-drawn cover in `components/book-cover-art.tsx`, keyed by slug; a post without an entry gets a generic fallback cover, so add one to `COVERS` when publishing a post. Cover palettes are fixed artwork colours, exempt from the `rurikon-*` rule.
- Boxwright post (`/posts/my-sokoban-model-repeats-itself`): figures in `components/boxwright/` (level art, charts, playable board, generator). The generator runs the trained models in the browser: `public/boxwright/v1/` holds the WASM engine, worker and 5-bit weights, built from `wasm/boxwright-demo/` (see its `build.sh` and `export.py`; needs a checkout of `dnc1994/boxwright`). That folder is cached as immutable, so put changed files in `v2/` and update `BASE` in `demo.tsx`.
- Standalone pages: `/the-best-things`, `/hyperbola`, `/my-subscriptions`, `/taste-loss-taxonomy`.
- RSS: `scripts/generate-rss.mjs` runs after every build (posts + misc, drafts excluded).
- SEO: `app/sitemap.ts` and `app/robots.ts` generate `sitemap.xml` / `robots.txt`; add new standalone routes to `STATIC_ROUTES` in `sitemap.ts`. Article pages get canonical + hreflang links from `resolveAlternates()` in `lib/seo.ts`.
- `public/_headers` sets Cloudflare Pages response headers (immutable caching for `/_next/static/*`).

## Conventions

- Keep colors on the `rurikon-*` scale and check both themes; keep text contrast ≥ 4.5:1 (don't use `rurikon-ghost` for readable text).
- Animations must respect `prefers-reduced-motion`.
- Content (MDX, data files) and design are separate: design changes shouldn't require touching posts.
- Don't bump Tailwind or Next major versions casually; Tailwind is a v4 beta pinned in `package.json`.
