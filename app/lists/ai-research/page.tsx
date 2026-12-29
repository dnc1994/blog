import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'AI Research',
  description: 'Papers, articles, and resources on AI research worth reading.',
}

export default function AIResearchPage() {
  return <ListPage slug='ai-research' title={metadata.title} description={metadata.description} items={resources} />
}
