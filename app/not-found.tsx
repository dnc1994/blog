import Link from 'next/link'
import { PlainPage } from '@/components/plain-page'

export default function NotFound() {
  return (
    <PlainPage title='404' note='Address not mapped.'>
      <pre className='whitespace-pre-wrap'>
        {`Segmentation fault (core dumped)
> the page you're looking for was never written,
> or it was garbage-collected.`}
      </pre>
      <p className='mt-8 flex gap-6 font-semibold'>
        <Link href='/' className='ul'>Go home</Link>
        <Link href='/posts' className='ul'>See all posts</Link>
      </p>
    </PlainPage>
  )
}
