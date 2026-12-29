const LINK = { target: '_blank', rel: 'noopener noreferrer', className: 'colophon-link' }

/** Credits, shown on the home page right above the site footer. */
export function Colophon() {
  return (
    <section aria-label='Colophon' className='terminal colophon gutter'>
      <p aria-hidden='true'>$ cat colophon.md</p>
      <p>
        Theseus theme designed and built with <a href='https://claude.ai/' {...LINK}>Claude</a>. Colors start from{' '}
        <a href='https://stephango.com/flexoki' {...LINK}>Flexoki</a> by Steph Ango.
      </p>
      <p>
        All content licensed under <a href='https://creativecommons.org/licenses/by-nc-nd/4.0/' {...LINK}>CC BY-NC-ND 4.0</a>{' '}
        unless specified otherwise.
      </p>
    </section>
  )
}
