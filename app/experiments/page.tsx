import { CoverArtDefs } from '@/components/cover-art-defs'
import { FictionSection, isFiction } from '@/components/fiction'
import { PageHeader } from '@/components/page-header'
import { SectionHead } from '@/components/section-head'
import { Tile } from '@/components/tile'
import { getCovers } from '@/lib/covers'
import { byKind } from './data'

export const metadata = {
  title: 'Experiments',
  description: 'Games, side projects and fiction. None of it too serious.',
}

export default async function ExperimentsPage() {
  const games = byKind('play')
  const tools = byKind('tools')
  const stories = (await getCovers()).filter(isFiction)

  return (
    <>
      <CoverArtDefs posts={stories} />
      <PageHeader
        title='Experiments'
        note={
          <>
            Games, side projects and fiction. None of it too serious.
            <nav aria-label='Kinds' className='mt-3 flex flex-wrap gap-x-6 gap-y-1'>
              <a href='#play' className='ul'>{games.length} games</a>
              <a href='#fiction' className='ul'>{stories.length} stories</a>
              <a href='#tools' className='ul'>{tools.length} side projects</a>
            </nav>
          </>
        }
      />
      <main>
        <section id='play' aria-label='Games' className='tiles'>
          {games.map((g) => (
            <Tile key={g.id} item={g} large />
          ))}
        </section>
        <FictionSection stories={stories} />
        <section aria-labelledby='tools' className='plain'>
          <div className='section'>
            <SectionHead id='tools' title='Side projects' />
          </div>
          <div className='tiles'>
            {tools.map((t) => (
              <Tile key={t.id} item={t} />
            ))}
          </div>
        </section>
      </main>
    </>
  )
}
