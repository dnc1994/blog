'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeToggle from '@/components/theme-toggle'

const items = [
  { href: '/', label: 'about' },
  { href: '/posts', label: 'posts' },
  { href: '/experiments', label: 'experiments' },
  { href: '/lists', label: 'curation' },
]

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(href + '/')
}

/**
 * Sits on top of whatever header the page draws, and takes its text colour.
 * Its links load on hover or tap only: the home page and /posts are heavy to fetch from every page.
 */
export default function Navbar() {
  const pathname = usePathname()
  return (
    <div className='nav gutter'>
      <Link href='/' prefetch={false} className='nav-brand' draggable={false} aria-label='linghao.io'>
        <span aria-hidden='true' className='nav-dot' />
        <span className='nav-name'>linghao.io</span>
      </Link>
      <div className='nav-side'>
        <nav aria-label='Main'>
          <ul className='nav-links'>
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  prefetch={false}
                  draggable={false}
                  aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                  className='nav-link'
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div id='music-player-slot' className='hidden md:flex md:empty:hidden' />
        <ThemeToggle />
      </div>
    </div>
  )
}
