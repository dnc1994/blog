import type { ReactNode, SVGProps } from 'react'
import {
  BurningChariotLogo,
  BwCalendarLogo,
  FirecrackersLogo,
  GlassBrainLogo,
  HermesSidebarLogo,
  MagiLogo,
  PostSummarizerBotLogo,
  RedactleZhLogo,
  StillwaterLogo,
  TasteLossTaxonomyLogo,
  XumingLogo,
} from './logos'

export type ProjectLogo = (props: SVGProps<SVGSVGElement>) => JSX.Element

export type ExperimentKind = 'play' | 'tools' | 'fiction'

// The three shelves, in display order. `dir` is the terminal-style label.
export const KINDS: { kind: ExperimentKind; dir: string; label: string; blurb: string }[] = [
  { kind: 'play', dir: 'play/', label: 'Games & interactives', blurb: 'Things to play with in the browser.' },
  { kind: 'tools', dir: 'tools/', label: 'Side projects', blurb: 'Small tools, bots and plugins.' },
  { kind: 'fiction', dir: 'fiction/', label: 'Fiction', blurb: 'Short stories.' },
]

export interface Experiment {
  id: string
  kind: ExperimentKind
  name: string
  description: ReactNode
  /** Omit for something not published yet: it is listed, unlinked, as "soon". */
  url?: string
  /** Optional; fiction usually has none. */
  logo?: ProjectLogo
  /** Short mono tag next to the title, e.g. the language of a story. */
  meta?: string
}

export const byKind = (kind: ExperimentKind) => experiments.filter((e) => e.kind === kind)

// Order within a kind is the display order. To override a logo, swap the
// `logo` component below.
export const experiments: Experiment[] = [
  {
    id: 'stillwater',
    kind: 'play',
    name: '止水 Stillwater',
    description:
      'Be a duck and drift through one slow day on a river in Jiangnan: fly under stone bridges, dive for snails, beg for bread and gather lost ducklings, all generated in the browser.',
    url: 'https://stillwater.linghao.io/',
    logo: StillwaterLogo,
  },
  {
    id: 'firecrackers',
    kind: 'play',
    name: '满地红 Firecrackers',
    description:
      'A first-person sandbox set on Chinese New Year\'s Eve in a southern village: pockets full of firecrackers, no quests, and everything in the yard, the lanes and the fields is fair game.',
    url: 'https://mandihong.linghao.io/',
    logo: FirecrackersLogo,
  },
  {
    id: 'xuming',
    kind: 'play',
    name: '续命工坊 Xuming Workshop',
    description:
      'A Chinese meme-culture idle clicker: every click buys one more second of life, and the long-term goal is to extend the whole universe by one second.',
    url: 'https://xuming.linghao.io/',
    logo: XumingLogo,
  },
  {
    id: 'glass-brain',
    kind: 'tools',
    name: 'Glass Brain',
    description:
      "An interactive replay of an AI assistant's memory forming over a simulated year of one user's chats.",
    url: 'https://dnc1994.github.io/glass-brain/',
    logo: GlassBrainLogo,
  },
  {
    id: 'burning-chariot',
    kind: 'play',
    name: '燃烧战车 Burning Chariot',
    description:
      'A browser remake of the classic turn-based tank artillery game, with wind and destructible terrain.',
    url: 'https://burning-chariot.linghao.io/',
    logo: BurningChariotLogo,
  },
  {
    id: 'taste-loss-taxonomy',
    kind: 'tools',
    name: 'Taste Loss Taxonomy',
    description:
      'A taxonomy of the losses caused by bad model taste.',
    url: 'https://linghao.io/taste-loss-taxonomy',
    logo: TasteLossTaxonomyLogo,
  },
  {
    id: 'redactle-zh',
    kind: 'play',
    name: 'Redactle 中文版',
    description: (
      <>
        A daily Chinese word-guessing game based on{' '}
        <a
          href='https://redactle.net/'
          target='_blank'
          rel='noopener noreferrer'
          className='underline decoration-rurikon-200 hover:decoration-rurikon-accent hover:text-rurikon-accent transition-colors'
        >
          Redactle
        </a>
        . Each day, a Chinese Wikipedia article is presented with most characters redacted. Guess words to reveal them - your goal is to uncover the article title.
      </>
    ),
    url: 'https://redactle-zh.linghao.io/',
    logo: RedactleZhLogo,
  },
  {
    id: 'magi',
    kind: 'tools',
    name: 'MAGI',
    description:
      'A terminal GUI simulating the MAGI supercomputer voting system from Neon Genesis Evangelion. Three subsystems — MELCHIOR-1, BALTHASAR-2, and CASPAR-3 — deliberate via LLM calls to reach a consensus.',
    url: 'https://github.com/dnc1994/magi',
    logo: MagiLogo,
  },
  {
    id: 'obsidian-hermes-sidebar',
    kind: 'tools',
    name: 'Obsidian Hermes Sidebar',
    description:
      'An Obsidian plugin that brings the Hermes agent into a right-sidebar panel, letting you ask questions about the active note.',
    url: 'https://github.com/dnc1994/obsidian-hermes-sidebar',
    logo: HermesSidebarLogo,
  },
  {
    id: 'post-summarizer-bot',
    kind: 'tools',
    name: 'Post Summarizer Bot',
    description:
      'A Telegram bot that summarizes long-form posts for faster reading, with a high personalized offline eval workflow that lets you systematically hill-climb the prompt using collected user feedback.',
    url: 'https://github.com/dnc1994/post_summarizer_bot',
    logo: PostSummarizerBotLogo,
  },
  {
    id: 'bw-calendar',
    kind: 'tools',
    name: 'BW Calendar',
    description:
      'A privacy-first and minimalist Obsidian plugin for viewing personal event logs.',
    url: 'https://github.com/dnc1994/bw-calendar',
    logo: BwCalendarLogo,
  },
  {
    id: 'koubei',
    kind: 'fiction',
    name: '口碑',
    // TODO(linghao): logline and url. Listed as "soon" until it has a url.
    description: 'A short story.',
    meta: 'zh',
  },
]
