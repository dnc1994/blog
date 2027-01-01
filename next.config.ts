import withMDX from '@next/mdx'
import { NextConfig } from 'next'

export default withMDX({ options: { remarkPlugins: ['remark-gfm'], rehypePlugins: ['rehype-slug'] } })({
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  output: 'export',
  distDir: 'dist',
  // Used at build time only (lib/picture.ts, mdx-components.tsx); avoids bundling Shiki grammars and .wasm files
  serverExternalPackages: ['harfbuzzjs', 'fontverter', 'shiki'],
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    webpackBuildWorker: true,
    parallelServerCompiles: true,
    parallelServerBuildTraces: true,
  },
  images: {
    contentDispositionType: 'inline',
    contentSecurityPolicy: "default-src 'self'; img-src 'self' https://r2.linghao.io; script-src 'none'; sandbox;",
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'r2.linghao.io',
        port: '',
        pathname: '/**',
      },
    ],
  },
} satisfies NextConfig)

