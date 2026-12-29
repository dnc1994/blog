import type { Metadata, Viewport } from 'next'

import cn from 'clsx'
import localFont from 'next/font/local'
import 'katex/dist/katex.min.css'

import SiteFooter from '@/components/site-footer'
import ShellMount from '@/components/shell/shell-mount'
import { ViewTransition } from '@/components/view-transition'
import './globals.css'
const sans = localFont({
  src: './_fonts/SchibstedGroteskVariable.woff2',
  style: 'normal',
  weight: '400 900',
  preload: true,
  variable: '--sans',
})
// On its own so that only pages with italics download it
const sansItalic = localFont({
  src: './_fonts/SchibstedGroteskItalicVariable.woff2',
  style: 'italic',
  weight: '400 900',
  preload: false,
  variable: '--sans-italic',
})
// Basic characters only, without ligatures: a third of the size. Rebuild command in docs/visual-style.md
const mono = localFont({
  src: './_fonts/JetBrainsMonoBasic.woff2',
  weight: '100 800',
  preload: true,
  variable: '--mono',
})
const monoCode = localFont({
  src: './_fonts/JetBrainsMonoVariable.woff2',
  weight: '100 800',
  preload: false,
  variable: '--mono-code',
})
// Only the characters used in titles; see scripts/title-font.mjs
const titleCjk = localFont({
  src: './_fonts/NotoSansSCTitles.woff2',
  weight: '700 900',
  preload: false,
  adjustFontFallback: false,
  variable: '--title-cjk',
})
export const metadata: Metadata = {
  metadataBase: new URL('https://linghao.io'),
  title: {
    template: '%s - Linghao Zhang',
    default: 'Linghao Zhang',
  },
  description: 'A blog by Linghao Zhang.',
  openGraph: {
    title: 'Linghao Zhang',
    description: 'A blog by Linghao Zhang.',
    url: 'https://linghao.io',
    siteName: 'Linghao Zhang',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: 'https://linghao.io/icon.png',
        width: 512,
        height: 512,
        alt: 'Linghao Zhang',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Linghao Zhang',
    description: 'A blog by Linghao Zhang.',
    images: ['https://linghao.io/icon.png'],
  },
}
export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#080B0B' },
    { media: '(prefers-color-scheme: dark)', color: '#080B0B' },
  ],
}
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const noFlashScript = `document.documentElement.classList.add('js');try{var t=localStorage.getItem('theme')||'dark';document.documentElement.classList.toggle('theme-dark',t==='dark');document.documentElement.classList.toggle('theme-light',t==='light')}catch(e){}`

  return (
    // The font variables must sit on <html>: Tailwind's --font-* theme tokens are
    // resolved on :root, so on <body> they'd be undefined there and font-mono would silently fall back to the sans font.
    <html
      lang='en'
      className={cn(
        sans.variable,
        sansItalic.variable,
        mono.variable,
        monoCode.variable,
        titleCjk.variable,
        'overflow-x-hidden touch-manipulation'
      )}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body className='antialiased'>
        <ViewTransition>{children}</ViewTransition>
        <SiteFooter />
        <ShellMount />
        <script defer src="https://cloud.umami.is/script.js" data-website-id="123a4517-a917-4944-83b4-670d2a832ada"></script>
      </body>
    </html>
  )
}
