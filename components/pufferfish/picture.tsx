/** A 2560px render from the game, with a 1280px version for small screens. */
export function Picture({ name, alt, sizes, eager = false, className }: { name: string; alt: string; sizes: string; eager?: boolean; className?: string }) {
  const src = `/the-pufferfish/${name}`
  return (
    <img
      className={className}
      src={`${src}.webp`}
      srcSet={`${src}-small.webp 1280w, ${src}.webp 2560w`}
      sizes={sizes}
      width={2560}
      height={1440}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding='async'
      draggable={false}
    />
  )
}
