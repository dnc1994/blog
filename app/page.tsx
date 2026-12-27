import Link from 'next/link'
import { byKind } from '@/app/experiments/data'
import { FEATURED_POSTS } from '@/app/featured'
import { PODCASTS } from '@/app/home-data'
import { ByteDefs } from '@/components/byte-ground'
import { Cassette } from '@/components/cassette'
import { Colophon } from '@/components/colophon'
import { CoverArtDefs } from '@/components/cover-art-defs'
import { FictionSection, isFiction } from '@/components/fiction'
import { FriendsPile } from '@/components/friends-pile'
import { HomeStage, STAGE_GROUND } from '@/components/home-stage'
import Navbar from '@/components/navbar'
import { PostRow } from '@/components/post-row'
import { SectionHead } from '@/components/section-head'
import { Tile } from '@/components/tile'
import { getCovers } from '@/lib/covers'

export const metadata = {
  title: 'Linghao Zhang',
  description: 'I create and share knowledge with writing.',
}

export default async function HomePage() {
  const posts = await getCovers()
  // Only the hand-picked posts, in order. Drafts and unknown slugs drop out.
  const pinned = FEATURED_POSTS.flatMap((slug) => posts.find((p) => p.slug === slug) ?? [])
  const recent = posts.slice(0, 8)
  const stories = posts.filter(isFiction)
  const games = byKind('play')
  const shown = [...new Set([...pinned, ...recent, ...stories.slice(0, 4)])]

  return (
    <>
      <CoverArtDefs posts={shown} />
      <header className='hero home'>
        <ByteDefs {...STAGE_GROUND} />
        <Navbar />
        <h1 className='home-title gutter'>
          Synthesist <span>in the Shell</span>
        </h1>
        <HomeStage pinned={pinned} />
        <p className='home-intro'>
          Hey, I’m Linghao. My mission is to synthesize knowledge and share it freely with all.{' '}
          <Link href='/posts?view=books' className='ul whitespace-nowrap' draggable={false}>
            See every post as a book
          </Link>
        </p>
      </header>

      <main>
        <section aria-labelledby='recent' className='section recent'>
          <SectionHead id='recent' title='Recent posts' link={{ href: '/posts', label: `All ${posts.length} posts` }} />
          {recent.map((p, i) => (
            <PostRow key={p.slug} post={p} delay={200 + i * 70} />
          ))}
        </section>

        <FictionSection
          stories={stories.slice(0, 4)}
          link={{ href: '/experiments#fiction', label: `All ${stories.length} stories` }}
        />

        <section aria-labelledby='games' className='plain'>
          <div className='section'>
            <SectionHead id='games' title='Games' link={{ href: '/experiments', label: `All ${games.length} games` }} />
          </div>
          <div className='tiles'>
            {games.slice(0, 6).map((g) => (
              <Tile key={g.id} item={g} />
            ))}
          </div>
        </section>

        <div className='halves'>
          <section aria-labelledby='podcasts' className='half plain'>
            <SectionHead id='podcasts' title='Podcasts' />
            {PODCASTS.map((p) => (
              <a key={p.href} href={p.href} target='_blank' rel='noopener noreferrer' className='podcast'>
                <span className='lift'>
                  <Cassette {...p} />
                </span>
                <span>
                  <strong>{p.show}</strong>
                  <span lang='zh-Hans'>{p.title}</span>
                </span>
              </a>
            ))}
          </section>
          <section aria-labelledby='friends' className='half friends'>
            <SectionHead id='friends' title='Friends' />
            <FriendsPile />
          </section>
        </div>
      </main>
      <Colophon />
    </>
  )
}
