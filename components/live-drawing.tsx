'use client'

/** Phones and tablets: they get <FlatPicture> instead, see app/theme.css. */
const TOUCH = '(pointer: coarse)'

/** Runs while the page is parsed, so the drawing is gone before it is laid out. */
const REMOVE = `<script>if(matchMedia("${TOUCH}").matches)document.currentScript.parentNode.textContent=""</script>`

/** SVG that only exists on computers. */
export function LiveDrawing({ html }: { html: string }) {
  const skip = typeof window !== 'undefined' && window.matchMedia(TOUCH).matches
  return <div className='live' suppressHydrationWarning dangerouslySetInnerHTML={{ __html: skip ? '' : html + REMOVE }} />
}
