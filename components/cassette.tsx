/** A cassette tape with the show's name on the label. */
export function Cassette({ show, side, colors }: { show: string; side: string; colors: { body: string; label: string; ink: string } }) {
  const reel = (x: number) => (
    <g key={x}>
      <circle cx={x} cy='62' r='13' fill='#100F0F' />
      <circle cx={x} cy='62' r='8.5' fill='#F2F0E5' />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <rect key={a} x={x - 1.5} y='52.5' width='3' height='5' fill='#100F0F' transform={`rotate(${a} ${x} 62)`} />
      ))}
    </g>
  )
  return (
    <svg viewBox='0 0 190 120' aria-hidden='true' className='block h-auto w-full'>
      <rect width='190' height='120' rx='8' fill={colors.body} />
      <rect x='13' y='11' width='164' height='78' rx='4' fill={colors.label} />
      <g className='tape-label' fill={colors.ink}>
        <text x='22' y='32' fontSize='17' letterSpacing='-.4'>{show}</text>
        <text x='168' y='32' fontSize='15' textAnchor='end'>{side}</text>
      </g>
      <rect x='42' y='43' width='106' height='38' rx='19' fill={colors.body} />
      {[64, 126].map(reel)}
      <path d='M40 120L47 99H143L150 120Z' fill='#100F0F' opacity='.28' />
    </svg>
  )
}
