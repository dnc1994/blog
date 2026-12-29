import { ListPage } from '@/components/list-page'
import { resources } from './data'

export const metadata = {
  title: 'Games and Interactives',
  description: 'Games, toys, and interactive pieces worth playing with.',
}

export default function GamesAndInteractivesPage() {
  return <ListPage slug='games-and-interactives' title={metadata.title} description={metadata.description} items={resources} />
}
