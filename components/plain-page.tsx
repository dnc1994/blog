import type { ReactNode } from 'react'
import cn from 'clsx'
import { PageHeader } from './page-header'

/** Frame for the smaller pages: the shared header, then a single column of text. */
export function PlainPage({ title, note, wide = false, children }: { title: string; note?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <>
      <PageHeader title={title} note={note} />
      <main className={cn('gutter plain-page', wide && 'plain-page-wide')}>
        <div className='prose'>{children}</div>
      </main>
    </>
  )
}
