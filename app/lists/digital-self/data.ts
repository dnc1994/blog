export interface DigitalSelfResource {
  id: string
  name: string
  description: string
  url: string
}

export const resources: DigitalSelfResource[] = [
  {
    id: 'digital-hygiene',
    name: 'Digital Hygiene',
    description: 'Andrej Karpathy. A practical tour of privacy and security habits: password managers, hardware keys, disk encryption, per-merchant cards, virtual mail addresses, and DNS-level tracker blocking.',
    url: 'https://karpathy.bearblog.dev/digital-hygiene/',
  },
  {
    id: 'digital-security-checklist-for-the-age-of-ai',
    name: 'A Digital Security Checklist for the AI Age',
    description: 'Girish Gupta. A companion to Karpathy’s post: an action list for a world where AI scales up attacks, starting with locking down your email and ending with verifying urgent requests out of band.',
    url: 'https://girishgupta.com/beyond-the-parrot/20260810-digital-security-checklist-for-the-age-of-ai/',
  },
]
