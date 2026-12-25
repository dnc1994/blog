# AGENTS.md

Guidance for AI coding agents (Claude, Gemini, Codex, …) working in this repository. This is the single source of truth; `CLAUDE.md` and `GEMINI.md` only import it.

## Commands

```bash
npm run dev          # Dev server (Turbopack). Drafts are visible here.
npm run build        # Static export to dist/ + RSS feed. The definitive check.
npm run rss          # Regenerate dist/feed.xml only
npm run og-image     # Compress an image to an OG JPEG and upload to R2 (see script header)
npm run blog:image   # Prepare a post banner + OG image (see script header)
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
  image: 'https://r2.linghao.io/...',   // OG image (+ imageWidth / imageHeight)
  toc: true,                            // open the TOC sidebar by default
  music: { youtube: 'id', title: '…', artist: '…' },  // floating player
  draft: true,                          // unpublished (see below)
}
```

- **Translations**: posts sharing a `translationId` get a language switcher; only `canonical: true` appears in listings, tags, the home dump and the dive map.
- **Drafts**: `draft: true` posts are excluded from `lib/articles.ts` listings (index pages, tags, RSS, home, `/dive`) and from `generateStaticParams`, so they have no page in the build even if committed. They remain routable in `next dev`. The one rule lives in `isHiddenDraft()` in `lib/articles.ts`; use it rather than re-checking `metadata.draft`. Treat them as non-existent in production counts.
- `lib/articles.ts` loads content: `getArticlesFromSection()`, `getDedupedArticlesFromSection()`, `getAllArticles()`. Dynamic imports use explicit string literals per section (webpack static analysis); don't refactor them into template literals.

### MDX components

`mdx-components.tsx` maps HTML elements (headings get `##`/`###` terminal-style prefixes and anchor links) and provides `<Card>`, `<BlockSideTitle title="…">`, `<InlineMath>` / `<BlockMath>` (KaTeX). Code blocks use Shiki with a CSS-variables theme; token colors live in `app/globals.css` for both themes.

### Design system ("Memory Dump")

Full reference: `docs/visual-style.md`. Essentials:

- **Theme**: dark by default; `html.theme-light` switches to a cream "paper" variant (Flexoki-based). The theme class is set before paint by an inline script in `app/layout.tsx`; `components/theme-toggle.tsx` exposes `setSiteTheme()`.
- **Palette**: always use the `rurikon-*` Tailwind colors, never raw hex, in site UI. 50 = surface, 100/200 = lines, 300/400 = muted text, 500 = body, 600 = headings, 800 = strongest; plus `rurikon-border`, `rurikon-accent` (teal), `rurikon-signal` (orange) and `rurikon-ghost` (decorative only, fails contrast). Both themes redefine the same variables, so components theme automatically.
- **Fonts** (self-hosted in `app/_fonts`): `font-sans` Inter (body; subset to Latin, punctuation and symbols, other scripts fall back to system fonts), `font-display` Space Grotesk (headings, titles), `font-mono` JetBrains Mono (UI chrome, meta, code).
- **Layout**: `components/navbar.tsx` (top bar, hex-indexed links), `components/site-footer.tsx`, `components/content-frame.tsx` (`/` and `/posts` are full width; every other route gets a centered `max-w-[44rem]` reading column, 38rem for English articles).
- **Decode effect**: `components/decode.tsx` (`useDecode`, `<DecodeText>`) renders the real text on the server, then scrambles it to noise and resolves it on mount/hover. The `.decode-pending` CSS hides it until JS runs, with a fallback if hydration fails. Respects `prefers-reduced-motion`.
- **Dump lists**: `components/dump-list.tsx` + `lib/dump.ts` render article lists as hex dumps (offset, hex bytes of the title, decoded title, date). Used by the home page (`components/home.tsx`) and `/posts`.
- **CSS utilities** in `globals.css`: `.glitch` / `.glitch-jitter` (chromatic headline), `.cursor-blink`, `.pulse-dot`, scanline overlay on `body::after`.

### Easter eggs

- **Hidden shell**: press `` ` `` anywhere (or the footer's `>_ shell`). UI in `components/shell/terminal.tsx`, mounted via `components/shell/shell-mount.tsx` in the layout. Commands are a pure function in `components/shell/commands.ts`: to add one, add a `case` to `run()` and a line to `HELP`.
- **`/dive`**: a fall into "the stacks": every post as its book cover in a lattice of shelves where depth is time (one wall per year, newest first) and height is topic. `lib/dive-map.ts` supplies each post's group, date and a few real sentences (`lines`) at build time; its TF-IDF layout and edges are currently unused by the scene. The client side in `components/dive/`:
  - `dive-experience.tsx`: gate, boot lines, HUD, the panel for the book pulled close, and fallbacks. It also renders hidden `<svg data-cover>` artwork that the scene paints onto its books.
  - `dive-scene.tsx`: Three.js scene and phases `ready → boot → descent → explore → diving → tunnel`. In `explore` you float through the lattice (scroll or swipe travels through the years, drag slides across a wall); clicking a book or ←/→ pulls it close (`focusOn` / `hop`), and clicking it again or Enter plunges.
  - `text-walls.ts`: canvas textures of the posts' sentences: the shaft walls, the line written along each book's shelf, and the plunge tunnel.
  - `glyph-rain.ts`: instanced glyph shader.
  - `crt-pass.ts`: post-processing pass.
  - `dive-audio.ts`: synthesized WebAudio sound (no files): a drone whose pitch and brightness follow how deep in time you are, air that follows travel speed, an arrival impact, and a tunnel riser that resolves into a chord, all through a generated reverb. Levels can't be judged headlessly; render through an `OfflineAudioContext` to at least check peaks.

  Three.js is only loaded on this route. Append `?timescale=0.15` to slow the sequence for inspecting frames.

### Other pages

- `/experiments` (formerly `/projects`, redirected in `public/_redirects`): data in `app/experiments/data.tsx` (logos in `logos.tsx`). Each entry has a `kind`: `play` (games & interactives), `tools` (side projects) or `fiction`; an entry without a `url` is listed as 'soon'. The home page shows up to 3 random entries per kind.
- `/gallery`: photos in `app/gallery/data.ts`, hosted on R2 (`r2.linghao.io`), lightbox in `gallery-grid.tsx`.
- `/lists`: curation hub (`app/lists/page.tsx`) with one folder per list (`ai-research`, `building-agents`, `design`, `digital-self`, `games-and-interactives`, `sci-fi`, `taxonomy`, `working-with-ai`), each with its own `data.ts`. Lists and their items are sorted alphabetically at render time, so data files can be in any order.
- `/resume`: content in `app/resume/source.ts`, rendering in `page.tsx`. The recruiter PDF's `resume-pdf/main.tex` is generated from the same source: after editing `source.ts`, run `npm run resume:tex` and commit `main.tex` too. See `docs/resume.md`.
- Book covers: `/posts?view=books` shows posts as covers (`components/books-view.tsx`, lengths from `lib/books.ts`), and the home page pins only the covers hand-picked in `app/featured.ts` (new posts are never pinned automatically; add a slug there only when asked). Each post has a hand-drawn cover in `components/book-cover-art.tsx`, keyed by slug; a post without an entry gets a generic fallback cover, so add one to `COVERS` when publishing a post. Cover palettes are fixed artwork colours, exempt from the `rurikon-*` rule.
- Boxwright post (`/posts/my-sokoban-model-repeats-itself`): figures in `components/boxwright/` (level art, charts, playable board, generator). The generator runs the trained models in the browser: `public/boxwright/v1/` holds the WASM engine, worker and 5-bit weights, built from `wasm/boxwright-demo/` (see its `build.sh` and `export.py`; needs a checkout of `dnc1994/boxwright`). That folder is cached as immutable, so put changed files in `v2/` and update `BASE` in `demo.tsx`.
- `/tags/all`: tag browser. Standalone pages: `/the-best-things`, `/hyperbola`, `/my-subscriptions`, `/taste-loss-taxonomy`.
- RSS: `scripts/generate-rss.mjs` runs after every build (posts + misc, drafts excluded).
- SEO: `app/sitemap.ts` and `app/robots.ts` generate `sitemap.xml` / `robots.txt`; add new standalone routes to `STATIC_ROUTES` in `sitemap.ts`. Article pages get canonical + hreflang links from `resolveAlternates()` in `lib/seo.ts`.
- `public/_headers` sets Cloudflare Pages response headers (immutable caching for `/_next/static/*`).

## Conventions

- Keep colors on the `rurikon-*` scale and check both themes; keep text contrast ≥ 4.5:1 (don't use `rurikon-ghost` for readable text).
- Animations must respect `prefers-reduced-motion`.
- Content (MDX, data files) and design are separate: design changes shouldn't require touching posts.
- Don't bump Tailwind or Next major versions casually; Tailwind is a v4 beta pinned in `package.json`.
