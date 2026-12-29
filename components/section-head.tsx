import Link from 'next/link'

/** Heading shared by all sections: big title left, optional link right. */
export function SectionHead({ id, title, link }: { id: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className='section-head'>
      <h2 id={id}>{title}</h2>
      {link && (
        <Link href={link.href} className='ul' draggable={false}>
          {link.label}
        </Link>
      )}
    </div>
  )
}
