import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'Digital Self',
  description: 'Your identity, data, and footprint online: how to keep them yours.',
}

export default function DigitalSelfPage() {
  return <ListPage slug='digital-self' title={metadata.title} description={metadata.description} items={resources} />
}
