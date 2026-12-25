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
