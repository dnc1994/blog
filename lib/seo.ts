import { CARD, cardSrc } from '@/components/article-art'

export const SITE_URL = 'https://linghao.io'

/** Preview deploys serve their own images, so a shared preview link shows them too. */
const { CF_PAGES_BRANCH, CF_PAGES_URL } = process.env
const ASSET_URL = CF_PAGES_URL && CF_PAGES_BRANCH !== 'master' ? CF_PAGES_URL : SITE_URL

function toAbsoluteUrl(url: string) {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  return new URL(url, ASSET_URL).toString()
}

function getImageType(url: string) {
  const cleanUrl = url.split('?')[0].toLowerCase()
  if (cleanUrl.endsWith('.png')) return 'image/png'
  if (cleanUrl.endsWith('.jpg') || cleanUrl.endsWith('.jpeg')) return 'image/jpeg'
  if (cleanUrl.endsWith('.webp')) return 'image/webp'
  if (cleanUrl.endsWith('.gif')) return 'image/gif'
  return undefined
}

function resolveSocialImage(
  image: string,
  width: number = CARD.width,
  height: number = CARD.height,
) {
  const url = toAbsoluteUrl(image)
  return {
    url,
    secureUrl: url,
    type: getImageType(url),
    width,
    height,
    alt: 'Social card image',
  }
}

/** The picture for an article's shared links: its own `image` if set, otherwise its cover art and title. */
export const articleSocialImage = (slug: string, metadata: { image?: string; imageWidth?: number; imageHeight?: number }) =>
  metadata.image ? resolveSocialImage(metadata.image, metadata.imageWidth, metadata.imageHeight) : resolveSocialImage(cardSrc(slug))

const HREFLANG: Record<string, string> = { en: 'en', zh: 'zh-Hans' }

/**
 * Canonical URL plus hreflang links for an article. `group` is every article
 * sharing its translationId (including itself); pass [] when untranslated.
 */
export function resolveAlternates(
  section: string,
  slug: string,
  group: { slug: string; language?: string }[] = [],
) {
  const urlFor = (s: string) => `${SITE_URL}/${section}/${s}`
  const languages =
    group.length > 1
      ? Object.fromEntries(
          group.map((a) => [HREFLANG[a.language ?? 'en'] ?? a.language!, urlFor(a.slug)]),
        )
      : undefined
  return { canonical: urlFor(slug), languages }
}
