import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'Sci-Fi',
  description: 'Stories about minds, machines, and what it means to be a self.',
}

export default function SciFiPage() {
  return <ListPage slug='sci-fi' title={metadata.title} description={metadata.description} items={resources} />
}
