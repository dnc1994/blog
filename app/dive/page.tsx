import DiveExperience from '@/components/dive/dive-experience'
import { buildDiveMap } from '@/lib/dive-map'

export const metadata = {
  title: 'Dive',
  description: 'A fall into the stacks: every post on this blog as a book, shelved by year.',
}

export default async function DivePage() {
  const map = await buildDiveMap()
  return <DiveExperience map={map} />
}
