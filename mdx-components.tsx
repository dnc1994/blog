import type { MDXComponents } from 'mdx/types'
import type { FC, ReactNode } from 'react'
import { codeToHtml, createCssVariablesTheme } from 'shiki'
import Link from 'next/link'
import Image from 'next/image'

// @ts-ignore
import { InlineMath, BlockMath } from 'react-katex'

import { Card } from '@/components/tweet-card'
import { BlockSideTitle } from '@/components/block-sidetitle'

const cssVariablesTheme = createCssVariablesTheme({})

export const components: Record<
  string,
  (props: any) => ReactNode | Promise<ReactNode>
> = {
  h1: (props) => (
    <h1
      className='font-display text-3xl sm:text-4xl font-bold tracking-[-0.02em] mb-7 text-rurikon-600 text-balance'
      {...props}
    />
  ),
  h2: (props) => (
    <h2
      className='font-display text-2xl sm:text-[1.7rem] font-bold tracking-[-0.015em] leading-tight mt-14 mb-3 [&+*]:mt-3 text-rurikon-600 text-balance before:content-["##_"] before:font-mono before:text-[0.7em] before:font-normal before:text-rurikon-accent before:mr-2'
      {...props}
    />
  ),
  h3: (props) => (
    <h3
      className='font-display text-xl sm:text-[1.35rem] font-bold leading-snug mt-12 mb-3 [&+*]:mt-3 text-rurikon-600 text-balance before:content-["###_"] before:font-mono before:text-[0.7em] before:font-normal before:text-rurikon-accent before:mr-2'
      {...props}
    />
  ),
  h4: (props) => (
    <h4
      className='font-display font-bold mt-10 mb-3 [&+*]:mt-3 text-rurikon-600 text-balance'
      {...props}
    />
  ),
  ul: (props) => (
    <ul
      className='mt-7 list-disc list-outside marker:text-rurikon-200 pl-5 [li_&]:mt-0'
      {...props}
    />
  ),
  ol: (props) => (
    <ol
      className='mt-7 list-decimal list-outside marker:text-rurikon-200 pl-5 [li_&]:mt-0'
      {...props}
    />
  ),
  li: (props) => <li className='pl-1.5' {...props} />,
  a: ({ href, ...props }) => {
    return (
      <Link
        className='break-words decoration-from-font underline underline-offset-2 decoration-rurikon-200 hover:decoration-rurikon-accent hover:text-rurikon-accent focus:outline-none focus-visible:rounded-xs focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-opacity-50 focus-visible:ring-offset-2'
        href={href}
        draggable={false}
        {...(href?.startsWith('https://')
          ? {
              target: '_blank',
              rel: 'noopener noreferrer',
            }
          : {})}
        {...props}
      />
    )
  },
  strong: (props) => <strong className='font-bold text-rurikon-600' {...props} />,
  p: (props) => <p className='mt-7' {...props} />,
  blockquote: (props) => (
    <blockquote
      className='pl-6 -ml-6 sm:pl-10 sm:-ml-10 md:pl-14 md:-ml-14 text-rurikon-400'
      {...props}
    />
  ),
  pre: (props) => (
    <pre className='mt-7 whitespace-pre md:whitespace-pre-wrap' {...props} />
  ),
  code: async (props) => {
    const lang = props.className?.replace(/language-/, '') || 'plaintext'

    if (typeof props.children === 'string') {
      const code = await codeToHtml(props.children, {
        lang,
        theme: cssVariablesTheme,
        transformers: [
          {
            // Since we're using dangerouslySetInnerHTML, the code and pre
            // tags should be removed.
            pre: (hast) => {
              if (hast.children.length !== 1) {
                throw new Error('<pre>: Expected a single <code> child')
              }
              if (hast.children[0].type !== 'element') {
                throw new Error('<pre>: Expected a <code> child')
              }
              return hast.children[0]
            },
            postprocess(html) {
              return html.replace(/^<code>|<\/code>$/g, '')
            },
          },
        ],
      })

      return (
        <code
          className='inline shiki css-variables text-[0.805rem] sm:text-[13.8px] md:text-[0.92rem]'
          dangerouslySetInnerHTML={{ __html: code }}
        />
      )
    }

    return <code className='inline text-[0.88em] text-rurikon-accent bg-rurikon-50 border border-rurikon-border' {...props} />
  },
  Card,
  Image,
  img: async ({ src, alt, title }) => {
    let img: React.ReactNode

    if (src.startsWith('https://') || src.startsWith('http://')) {
      img = (
        <img
          className='mt-7 w-full'
          src={src}
          alt={alt}
          loading='lazy'
          decoding='async'
          draggable={false}
        />
      )
    } else {
      // For local images, keep them as regular img tags for now
      // since we're migrating and need to handle existing assets
      img = (
        <img
          className='mt-7 w-full'
          src={src}
          alt={alt}
          loading='lazy'
          decoding='async'
          draggable={false}
        />
      )
    }

    if (title) {
      return <BlockSideTitle title={title}>{img}</BlockSideTitle>
    }

    return img
  },
  table: (props) => (
    <div className='mt-7 overflow-x-auto'>
      <table className='w-full border-collapse max-sm:text-sm' {...props} />
    </div>
  ),
  thead: (props) => <thead {...props} />,
  tbody: (props) => <tbody {...props} />,
  tr: (props) => <tr className='border-b border-rurikon-border' {...props} />,
  th: (props) => (
    <th
      className='py-2 pr-3 last:pr-0 sm:pr-6 text-left font-semibold text-rurikon-600 whitespace-nowrap'
      {...props}
    />
  ),
  td: (props) => <td className='py-2 pr-3 last:pr-0 sm:pr-6' {...props} />,
  hr: (props) => <hr className='my-14 w-24 border-rurikon-200 border-dashed' {...props} />,
  BlockSideTitle,
  InlineMath,
  BlockMath,
}

export function useMDXComponents(inherited: MDXComponents): MDXComponents {
  return {
    ...inherited,
    ...(components as any),
  }
}

