import type { CSSProperties } from 'react'
import Link from 'next/link'
import { PageHeader } from '@/components/page-header'
import { domain } from '@/lib/domain'
import { resources as designResources } from './design/data'
import { resources as aiResearchResources } from './ai-research/data'
import { resources as gamesAndInteractivesResources } from './games-and-interactives/data'
import { resources as buildingAgentsResources } from './building-agents/data'
import { resources as sciFiResources } from './sci-fi/data'
import { resources as workingWithAIResources } from './working-with-ai/data'
import { resources as digitalSelfResources } from './digital-self/data'
import { resources as taxonomyResources } from './taxonomy/data'
import { listStyle } from './styles'

export const metadata = {
  title: 'Curation',
  description: 'Things I\'ve curated.',
}

function itemCount(n: number): string {
  return n === 1 ? '1 item' : `${n} items`
}

const byName = <T extends { name: string }>(items: T[]) => [...items].sort((a, b) => a.name.localeCompare(b.name))

const lists = [
  {
    slug: 'design',
    name: 'Design',
    description: 'Design systems, templates, and references worth keeping close.',
    items: byName(designResources),
  },
  {
    slug: 'ai-research',
    name: 'AI Research',
    description: 'Papers, articles, and resources on AI research worth reading.',
    items: byName(aiResearchResources),
  },
  {
    slug: 'digital-self',
    name: 'Digital Self',
    description: 'Your identity, data, and footprint online: how to keep them yours.',
    items: byName(digitalSelfResources),
  },
  {
    slug: 'games-and-interactives',
    name: 'Games and Interactives',
    description: 'Games, toys, and interactive pieces worth playing with.',
    items: byName(gamesAndInteractivesResources),
  },
  {
    slug: 'building-agents',
    name: 'Building Agents',
    description: 'First-principles engineering writing on how agents are built.',
    items: byName(buildingAgentsResources),
  },
  {
    slug: 'sci-fi',
    name: 'Sci-Fi',
    description: 'Stories about minds, machines, and what it means to be a self.',
    items: byName(sciFiResources),
  },
  {
    slug: 'taxonomy',
    name: 'Taxonomy',
    description: 'Maps of a field’s vocabulary: the names that let you notice, sort, and steer.',
    items: byName(taxonomyResources),
  },
  {
    slug: 'working-with-ai',
    name: 'Working with AI',
    description: 'Essays on collaborating with models: how to think, plan, and aim higher with AI.',
    items: byName(workingWithAIResources),
  },
].sort((a, b) => a.name.localeCompare(b.name))

export default function ListsPage() {
  const total = lists.reduce((n, l) => n + l.items.length, 0)
  return (
    <>
      <PageHeader title='Curation' note={`Things worth keeping, filed by subject. ${lists.length} boxes, ${total} cards so far.`} />
      <main className='boxes'>
        {lists.map((list) => {
          const { bg, box, ink, icon } = listStyle(list.slug)
          return (
            <section key={list.slug} aria-label={list.name} className='box-tile' style={{ background: bg }}>
              {/* Cards stand in the box; the ones further back are narrower and darker. */}
              <ul>
                {list.items.map((item, i) => (
                  <li key={item.id} style={{ '--back': Math.min(list.items.length - 1 - i, 7) } as CSSProperties}>
                    <a href={item.url} target='_blank' rel='noopener noreferrer' className='card' draggable={false}>
                      <span>{item.name}</span>
                      <span aria-hidden='true'>{domain(item.url)}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <Link href={`/lists/${list.slug}`} className='box' style={{ background: box, color: ink }} draggable={false}>
                <span>
                  <h2>{list.name}</h2>
                  <span>{list.description}</span>
                  <span className='ul'>Open the list, {itemCount(list.items.length)}</span>
                </span>
                <svg viewBox='0 0 100 100' aria-hidden='true'>{icon}</svg>
              </Link>
            </section>
          )
        })}
      </main>
    </>
  )
}
