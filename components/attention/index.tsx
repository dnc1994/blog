import type { ReactNode } from 'react'
import styles from './attention.module.css'

/*
 * Figures for /posts/beyond-the-heartbeat. Diagrams are SVG on a 712-unit
 * canvas and scroll sideways on phones; the rest is HTML and reflows.
 * Each part of the design keeps one colour (a "tone") in every figure.
 */

type Tone = 'gen' | 'steward' | 'state' | 'time' | 'explore' | 'user' | 'plain'

/** A labelled box. Solid boxes are the main parts; tinted ones are details. */
export function Box({ x, y, w, h, tone = 'plain', solid = false, n, size = solid ? 16 : 14, children }: {
  x: number; y: number; w: number; h: number; tone?: Tone; solid?: boolean
  /** Section number, shown in a badge */
  n?: number
  size?: number
  /** One string per line */
  children?: string | string[]
}) {
  const lines = children === undefined ? [] : [children].flat()
  const step = size * 1.25
  const top = y + h / 2 - ((lines.length - 1) * step) / 2 + size * 0.35
  return (
    <g className={styles[tone]}>
      <rect x={x} y={y} width={w} height={h} rx={2} className={solid ? styles.solid : styles.tint} />
      {n !== undefined && (
        <>
          <circle cx={x + 18} cy={y + 18} r={10} className={styles.badge} />
          <text x={x + 18} y={y + 22.5} textAnchor='middle' className={styles.badgeText}>{n}</text>
        </>
      )}
      {lines.map((line, i) => (
        <text key={line} x={x + w / 2} y={top + i * step} textAnchor='middle' fontSize={size} className={solid ? styles.on : styles.label}>{line}</text>
      ))}
    </g>
  )
}

export function Text({ x, y, strong, anchor = 'start', children }: { x: number; y: number; strong?: boolean; anchor?: 'start' | 'middle' | 'end'; children: ReactNode }) {
  return <text x={x} y={y} textAnchor={anchor} className={strong ? styles.strong : styles.note}>{children}</text>
}

function Figure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.title}>{title}</figcaption>
      {children}
    </figure>
  )
}

export function Diagram({ id, title, label, height, arrows = [], twoWay = [], under, children }: {
  id: string
  title: string
  label: string
  height: number
  arrows?: string[]
  twoWay?: string[]
  /** Drawn beneath the arrows: panels that arrows cross into */
  under?: ReactNode
  children: ReactNode
}) {
  const head = `url(#${id}-arrow)`
  return (
    <Figure title={title}>
      <div className={styles.scroll} tabIndex={0} role='group' aria-label={`${title} (diagram)`}>
        <svg viewBox={`0 0 712 ${height}`} className={styles.diagram} role='img' aria-label={label}>
          <defs>
            <marker id={`${id}-arrow`} viewBox='0 0 10 10' refX='9' refY='5' markerWidth='6' markerHeight='6' orient='auto-start-reverse'>
              <path d='M0 0L10 5L0 10z' className={styles.head} />
            </marker>
          </defs>
          {under}
          {arrows.map((d) => <path key={d} d={d} className={styles.line} markerEnd={head} />)}
          {twoWay.map((d) => <path key={d} d={d} className={styles.line} markerStart={head} markerEnd={head} />)}
          {children}
        </svg>
      </div>
    </Figure>
  )
}

export function PlumbingFigure() {
  return (
    <Diagram
      id='plumbing'
      title='How a heartbeat agent works'
      label='Events and timers wake a heartbeat run, which notices, judges and writes, then messages the user or stays silent.'
      height={144}
      arrows={['M140 32H180V60H226', 'M140 112H180V84H226', 'M496 72H556']}
    >
      <Box x={1} y={6} w={139} h={52}>Events</Box>
      <Box x={1} y={86} w={139} h={52}>Timers</Box>
      <Box x={228} y={16} w={268} h={112} tone='plain' solid size={18}>{['Heartbeat run', 'notices, judges, writes']}</Box>
      <Box x={558} y={40} w={153} h={64} tone='user' solid>User</Box>
    </Diagram>
  )
}

export function SplitFigure() {
  return (
    <Diagram
      id='split'
      title='A heartbeat agent and the proposed design'
      label='Top panel, a heartbeat agent: one run notices, judges and writes, then reaches the user. Bottom panel, the proposed design: watches, memory synthesis, a leftover sweep and domain specialists are generators that send proposals to the Attention Steward, which alone reaches the user.'
      height={436}
      under={
        <>
          <rect x={1} y={1} width={710} height={134} rx={2} className={styles.panel} />
          <rect x={1} y={155} width={710} height={280} rx={2} className={styles.panel} />
          <g className={styles.gen}><rect x={18} y={196} width={272} height={222} rx={2} className={styles.tint} /></g>
        </>
      }
      arrows={['M146 82H176', 'M304 82H334', 'M462 82H580', 'M290 307H388', 'M562 307H608']}
    >
      <Text x={18} y={28} strong>Heartbeat: one run does everything</Text>
      {['Notice', 'Judge', 'Write'].map((name, i) => <Box key={name} x={18 + i * 158} y={54} w={128} h={56} solid>{name}</Box>)}
      <Box x={582} y={54} w={112} h={56} tone='user' solid>User</Box>
      <Text x={18} y={182} strong>Proposed: noticing and deciding are separate</Text>
      <Text x={154} y={220} strong anchor='middle'>Generators</Text>
      {['Watches', 'Memory synthesis', 'Leftover sweep', 'Domain specialists'].map((name, i) => (
        <Box key={name} x={34} y={234 + i * 44} w={240} h={36} tone='gen' solid size={15}>{name}</Box>
      ))}
      <Text x={338} y={297} anchor='middle'>proposals</Text>
      <Box x={390} y={249} w={172} h={116} tone='steward' solid size={19}>{['Attention', 'Steward']}</Box>
      <Box x={610} y={279} w={84} h={56} tone='user' solid>User</Box>
    </Diagram>
  )
}

export function StewardFigure() {
  return (
    <Diagram
      id='steward'
      title='The Attention Steward and its execution environment'
      label='Proposals enter an inbox. Those a generator declares urgent go straight to the Attention Steward and the rest pass fast triage. The Steward runs inside an execution environment with subagents, code, a browser, connected apps, files and memory. It can message the user, change its own schedule, or update things silently.'
      height={336}
      under={<rect x={184} y={1} width={332} height={334} rx={2} className={styles.boundary} />}
      arrows={['M65 118V196', 'M130 90H204', 'M130 226H160V126H204', 'M516 76H552', 'M516 168H552', 'M516 260H552']}
      twoWay={['M350 148V180']}
    >
      <Box x={1} y={62} w={129} h={56} tone='gen' solid>Inbox</Box>
      <Box x={1} y={198} w={129} h={56} tone='gen'>Fast triage</Box>
      <Text x={157} y={82} anchor='middle'>urgent</Text>
      <Text x={350} y={28} strong anchor='middle'>Execution environment</Text>
      <Box x={206} y={46} w={288} h={102} tone='steward' solid size={20}>{['Attention', 'Steward']}</Box>
      {['Subagents', 'Code', 'Browser', 'Connected apps', 'Files', 'Memory'].map((name, i) => (
        <Box key={name} x={206 + (i % 2) * 148} y={182 + Math.floor(i / 2) * 48} w={140} h={40}>{name}</Box>
      ))}
      <Box x={554} y={44} w={157} h={64} tone='user' solid size={15}>Message the user</Box>
      <Box x={554} y={136} w={157} h={64} tone='time' solid size={15}>{['Change its', 'own schedule']}</Box>
      <Box x={554} y={228} w={157} h={64} tone='state' solid size={15}>Update silently</Box>
    </Diagram>
  )
}

/** A tinted panel with a numbered or plain title */
function Panel({ x, y, w, h, tone, n, title }: { x: number; y: number; w: number; h: number; tone: Tone; n?: number; title: string }) {
  return (
    <g className={styles[tone]}>
      <rect x={x} y={y} width={w} height={h} rx={2} className={styles.tint} />
      {n !== undefined && (
        <>
          <circle cx={x + 24} cy={y + 23} r={10} className={styles.badge} />
          <text x={x + 24} y={y + 27.5} textAnchor='middle' className={styles.badgeText}>{n}</text>
        </>
      )}
      <text x={x + (n === undefined ? 15 : 42)} y={y + 28} className={styles.strong}>{title}</text>
    </g>
  )
}

export function ArchitectureFigure() {
  return (
    <Diagram
      id='architecture'
      title='The full architecture'
      label='1, generators send proposals to an inbox. Most pass fast triage, and urgent ones go straight to 2, the Attention Steward. Memory informs the Steward and tells generators what to look for; it holds 3, the attention state, along with facts, preferences and the Steward’s notes. Part of the attention state is 5, the maturity of each category, which decides how much to explore. The Steward’s actions leave through an outbox: messages to the user, silent updates to memory, and changes to 4, the scheduler, which sends due reminders to the inbox and sets the pace of the generators. Everything the user does is captured in an interaction history and synthesized into memory.'
      height={744}
      under={
        <>
          <Panel x={1} y={1} w={710} h={106} tone='gen' n={1} title='Generators' />
          <Panel x={1} y={160} w={219} h={334} tone='state' title='Memory' />
          <Panel x={1} y={646} w={710} h={96} tone='plain' title='Interaction history' />
        </>
      }
      arrows={[
        'M110 160V109', 'M386 107V158', 'M386 208V234', 'M386 280V310', 'M494 196H524V358H496',
        'M220 358H276', 'M386 404V440', 'M278 468H222', 'M494 468H640V406', 'M610 312V172H496', 'M684 312V109',
        'M386 494V544', 'M386 598V644', 'M110 646V496',
      ]}
    >
      {['Watches', 'Memory synthesis', 'Leftover sweep', 'Domain specialists'].map((name, i) => (
        <Box key={name} x={16 + i * 172} y={48} w={164} h={44} tone='gen' solid size={15}>{name}</Box>
      ))}
      <Text x={120} y={139}>what to look for</Text>
      <Text x={396} y={139}>proposals</Text>
      <Text x={676} y={139} anchor='end'>pace</Text>
      <Box x={16} y={200} w={189} h={144} tone='state' solid n={3} />
      <Text x={120} y={246} strong anchor='middle'>Attention state</Text>
      <Box x={28} y={276} w={165} h={56} tone='explore' solid n={5} size={14}>{['Category', 'maturity']}</Box>
      <Box x={16} y={356} w={189} h={40}>Facts, preferences</Box>
      <Box x={16} y={408} w={189} h={40}>Steward’s notes</Box>
      <Box x={278} y={160} w={216} h={48} tone='gen' solid>Inbox</Box>
      <Box x={278} y={236} w={216} h={44}>Fast triage</Box>
      <Box x={278} y={312} w={216} h={92} tone='steward' solid n={2} size={20}>{['Attention', 'Steward']}</Box>
      <Box x={570} y={312} w={141} h={92} tone='time' solid n={4}>Scheduler</Box>
      <Box x={278} y={442} w={216} h={52}>Outbox</Box>
      <Box x={278} y={546} w={216} h={52} tone='user' solid size={17}>User</Box>
      <Text x={531} y={294}>urgent</Text>
      <Text x={603} y={214} anchor='end'>due</Text>
      <Text x={603} y={230} anchor='end'>reminders</Text>
      <Text x={249} y={350} anchor='middle'>informs</Text>
      <Text x={249} y={460} anchor='middle'>silent</Text>
      <Text x={249} y={484} anchor='middle'>updates</Text>
      <Text x={567} y={460} anchor='middle'>schedule changes</Text>
      <Text x={396} y={525}>messages</Text>
      <Text x={396} y={626}>everything is captured</Text>
      <Text x={120} y={575}>synthesized</Text>
      {['Chats and replies', 'Reactions', 'Implicit signals'].map((name, i) => (
        <Box key={name} x={16 + i * 231} y={688} w={218} h={40}>{name}</Box>
      ))}
    </Diagram>
  )
}

const VIEWS: { event: string; general: string; attention: string; move: string }[] = [
  {
    event: 'An article argues against strict training plans',
    general: 'They read a lot about running.',
    attention: 'They are torn between two plans and about to pick the strict one.',
    move: 'Send it now',
  },
  {
    event: 'The lease renewal is due in three weeks',
    general: 'It matters and has a deadline.',
    attention: 'They keep reopening the email, so they know. They are stuck on the rent.',
    move: 'Skip the reminder, compare nearby rents',
  },
  {
    event: 'A plumber they have never used emails a quote',
    general: 'The sender is new.',
    attention: 'They keep checking for it, and can’t plan the week without it.',
    move: 'Send it now',
  },
  {
    event: 'Flights to Lisbon get cheaper',
    general: 'They searched for this trip for months.',
    attention: 'They haven’t looked or asked since a friend pulled out.',
    move: 'Drop it',
  },
]

export function MemoryFigure() {
  return (
    <Figure title='What the attention state adds'>
      <div className={styles.viewHead} aria-hidden='true'><span>What comes in</span><span>General view</span><span>Attention state</span><span>Decision</span></div>
      <ul className={styles.views}>
        {VIEWS.map(({ event, general, attention, move }) => (
          <li key={event}>
            <b>{event}</b>
            <div><small>General view</small>{general}</div>
            <div className={styles.state}><small>Attention state</small>{attention}</div>
            <div className={styles.steward}><small>Decision</small><strong>{move}</strong></div>
          </li>
        ))}
      </ul>
    </Figure>
  )
}

/** Hours after 8 am on the schedule's axis */
const X = (hour: number) => 192 + (hour - 8) * 32

function Dot({ hour, y, off }: { hour: number; y: number; off?: boolean }) {
  return <circle cx={X(hour)} cy={y} r={off ? 7 : 8} className={off ? styles.dotOff : styles.dot} />
}

export function ScheduleFigure() {
  const lanes = ['Regular review', 'Exact time', 'Conditional time', 'When it happens', 'Changing pace', 'Quiet time']
  const Y = (lane: number) => 56 + lane * 50
  const checks = [8, 9, 10, 11, 12, 13, 14, 14.18, 14.36, 14.54, 14.72]
  return (
    <Diagram
      id='schedule'
      title='The Steward’s schedule for one Saturday'
      label='Six kinds of entry between 8 am and midnight. Regular reviews at 9 am, noon and 9 pm. An exact time, 5:30 pm, for the note about the knee. A reminder at 8 pm, cancelled at 2:43 pm when the confirmation arrived. Waiting from 9 am for the plumber’s quote, which came at 4:10 pm. Checks of the race site every hour, then every few minutes from 2 pm until they signed up. Quiet time from 6 to 7:30 pm during the run.'
      height={338}
      under={
        <>
          {lanes.map((name, i) => i % 2 === 0 && <rect key={name} x={0} y={Y(i) - 25} width={712} height={50} className={styles.lane} />)}
          <g className={styles.user}><rect x={X(18)} y={31} width={X(19.5) - X(18)} height={300} className={styles.band} /></g>
        </>
      }
    >
      {([[8, '8 am'], [12, 'noon'], [16, '4 pm'], [20, '8 pm'], [24, 'midnight']] as const).map(([hour, name]) => (
        <Text key={name} x={hour === 24 ? 710 : X(hour)} y={16} anchor={hour === 24 ? 'end' : 'middle'}>{name}</Text>
      ))}
      {lanes.map((name, i) => <Text key={name} x={10} y={Y(i) + 5} strong>{name}</Text>)}
      <g className={styles.time}>
        <Dot hour={9} y={Y(0)} /><Dot hour={12} y={Y(0)} /><Dot hour={21} y={Y(0)} />
        <Dot hour={17.5} y={Y(1)} />
        <path d={`M${X(14.1)} ${Y(2)}H${X(14.72)}`} className={styles.wait} />
        <path d={`M${X(14.72)} ${Y(2)}H${X(20) - 8}`} className={styles.waitOff} />
        <path d={`M${X(14.72) - 5} ${Y(2) - 5}l10 10m0 -10l-10 10`} className={styles.cross} />
        <Dot hour={20} y={Y(2)} off />
        <path d={`M${X(9)} ${Y(3)}H${X(16.17)}`} className={styles.wait} />
        <Dot hour={16.17} y={Y(3)} />
        {checks.map((hour) => <rect key={hour} x={X(hour) - 1.5} y={Y(4) - 9} width={3} height={18} className={styles.tick} />)}
      </g>
      <Text x={X(17.5) - 16} y={Y(1) + 5} anchor='end'>knee note, before the run</Text>
      <Text x={X(14.1) - 10} y={Y(2) + 5} anchor='end'>confirmation arrives</Text>
      <Text x={X(20) + 14} y={Y(2) + 5}>reminder off</Text>
      <Text x={X(19.5) + 10} y={Y(3) + 5}>plumber&apos;s quote</Text>
      <Text x={X(19.5) + 10} y={Y(4) + 5}>race website</Text>
      <Text x={X(19.5) + 10} y={Y(5) + 5}>out running</Text>
    </Diagram>
  )
}

const STAGES: { name: string; does: string; categories: string[] }[] = [
  { name: 'Cold start', does: 'Try a few things', categories: ['Gear deals', 'Local events'] },
  { name: 'Calibrating', does: 'Predict, then compare', categories: ['Home', 'Money', 'Travel'] },
  { name: 'Mature', does: 'Act on what it knows', categories: ['Training', 'Calendar clashes'] },
]

export function MaturityFigure() {
  return (
    <Diagram
      id='maturity'
      title='How well the Steward knows one user, by category'
      label='Each category moves from cold start to calibrating to mature, and goes back to calibrating when life changes. For this user, gear deals and local events are at cold start, home, money and travel are calibrating, with travel recently back from mature, and training and calendar clashes are mature.'
      height={326}
      arrows={['M190 74H259', 'M451 58H520', 'M522 92H453']}
    >
      <Text x={225} y={64} anchor='middle'>reactions</Text>
      <Text x={486} y={48} anchor='middle'>accurate</Text>
      <Text x={487} y={112} anchor='middle'>life</Text>
      <Text x={487} y={128} anchor='middle'>changes</Text>
      {STAGES.map(({ name, does, categories }, i) => (
        <g key={name} className={styles[`stage${i}`]}>
          <Box x={i * 261 + (i === 0 ? 1 : 0)} y={28} w={189} h={92} tone='explore' solid size={18}>{name}</Box>
          <Text x={i * 261 + 95} y={150} strong anchor='middle'>{does}</Text>
          {categories.map((c, k) => (
            <Box key={c} x={i * 261 + 1} y={170 + k * 52} w={188} h={42} tone='explore'>{c === 'Travel' ? '← Travel' : c}</Box>
          ))}
        </g>
      ))}
    </Diagram>
  )
}

/** A mocked-up text file: "# " lines are headings, "- " and "key: " lines hang. */
export function File({ name, tone = 'plain', children }: { name: string; tone?: Tone; children: string }) {
  return (
    <figure className={`${styles.file} ${styles[tone]}`}>
      <figcaption>{name}</figcaption>
      <div>
        {children.trim().split('\n').map((line, i) => {
          if (!line) return <br key={i} />
          if (line.startsWith('# ')) return <p key={i}><b>{line}</b></p>
          const field = line.match(/^([a-z ]+:) (.*)$/)
          if (field) return <p key={i} className={styles.hang}><b>{field[1]}</b> {field[2]}</p>
          return <p key={i} className={line.startsWith('- ') ? styles.hang : undefined}>{line}</p>
        })}
      </div>
    </figure>
  )
}
