import Link from 'next/link'
import { resources as designResources } from './design/data'
import { resources as aiResearchResources } from './ai-research/data'
import { resources as gamesAndInteractivesResources } from './games-and-interactives/data'
import { resources as buildingAgentsResources } from './building-agents/data'
import { resources as sciFiResources } from './sci-fi/data'
import { resources as workingWithAIResources } from './working-with-ai/data'
import { resources as digitalSelfResources } from './digital-self/data'
import { resources as taxonomyResources } from './taxonomy/data'

export const metadata = {
  title: 'Lists',
  description: 'Things I\'ve curated.',
}

function itemCount(n: number): string {
  return n === 1 ? '1 item' : `${n} items`
}

const lists = [
  {
    slug: 'design',
    name: 'Design',
    description: 'Design systems, templates, and references worth keeping close.',
    count: designResources.length,
  },
  {
    slug: 'ai-research',
    name: 'AI Research',
    description: 'Papers, articles, and resources on AI research worth reading.',
    count: aiResearchResources.length,
  },
  {
    slug: 'digital-self',
    name: 'Digital Self',
    description: 'Your identity, data, and footprint online: how to keep them yours.',
    count: digitalSelfResources.length,
  },
  {
    slug: 'games-and-interactives',
    name: 'Games and Interactives',
    description: 'Games, toys, and interactive pieces worth playing with.',
    count: gamesAndInteractivesResources.length,
  },
  {
    slug: 'building-agents',
    name: 'Building Agents',
    description: 'First-principles engineering writing on how agents are built.',
    count: buildingAgentsResources.length,
  },
  {
    slug: 'sci-fi',
    name: 'Sci-Fi',
    description: 'Stories about minds, machines, and what it means to be a self.',
    count: sciFiResources.length,
  },
  {
    slug: 'taxonomy',
    name: 'Taxonomy',
    description: 'Maps of a field’s vocabulary: the names that let you notice, sort, and steer.',
    count: taxonomyResources.length,
  },
  {
    slug: 'working-with-ai',
    name: 'Working with AI',
    description: 'Essays on collaborating with models: how to think, plan, and aim higher with AI.',
    count: workingWithAIResources.length,
  },
].sort((a, b) => a.name.localeCompare(b.name))

export default function ListsPage() {
  return (
    <div>
      <p className='text-rurikon-500 mb-8'>
        Things I&apos;ve curated.
      </p>

      <ul className='divide-y divide-rurikon-border'>
        {lists.map((list) => (
          <li key={list.slug} className='py-4 sm:py-5'>
            <div className='flex items-baseline justify-between gap-4 min-w-0'>
              <div className='min-w-0'>
                <Link
                  href={`/lists/${list.slug}`}
                  draggable={false}
                  className='font-medium text-rurikon-600 hover:text-rurikon-accent transition-colors underline decoration-rurikon-200 hover:decoration-rurikon-accent underline-offset-2'
                >
                  {list.name}
                </Link>
                <span className='ml-3 text-rurikon-400 text-sm'>{list.description}</span>
              </div>
              <span className='shrink-0 text-rurikon-300 text-sm'>{itemCount(list.count)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
