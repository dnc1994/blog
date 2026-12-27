import { PlainPage } from '@/components/plain-page'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PlainPage title='The best things' note='A list of the best things.'>
      {children}
    </PlainPage>
  )
}
