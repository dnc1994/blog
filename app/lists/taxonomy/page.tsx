import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'Taxonomy',
  description: 'Maps of a field’s vocabulary: the names that let you notice, sort, and steer.',
}

export default function TaxonomyPage() {
  return <ListPage slug='taxonomy' title={metadata.title} description={metadata.description} items={resources} />
}
