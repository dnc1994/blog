import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'Working with AI',
  description: 'Essays on collaborating with models: how to think, plan, and aim higher with AI.',
}

export default function WorkingWithAIPage() {
  return <ListPage slug='working-with-ai' title={metadata.title} description={metadata.description} items={resources} />
}
