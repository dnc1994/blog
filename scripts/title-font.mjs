/*
 * Chinese type for titles, covers and labels: Noto Sans SC, cut down to the
 * characters those places use. Body text keeps the reader's system font.
 *
 *   npm run fonts:cjk -- path/to/NotoSansSC[wght].ttf   rebuild the subset
 *   node scripts/title-font.mjs --check                 list missing characters
 *
 * The source font isn't in the repo. Get it from
 * https://github.com/google/fonts/tree/main/ofl/notosanssc (OFL).
 * A missing character isn't fatal: it falls back to a system font.
 */
import { promises as fs } from 'fs'
import path from 'path'

const FONT = 'app/_fonts/NotoSansSCTitles.woff2'
const CHARS = 'app/_fonts/NotoSansSCTitles.txt'
const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/g

const read = (file) => fs.readFile(file, 'utf-8')

async function neededCharacters() {
  const sources = [read('app/home-data.ts'), read('app/experiments/data.tsx'), read('app/experiments/tiles.tsx')]
  const featured = await read('app/featured.ts')
  for (const dir of ['app/posts/_articles', 'app/misc/_articles']) {
    for (const file of await fs.readdir(dir)) {
      if (!file.endsWith('.mdx')) continue
      // One of the pinned posts lies open in the home header, showing its first lines.
      const fields = featured.includes(`'${file.slice(0, -4)}'`) ? /^\s*(title|description):.*$/gm : /^\s*title:.*$/m
      sources.push(read(path.join(dir, file)).then((mdx) => mdx.match(fields)?.join('') ?? ''))
    }
  }
  const text = (await Promise.all(sources)).join('')
  return [...new Set(text.match(CJK))].sort().join('')
}

const needed = await neededCharacters()
const arg = process.argv[2]

if (arg === '--check') {
  const have = new Set(await read(CHARS))
  const missing = [...needed].filter((c) => !have.has(c))
  if (missing.length > 0) {
    console.warn(`Title font lacks ${missing.join('')}. Rebuild it with: npm run fonts:cjk -- <NotoSansSC.ttf>`)
  }
} else if (arg) {
  const { default: subsetFont } = await import('subset-font')
  const font = await subsetFont(await fs.readFile(arg), needed, {
    targetFormat: 'woff2',
    variationAxes: { wght: { min: 700, max: 900, default: 700 } },
  })
  await fs.writeFile(FONT, font)
  await fs.writeFile(CHARS, needed + '\n')
  console.log(`${needed.length} characters, ${Math.round(font.length / 1024)} KB`)
} else {
  console.error('Usage: node scripts/title-font.mjs <NotoSansSC.ttf> | --check')
  process.exit(1)
}
