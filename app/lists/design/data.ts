export interface DesignResource {
  id: string
  name: string
  description: string
  url: string
}

export const resources: DesignResource[] = [
  {
    id: 'kami',
    name: 'Kami',
    description: 'A quiet design system for producing professional AI-generated documents, including resumes, one-pagers, portfolios, slides, and landing pages.',
    url: 'https://github.com/tw93/Kami',
  },
  {
    id: 'calculus-of-interfaces',
    name: 'The Calculus of Interfaces',
    description: 'Shu Ding’s Vercel Labs prototype that compiles a React page into a single function from inputs to layout, so a design can be analyzed with calculus.',
    url: 'https://calculus-of-interfaces.vercel.app/',
  },
  {
    id: 'ascii-rest',
    name: 'ascii.rest',
    description: 'An MIT-licensed library of animated ASCII art (scenes, loaders, charts, type, logos) to drop into React, Next.js, Astro or plain HTML pages, or play in a terminal.',
    url: 'https://ascii.rest/',
  },
  {
    id: 'evangelion-ui',
    name: 'Evangelion UI',
    description: 'Soham Waychal’s MIT-licensed kit of 41 accessible React components inspired by Neon Genesis Evangelion (alarms, telemetry, countdowns, hex fields, system maps), in three themes, meant to be copied into your project.',
    url: 'https://www.ff.bio/ui/evangelion',
  },
  {
    id: 'llm-ui-smells',
    name: 'LLM UI Smells & How to Avoid Them',
    description: 'A gist by birep cataloging the visual and copy tells of LLM-generated interfaces, why models produce them, and rules for simpler, more purposeful UIs.',
    url: 'https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb',
  },
]
