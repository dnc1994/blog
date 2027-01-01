/* Pictures, chat quotes and the review page for /posts/the-pufferfish-is-there. */
import type { ReactNode } from 'react'
import cn from 'clsx'
import { Compare } from './compare'
import { LampRoad } from './lamp-road'
import { Picture } from './picture'
import styles from './pufferfish.module.css'

/** A picture across the whole page, straight under the article's header. */
export function Opening({ img, alt }: { img: string; alt: string }) {
  return (
    <div>
      <figure className={cn(styles.bleed, styles.opening)}>
        <Picture name={img} alt={alt} sizes='100vw' eager />
      </figure>
    </div>
  )
}

/** A stop on the walk: a picture across the page with its narration on a band of colour. */
export function Stop({ img, alt, tone, page = false, children }: {
  img: string
  alt: string
  tone: 'bell' | 'sea' | 'anna' | 'bridge' | 'duck' | 'kelp' | 'yun'
  /** The picture is a page of the game's book, shown whole. */
  page?: boolean
  children: ReactNode
}) {
  return (
    <section className={cn(styles.bleed, styles.stop, styles[tone], page && styles.page)}>
      {page ? (
        <img src={`/the-pufferfish/${img}.webp`} width={1690} height={1070} alt={alt} loading='lazy' decoding='async' draggable={false} />
      ) : (
        <Picture name={img} alt={alt} sizes='100vw' />
      )}
      <div className={styles.band}>{children}</div>
    </section>
  )
}

export function Shot({ img, alt, caption, width = 2560, height = 1440 }: { img: string; alt: string; caption?: string; width?: number; height?: number }) {
  return (
    <figure className={styles.shot}>
      <img src={`/the-pufferfish/${img}.webp`} width={width} height={height} alt={alt} loading='lazy' decoding='async' draggable={false} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}

/** A line from the chats. */
export function Say({ who = 'Me', children }: { who?: 'Me' | 'Claude'; children: ReactNode }) {
  return (
    <blockquote className={cn(styles.say, who === 'Claude' && styles.it)}>
      <cite>{who}</cite>
      <div>{children}</div>
    </blockquote>
  )
}

export function Spoken({ children }: { children: ReactNode }) {
  return <blockquote className={styles.spoken}>{children}</blockquote>
}

/** A screenshot of the page Claude made for reviewing every landmark. Phones get the page's own narrow layout. */
export function ReviewPage({ alt }: { alt: string }) {
  return (
    <figure className={cn(styles.bleed, styles.review)}>
      <picture>
        <source media='(max-width: 719px)' srcSet='/the-pufferfish/review-map-tall.webp' width={1290} height={3687} />
        <img src='/the-pufferfish/review-map.webp' width={2640} height={1748} alt={alt} loading='lazy' decoding='async' draggable={false} />
      </picture>
    </figure>
  )
}

export function Egg() {
  return (
    <figure className={styles.shot}>
      <Compare place='kelp' name='The Standing Kelp' start={35} />
      <figcaption>Drag to compare. The pod was only ever in the proposal.</figcaption>
    </figure>
  )
}

export { LampRoad }
