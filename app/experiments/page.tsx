import Link from 'next/link'
import { KINDS, byKind, experiments, type Experiment } from './data'

export const metadata = {
  title: 'Experiments',
  description: 'Games, side projects and fiction. None of it too serious.',
}

const titleClass = 'font-display text-xl leading-7 text-rurikon-600'

function Title({ item }: { item: Experiment }) {
  if (!item.url) return <span className={titleClass}>{item.name}</span>
  return (
    <Link
      href={item.url}
      target='_blank'
      rel='noopener noreferrer'
      draggable={false}
      className={`${titleClass} hover:text-rurikon-accent transition-colors`}
    >
      {item.name}
    </Link>
  )
}

function Meta({ item }: { item: Experiment }) {
  return (
    <>
      {item.meta && <span className='font-mono text-xs text-rurikon-300'>{item.meta}</span>}
      {!item.url && <span className='font-mono text-xs text-rurikon-signal'>soon</span>}
    </>
  )
}

export default function ExperimentsPage() {
  return (
    <div>
      <p className='font-mono text-xs sm:text-[13px] tracking-[0.24em] text-rurikon-signal'>
        $ LS ~/EXPERIMENTS/
      </p>
      <h1 className='mt-3 font-display font-bold text-5xl sm:text-6xl tracking-[-0.03em] text-rurikon-600'>
        Experiments
      </h1>
      <p className='mt-4 text-rurikon-400'>
        Games, side projects and fiction. None of it too serious.
      </p>
      <nav aria-label='Kinds' className='mt-5 mb-12 flex flex-wrap gap-x-6 gap-y-1 font-mono text-[13px]'>
        {KINDS.map((k) => (
          <a key={k.kind} href={`#${k.kind}`} className='text-rurikon-accent hover:text-rurikon-800 transition-colors'>
            {k.dir} <span className='text-rurikon-300 tabular-nums'>{byKind(k.kind).length}</span>
          </a>
        ))}
      </nav>

      {KINDS.map((k) => {
        const items = byKind(k.kind)
        if (items.length === 0) return null
        return (
          <section key={k.kind} aria-labelledby={k.kind} className='mb-14 scroll-mt-6'>
            <h2 id={k.kind} className='font-mono text-[13px] font-medium tracking-[0.14em] text-rurikon-300'>
              $ ls ~/experiments/{k.dir}
            </h2>
            <p className='mt-2 mb-4 text-rurikon-400'>
              <span className='font-display text-rurikon-600'>{k.label}.</span> {k.blurb}
            </p>

            {k.kind === 'play' ? (
              // Games get cards: the logo is the hook.
              <ul className='grid gap-3 sm:grid-cols-2'>
                {items.map((item) => {
                  const Logo = item.logo
                  return (
                    <li key={item.id} className='p-5 border border-rurikon-border hover:border-rurikon-accent transition-colors'>
                      {Logo && <Logo className='h-9 w-9 mb-3 opacity-90' />}
                      <div className='flex flex-wrap items-baseline gap-x-2.5'>
                        <Title item={item} />
                        <Meta item={item} />
                      </div>
                      <p className='mt-1.5 text-[0.95rem] leading-relaxed text-rurikon-400'>{item.description}</p>
                    </li>
                  )
                })}
              </ul>
            ) : k.kind === 'fiction' ? (
              // Stories read as a table of contents: title first, no logo.
              <ul className='border-t border-rurikon-border divide-y divide-rurikon-border'>
                {items.map((item) => (
                  <li key={item.id} className='py-5'>
                    <div className='flex flex-wrap items-baseline gap-x-2.5'>
                      <Title item={item} />
                      <Meta item={item} />
                    </div>
                    <p className='mt-1.5 italic text-rurikon-400'>{item.description}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className='border-t border-rurikon-border divide-y divide-rurikon-border'>
                {items.map((item) => {
                  const Logo = item.logo
                  return (
                    <li key={item.id} className='py-5'>
                      <div className='flex flex-wrap items-center gap-2.5'>
                        {Logo && <Logo className='h-6 w-6 shrink-0 opacity-90' />}
                        <Title item={item} />
                        <Meta item={item} />
                      </div>
                      <p className='mt-1.5 text-rurikon-400'>{item.description}</p>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}

      <p className='font-mono text-xs text-rurikon-300'>-- {experiments.length} experiments --</p>
    </div>
  )
}
