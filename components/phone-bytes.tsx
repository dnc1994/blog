import { versioned } from '@/lib/versioned'
import { byteText } from './byte-ground'
import { BytesFile } from './live-drawing'

/** The bytes behind a header on phones: real text, sharp at any size and a few KB for the whole site. The header's `-veil` picture lights it. */
export async function PhoneBytes() {
  return <BytesFile src={versioned('/pictures/live/bytes.txt', await byteText())} />
}
