import { PlainPage } from '@/components/plain-page'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PlainPage title='Hyperbola' note='Archive of my discontinued podcast.'>
      {children}
    </PlainPage>
  )
}
