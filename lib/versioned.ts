import { createHash } from 'crypto'

/** Adds a stamp of what the file is drawn from, so browsers can keep it for as long as it stays the same. */
export const versioned = (path: string, content: string) => `${path}?v=${createHash('sha256').update(content).digest('hex').slice(0, 8)}`
