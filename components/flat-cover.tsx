import cn from 'clsx'
import { coverMarkup, type CoverFace } from '@/lib/cover-markup'

const HINGE = '<rect x="6" width="1.2" height="300" fill="#000" opacity=".2"/><rect x="7.2" width="1.2" height="300" fill="#fff" opacity=".16"/>'

/** A post's cover seen straight on. The page must also render <CoverArtDefs>. */
export function FlatCover({ cover, foot = true, className }: { cover: CoverFace; foot?: boolean; className?: string }) {
  return (
    <svg
      viewBox='0 0 200 300'
      aria-hidden='true'
      className={cn('cv', className)}
      dangerouslySetInnerHTML={{ __html: coverMarkup(cover, { foot }) + HINGE }}
    />
  )
}
