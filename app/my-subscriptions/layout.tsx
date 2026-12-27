import { PlainPage } from '@/components/plain-page'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PlainPage title='Subscriptions' note='What I read and listen to.'>
      {children}
    </PlainPage>
  )
}
