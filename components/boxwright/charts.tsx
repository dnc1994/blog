'use client'

import { useState } from 'react'
import { LevelRow } from './board'
import { AIM, EXAMPLES, RUNS } from './data'
import { BUCKETS } from './level'
import styles from './boxwright.module.css'

/* ---------- Asked for vs got ---------- */

type Hover = { panel: 'pretrained' | 'rl'; row: number; col: number } | null

export function AimChart() {
  const [hover, setHover] = useState<Hover>(null)
  const L = 42
  const T = 6
  const S = 22
  const GAP = 8
  const width = L + 10 * S + GAP + S + 2
  const height = T + 10 * S + 34
  const pct = (v: number) => (v > 0 && v < 1 ? '<1%' : `${Math.round(v)}%`)
  const read = hover
    ? hover.col === 10
      ? `Asked for ${BUCKETS[hover.row]} moves: ${pct(AIM[hover.panel][hover.row][10])} could not be solved.`
      : `Asked for ${BUCKETS[hover.row]} moves: ${pct(AIM[hover.panel][hover.row][hover.col])} came back at ${BUCKETS[hover.col]}.`
    : 'Each row is one request; the stronger the colour, the more of its levels landed there. Point at or tap a cell to read it.'

  const panel = (key: 'pretrained' | 'rl', title: string, big: string) => (
    <div>
      <div className={styles.panelHead}>
        <span className={styles.big}>{big}</span>
        <span>
          on target
          <br />
          {title}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className={styles.chart} role='img' aria-label={`${title}: ${big} of samples land in the requested difficulty range`}>
        {AIM[key].map((row, r) => (
          <g key={r}>
            <text x={L - 6} y={T + r * S + S / 2 + 3} textAnchor='end' className={styles.tick}>
              {BUCKETS[r]}
            </text>
            {row.map((v, c) => {
              const x = L + c * S + (c === 10 ? GAP : 0)
              const on = hover?.panel === key && hover.row === r && hover.col === c
              return (
                <g key={c} onPointerEnter={() => setHover({ panel: key, row: r, col: c })} onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}>
                  <rect x={x} y={T + r * S} width={S} height={S} fill='transparent' />
                  <rect x={x + 1} y={T + r * S + 1} width={S - 2} height={S - 2} rx={2} className={styles.cellBase} />
                  {v > 0 && (
                    <rect
                      x={x + 1}
                      y={T + r * S + 1}
                      width={S - 2}
                      height={S - 2}
                      rx={2}
                      className={c === 10 ? styles.cellFail : styles.cell}
                      style={{ opacity: Math.min(1, 0.1 + 0.9 * Math.sqrt(v / 100)) }}
                    />
                  )}
                  {on && <rect x={x + 0.5} y={T + r * S + 0.5} width={S - 1} height={S - 1} rx={2.5} className={styles.cellRing} />}
                </g>
              )
            })}
          </g>
        ))}
        {[0, 5, 9].map((c) => (
          <text key={c} x={L + c * S + S / 2} y={T + 10 * S + 13} textAnchor='middle' className={styles.tick}>
            {BUCKETS[c]}
          </text>
        ))}
        <text x={L + 10.5 * S + GAP + 1} y={T + 10 * S + 13} textAnchor='end' dx={S / 2} className={styles.tick}>
          none
        </text>
        <text x={L + 5 * S} y={T + 10 * S + 28} textAnchor='middle' className={styles.axis}>
          moves the level actually takes
        </text>
      </svg>
    </div>
  )
  return (
    <>
      <div className={styles.two}>
        {panel('pretrained', 'pretrained', '39%')}
        {panel('rl', 'after RL (GRPO, KL + std-norm, 500 steps)', '91%')}
      </div>
      <p className={styles.readout} aria-live='polite'>
        {read}
      </p>
    </>
  )
}

/* ---------- The trade-off, linked to real samples ---------- */

const X0 = 30
const X1 = 100

function Scatter({
  title,
  sub,
  value,
  domain,
  ticks,
  real,
  realAbove,
  selected,
  onSelect,
}: {
  title: string
  sub: string
  value: (r: (typeof RUNS)[number]) => number
  domain: [number, number]
  ticks: number[]
  real: number
  realAbove?: boolean
  selected: number
  onSelect: (i: number) => void
}) {
  const [W, H, L, T, B, R] = [320, 214, 30, 10, 34, 12]
  const x = (v: number) => L + ((v - X0) / (X1 - X0)) * (W - L - R)
  const y = (v: number) => H - B - ((v - domain[0]) / (domain[1] - domain[0])) * (H - T - B)
  const order = RUNS.map((_, i) => i).sort((a, b) => Number(a === selected) - Number(b === selected))
  return (
    <div>
      <div className={styles.chartTitle}>{title}</div>
      <div className={styles.chartSub}>{sub}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role='img' aria-label={`${title}. ${sub}. Values are in the table below.`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className={styles.grid} />
            <text x={L - 6} y={y(t) + 3} textAnchor='end' className={styles.tick}>
              {domain[1] <= 1.1 ? t.toFixed(2) : t}
            </text>
          </g>
        ))}
        {[40, 60, 80, 100].map((t) => (
          <text key={t} x={x(t)} y={H - B + 15} textAnchor='middle' className={styles.tick}>
            {t}%
          </text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor='middle' className={styles.axis}>
          samples on target
        </text>
        <line x1={L} x2={W - R} y1={y(real)} y2={y(real)} className={styles.reference} />
        <text x={W - R} y={y(real) + (realAbove ? -5 : 12)} textAnchor='end' className={styles.tick}>
          real Boxoban
        </text>
        {order.map((i) => {
          const r = RUNS[i]
          const [px, py] = [x(r.onTarget), y(value(r))]
          return (
            <g key={r.id} className={styles.point} onClick={() => onSelect(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && onSelect(i)}>
              <circle cx={px} cy={py} r={10} fill='transparent' />
              {i === selected && <circle cx={px} cy={py} r={9} className={i ? styles.haloRl : styles.haloPre} />}
              <circle cx={px} cy={py} r={5} className={i ? styles.dotRl : styles.dotPre} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function TradeoffExplorer() {
  const [selected, setSelected] = useState(4)
  const run = RUNS[selected]
  return (
    <>
      <div className={styles.two}>
        <Scatter
          title='Levels get easier to spot'
          sub='Style score: 0.5 passes for Boxoban, 1.0 never does'
          value={(r) => r.style}
          domain={[0.4, 1.04]}
          ticks={[0.5, 0.75, 1]}
          real={0.49}
          realAbove
          selected={selected}
          onSelect={setSelected}
        />
        <Scatter
          title='Levels get more alike'
          sub='Variety: tiles that differ from the nearest other level'
          value={(r) => r.variety}
          domain={[0, 24]}
          ticks={[0, 10, 20]}
          real={20}
          selected={selected}
          onSelect={setSelected}
        />
      </div>
      <div className={styles.tableWrap}>
        <table className={styles.runs}>
          <thead>
            <tr>
              <th>Model</th>
              <th>On target</th>
              <th>Style</th>
              <th>Variety</th>
            </tr>
          </thead>
          <tbody>
            {RUNS.map((r, i) => (
              <tr key={r.id} data-on={i === selected || undefined} onClick={() => setSelected(i)}>
                <td>
                  <button type='button' aria-pressed={i === selected}>
                    <span className={i ? styles.keyRl : styles.keyPre} />
                    {r.name}
                    {r.steps && <span className={styles.steps}> {r.steps} steps</span>}
                  </button>
                </td>
                <td>{Math.round(r.onTarget)}%</td>
                <td>{r.style.toFixed(2)}</td>
                <td>{r.variety}</td>
              </tr>
            ))}
            <tr className={styles.realRow}>
              <td>Real Boxoban</td>
              <td>–</td>
              <td>0.49</td>
              <td>20</td>
            </tr>
          </tbody>
        </table>
      </div>
      <LevelRow title={run.name} note='asked for 35–38 moves' levels={EXAMPLES[run.id]} />
    </>
  )
}

/* ---------- Break-even ---------- */

const TRAIN = 256_000
const RETRY = 2.82
const RL = 1.11
const LINES = [
  { id: 'retry', name: 'Retry', f: (n: number) => RETRY * n },
  { id: 'checked', name: 'RL, check every level', f: (n: number) => TRAIN + RL * n },
  { id: 'blind', name: "RL, don't check", f: () => TRAIN },
] as const

function BreakEvenPlot({
  at,
  setAt,
  size: [W, H, L, T, B, R],
  xStep,
  named,
}: {
  at: number | null
  setAt: (n: number | null) => void
  /** width, height, then left, top, bottom and right margins */
  size: [number, number, number, number, number, number]
  xStep: number
  /** label the lines at their ends (otherwise the key above the chart names them) */
  named?: boolean
}) {
  const [MX, MY] = [250_000, 720_000]
  const x = (n: number) => L + (n / MX) * (W - L - R)
  const y = (v: number) => H - B - (v / MY) * (H - T - B)
  const k = (n: number) => `${Math.round(n / 1000)}k`
  const xTicks = Array.from({ length: Math.floor(MX / xStep) + 1 }, (_, i) => i * xStep)
  const cross = [
    { n: TRAIN / RETRY, v: TRAIN, label: '~90k levels', dx: 9, dy: 18, anchor: 'start' as const },
    { n: TRAIN / (RETRY - RL), v: (RETRY * TRAIN) / (RETRY - RL), label: '~150k levels', dx: -8, dy: -9, anchor: 'end' as const },
  ]
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={styles.chart}
      role='img'
      aria-label='Retrying costs 2.82 checks per level. RL starts at 256,000 checks and breaks even after about 90,000 levels unchecked, or 150,000 levels if every level is checked.'
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        const n = ((((e.clientX - box.left) / box.width) * W - L) / (W - L - R)) * MX
        setAt(n >= 0 && n <= MX ? Math.round(n / 5000) * 5000 : null)
      }}
      onPointerLeave={() => setAt(null)}
    >
      {[0, 200_000, 400_000, 600_000].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className={styles.grid} />
          <text x={L - 7} y={y(v) + 4} textAnchor='end' className={styles.tickLg}>
            {v ? k(v) : 0}
          </text>
        </g>
      ))}
      {xTicks.map((n) => (
        <text key={n} x={x(n)} y={H - B + 18} textAnchor='middle' className={styles.tickLg}>
          {n ? k(n) : 0}
        </text>
      ))}
      <text x={(L + W - R) / 2} y={H - 3} textAnchor='middle' className={styles.axisLg}>
        levels generated
      </text>
      {LINES.map((l) => (
        <g key={l.id}>
          <line x1={x(0)} y1={y(l.f(0))} x2={x(MX)} y2={y(l.f(MX))} className={styles[`line_${l.id}`]} />
          {named && (
            <text x={x(MX) + 8} y={y(l.f(MX)) + 4} className={styles.endLabel}>
              {l.name}
            </text>
          )}
        </g>
      ))}
      {cross.map((c) => (
        <g key={c.label}>
          <circle cx={x(c.n)} cy={y(c.v)} r={5} className={styles.cross} />
          <text x={x(c.n) + c.dx} y={y(c.v) + c.dy} textAnchor={c.anchor} className={styles.crossLabel}>
            {c.label}
          </text>
        </g>
      ))}
      {at !== null && <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} className={styles.crosshair} />}
    </svg>
  )
}

export function BreakEven() {
  const [at, setAt] = useState<number | null>(null)
  const k = (n: number) => `${Math.round(n / 1000)}k`
  return (
    <>
      <div className={styles.chartTitle}>RL pays for its training checks after 90,000 to 150,000 levels</div>
      <div className={styles.chartSub}>Total solver checks, including the 256,000 used in training</div>
      <div className={styles.lineKeys}>
        {LINES.map((l) => (
          <span key={l.id}>
            <svg viewBox='0 0 22 8' aria-hidden='true'>
              <line x1={2} x2={20} y1={4} y2={4} className={styles[`line_${l.id}`]} />
            </svg>
            {l.name}
          </span>
        ))}
      </div>
      <div className={styles.wide}>
        <BreakEvenPlot at={at} setAt={setAt} size={[660, 300, 46, 14, 40, 142]} xStep={50_000} named />
      </div>
      <div className={styles.narrow}>
        <BreakEvenPlot at={at} setAt={setAt} size={[350, 260, 40, 10, 38, 14]} xStep={100_000} />
      </div>
      <p className={styles.readout} aria-live='polite'>
        {at === null
          ? 'Counts solver checks only; GPU time is left out.'
          : `At ${k(at)} levels: retry ${k(LINES[0].f(at))} checks · RL checked ${k(LINES[1].f(at))} · RL unchecked ${k(TRAIN)}.`}
      </p>
    </>
  )
}
