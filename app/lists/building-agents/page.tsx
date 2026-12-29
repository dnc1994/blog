import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'Building Agents',
  description: 'First-principles engineering writing on how agents are built.',
}

export default function BuildingAgentsPage() {
  return <ListPage slug='building-agents' title={metadata.title} description={metadata.description} items={resources} />
}
