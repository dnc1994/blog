import { PlainPage } from '@/components/plain-page'
import { photos } from './data'
import GalleryGrid from './gallery-grid'

export const metadata = {
  title: 'Gallery',
  description: 'Amateur photography collection.',
}

export default function GalleryPage() {
  return (
    <PlainPage title='Gallery' note='A collection of amateur photography.' wide>
      <GalleryGrid photos={photos} />
    </PlainPage>
  )
}
