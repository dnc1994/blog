import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'Design',
  description: 'Design systems, templates, and references worth keeping close.',
}

export default function DesignPage() {
  return <ListPage slug='design' title={metadata.title} description={metadata.description} items={resources} />
}
