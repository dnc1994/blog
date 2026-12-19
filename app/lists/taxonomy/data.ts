export interface TaxonomyResource {
  id: string
  name: string
  description: string
  url: string
}

export const resources: TaxonomyResource[] = [
  {
    id: 'component-gallery',
    name: 'The Component Gallery',
    description: 'Iain Bean’s reference of interface components as named across real design systems: 60 components, 95 systems, and over 2,600 examples, from accordions and carousels to tree views and tabs.',
    url: 'https://component.gallery/',
  },
  {
    id: 'domain-maps',
    name: 'Domain Maps',
    description: 'Vocabulary maps for creative fields, meant to sharpen how you prompt AI: typography, UI components, motion, 3D, sound, game design, data visualization, cooking, fashion, and more.',
    url: 'https://domainmaps.co/',
  },
]
