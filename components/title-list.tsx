import Link from 'next/link'

/** Titles with dates, linking to articles. */
export function TitleList({ items }: { items: { href: string; title: string; date: string }[] }) {
  return (
    <ul className='title-list'>
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} draggable={false}>
            <strong>{item.title}</strong>
            <time dateTime={item.date.replace(/\./g, '-')}>{item.date}</time>
          </Link>
        </li>
      ))}
    </ul>
  )
}
