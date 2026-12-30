import type { ReactNode } from 'react'
import styles from './attention.module.css'

/*
 * Figures for /posts/beyond-the-heartbeat. Wide diagrams are SVG on a 712-unit
 * canvas and scroll sideways on phones; the simpler ones are HTML and reflow.
 */

type Kind = 'plain' | 'key' | 'surface'

function Box({ x, y, w, h, kind = 'plain' }: { x: number; y: number; w: number; h: number; kind?: Kind }) {
  return <rect x={x} y={y} width={w} height={h} rx={3} className={styles[kind]} />
}

function T({ x, y, k = '', children }: { x: number; y: number; k?: string; children: ReactNode }) {
  return (
    <text x={x} y={y} className={k.split(' ').filter(Boolean).map((c) => styles[c]).join(' ')}>
      {children}
    </text>
  )
}

function Rows({ x, y, step, k, rows }: { x: number; y: number; step: number; k?: string; rows: string[] }) {
  return rows.map((row, i) => (
    <T key={row} x={x} y={y + i * step} k={k}>
      {row}
    </T>
  ))
}

function Figure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.title}>{title}</figcaption>
      {children}
    </figure>
  )
}

function Diagram({ id, title, label, height, arrows, twoWay = [], lines = [], children }: {
  id: string
  title: string
  label: string
  height: number
  arrows: string[]
  twoWay?: string[]
  lines?: string[]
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
          {lines.map((d) => <path key={d} d={d} className={styles.line} />)}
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
      title='How most always-on agents work today'
      label='Events and timers feed an inbox, then an agent run supported by memory and permissions, then an outbox and the user. The open question is whether something is worth interrupting someone for.'
      height={216}
      arrows={['M120 32H136V68H152', 'M120 128H136V92H152', 'M256 80H288', 'M488 80H520', 'M608 80H640', 'M334 176V136', 'M440 176V136']}
    >
      <Box x={1} y={4} w={119} h={56} /><T x={60} y={37} k='mid'>Events</T>
      <Box x={1} y={100} w={119} h={56} /><T x={60} y={133} k='mid'>Timers</T>
      <Box x={152} y={52} w={104} h={56} /><T x={204} y={85} k='mid'>Inbox</T>
      <Box x={288} y={24} w={200} h={112} kind='key' /><T x={388} y={60} k='mid big'>Agent run</T>
      <T x={388} y={86} k='mid'>Is this worth</T><T x={388} y={105} k='mid'>interrupting someone for?</T>
      <Box x={520} y={52} w={88} h={56} /><T x={564} y={85} k='mid'>Outbox</T>
      <Box x={640} y={52} w={71} h={56} /><T x={675} y={85} k='mid'>User</T>
      <Box x={288} y={176} w={92} h={38} /><T x={334} y={200} k='mid'>Memory</T>
      <Box x={390} y={176} w={98} h={38} /><T x={439} y={200} k='mid'>Permissions</T>
    </Diagram>
  )
}

export function SplitFigure() {
  return (
    <Diagram
      id='split'
      title='A heartbeat agent and the split design'
      label='A heartbeat notices, judges and writes in one run. In the split design, four generators send proposals to one attention steward, which alone reaches the user.'
      height={206}
      lines={['M244 4V200', 'M414 44H446V161H414', 'M414 83H446M414 122H446']}
      arrows={['M124 102H160', 'M446 102H478', 'M626 102H654']}
    >
      <T x={0} y={14} k='note'>Heartbeat</T><T x={268} y={14} k='note'>Split</T>
      <Box x={1} y={30} w={123} h={146} />
      <T x={62} y={66} k='mid'>Notice</T><T x={62} y={107} k='mid'>Judge</T><T x={62} y={148} k='mid'>Write</T>
      <Box x={160} y={82} w={58} h={40} /><T x={189} y={107} k='mid'>User</T>
      {['Watches', 'Memory synthesis', 'Leftover sweep', 'Other teams'].map((name, i) => (
        <g key={name}><Box x={268} y={30 + i * 39} w={146} h={28} /><T x={341} y={49 + i * 39} k='mid'>{name}</T></g>
      ))}
      <Box x={478} y={62} w={148} h={80} kind='key' /><T x={552} y={98} k='mid big'>Attention</T><T x={552} y={118} k='mid big'>steward</T>
      <Box x={654} y={82} w={57} h={40} /><T x={682} y={107} k='mid'>User</T>
      <T x={268} y={200} k='note'>Each sends proposals: a claim, its evidence, an expiry</T>
    </Diagram>
  )
}

const ACTIONS: [string, [string, string][]][] = [
  ['Reach the user', [['Deliver', 'send it now'], ['Batch', 'add it to a digest'], ['Ask', 'put a question to them']]],
  ['Control its own loop', [['Hold', 'wait for a time or event'], ['Reschedule', 'change when it wakes'], ['Drop', 'close the proposal']]],
  ['Update silently', [['Remember', 'update memory'], ['Refresh', 'update an existing file'], ['Prepare', 'draft work for later']]],
]

export function StewardFigure() {
  return (
    <Diagram
      id='steward'
      title='How the steward handles a proposal'
      label='Proposals enter an inbox. Urgent ones go straight to the steward; the rest pass fast triage. The steward uses memory and subagents, then reaches the user, controls its own loop, or updates things silently.'
      height={328}
      lines={['M386 116H414M414 50V278']}
      arrows={['M92 44V80', 'M184 116H226', 'M184 24H306V68', 'M414 50H434', 'M414 164H434', 'M414 278H434']}
      twoWay={['M266 164V198H92V232', 'M326 164V232']}
    >
      <T x={245} y={16} k='mid note'>urgent</T><T x={102} y={66} k='note'>everything else</T>
      <Box x={1} y={4} w={183} h={40} /><T x={92} y={29} k='mid strong'>Proposal inbox</T>
      <Box x={1} y={80} w={183} h={74} /><T x={16} y={105} k='strong'>Fast triage</T>
      <Rows x={16} y={125} step={17} k='note' rows={['Cheap decision model', 'picks what goes further']} />
      <Box x={226} y={68} w={160} h={96} kind='key' /><T x={306} y={102} k='mid big'>Attention</T><T x={306} y={122} k='mid big'>steward</T>
      <T x={306} y={146} k='mid'>frontier model</T>
      <Box x={1} y={232} w={183} h={94} /><T x={16} y={256} k='strong'>Memory</T>
      <Rows x={16} y={277} step={18} k='note' rows={['What it held back, and why', 'How past messages landed', 'Attention budget spent']} />
      <Box x={202} y={232} w={184} h={94} /><T x={218} y={256} k='strong'>Subagents</T>
      <Rows x={218} y={277} step={18} k='note' rows={['Research a question', 'Check the evidence', 'Report back']} />
      {ACTIONS.map(([title, rows], g) => (
        <g key={title}>
          <Box x={434} y={1 + g * 114} w={277} h={98} /><T x={450} y={25 + g * 114} k='strong'>{title}</T>
          {rows.map(([name, what], i) => (
            <g key={name}><T x={450} y={47 + g * 114 + i * 20}>{name}</T><T x={540} y={47 + g * 114 + i * 20} k='note'>{what}</T></g>
          ))}
        </g>
      ))}
    </Diagram>
  )
}

const GENERATORS = [
  ['Watches', 'Cheap deterministic', 'feeds'],
  ['Synthesis', 'Offline pass over', 'memory (dreaming)'],
  ['Leftover sweep', 'Finds what nothing', 'else is watching'],
  ['Other teams', 'Same contract,', 'tighter limits'],
]

export function ArchitectureFigure() {
  return (
    <Diagram
      id='architecture'
      title='The full architecture'
      label='Generators send proposals to an inbox, through fast triage to the attention steward, then an outbox to the user. Every interaction is captured in a history that is synthesized into memory. Memory, which contains the user attention state, feeds the generators and informs the steward.'
      height={752}
      arrows={['M110 164V124', 'M386 124V164', 'M386 218V250', 'M386 298V330', 'M494 204H522V346H494', 'M220 374H278', 'M386 418V456', 'M278 492H220', 'M494 492H632V418', 'M632 330V178H494', 'M386 528V566', 'M386 614V654', 'M110 654V532']}
    >
      <Box x={1} y={2} w={710} h={122} kind='surface' /><T x={16} y={26} k='strong'>Proposal generators</T>
      <T x={170} y={26} k='note'>emit claims, never messages</T>
      {GENERATORS.map(([name, a, b], i) => (
        <g key={name}><Box x={16 + 172 * i} y={38} w={162} h={72} /><T x={28 + 172 * i} y={62} k='strong'>{name}</T><Rows x={28 + 172 * i} y={81} step={16} k='note' rows={[a, b]} /></g>
      ))}
      <T x={120} y={148} k='note'>feeds the generators</T><T x={396} y={148} k='note'>proposals</T><T x={530} y={300} k='note'>urgent</T>
      <T x={624} y={250} k='note end'>due reminders</T><T x={249} y={366} k='mid note'>informs</T>
      <T x={249} y={470} k='mid note'>silent</T><T x={249} y={485} k='mid note'>updates</T><T x={563} y={484} k='mid note'>loop control</T>
      <T x={396} y={551} k='note'>messages</T><T x={396} y={638} k='note'>all captured</T><T x={120} y={598} k='note'>synthesized into memory</T>
      <Box x={1} y={164} w={219} h={368} kind='surface' /><T x={16} y={190} k='big'>Memory</T>
      <Rows x={16} y={214} step={20} k='note' rows={['Facts and preferences', 'Work in progress', 'The steward’s own notes']} />
      <Box x={16} y={276} w={188} h={158} kind='key' /><T x={32} y={302} k='strong'>User attention state</T>
      <Rows x={32} y={328} step={22} rows={['Expectations, goals', 'Beliefs, open judgments', 'Unfinished intentions', 'Interruptibility', 'Uncertainty']} />
      <Rows x={16} y={466} step={17} k='note' rows={['The user can inspect', 'and correct it']} />
      <Box x={278} y={164} w={216} h={54} /><T x={386} y={196} k='mid strong'>Inbox</T>
      <Box x={278} y={250} w={216} h={48} /><T x={386} y={279} k='mid strong'>Fast triage</T>
      <Box x={278} y={330} w={216} h={88} kind='key' /><T x={386} y={368} k='mid big'>Attention steward</T><T x={386} y={392} k='mid'>frontier model, with subagents</T>
      <Box x={552} y={330} w={159} h={88} /><T x={568} y={358} k='strong'>Scheduler</T><Rows x={568} y={379} step={17} k='note' rows={['Durable timers', 'and conditions']} />
      <Box x={278} y={456} w={216} h={72} /><T x={386} y={488} k='mid strong'>Outbox</T><T x={386} y={508} k='mid note'>three kinds of action</T>
      <Box x={278} y={566} w={216} h={48} /><T x={386} y={595} k='mid strong'>User</T>
      <Box x={1} y={654} w={710} h={94} kind='surface' /><T x={16} y={679} k='strong'>Interaction history</T>
      <Rows x={16} y={704} step={20} k='note' rows={['Chat history', 'Quotes and replies to messages']} />
      <Rows x={268} y={704} step={20} k='note' rows={['Reactions to notifications', 'Thumbs up or down, emoji']} />
      <Rows x={510} y={704} step={20} k='note' rows={['Implicit signals,', 'such as watch time']} />
    </Diagram>
  )
}

const COMPARISONS: { event: string; memory: [string, string]; state: [string, string] }[] = [
  {
    event: 'An article argues against strict training plans',
    memory: ['Add it to the digest', 'They read a lot about running.'],
    state: ['Send it now', 'They are torn between two plans and about to pick the strict one.'],
  },
  {
    event: 'The lease renewal is due in three weeks',
    memory: ['Remind them', 'It matters and has a deadline.'],
    state: ['Don’t remind them', 'They keep reopening the email, so they know. They are stuck. Compare nearby rents for them instead.'],
  },
  {
    event: 'A plumber they have never used emails a quote',
    memory: ['Add it to the digest', 'The sender is new and nothing looks urgent.'],
    state: ['Send it now', 'They have checked for it all day and can’t plan the week without it.'],
  },
  {
    event: 'Flights to Lisbon get cheaper',
    memory: ['Send it now', 'They searched for this trip for months.'],
    state: ['Drop it', 'They haven’t looked or asked since a friend pulled out.'],
  },
]

export function MemoryFigure() {
  return (
    <Figure title='What the attention state adds to memory'>
      <div className={styles.compareHead} aria-hidden='true'><span>What comes in</span><span>With memory alone</span><span>With the attention state</span></div>
      <ul className={styles.compare}>
        {COMPARISONS.map(({ event, memory, state }) => (
          <li key={event}>
            <div>{event}</div>
            <div><small>With memory alone</small><b>{memory[0]}</b>{memory[1]}</div>
            <div><small>With the attention state</small><b>{state[0]}</b>{state[1]}</div>
          </li>
        ))}
      </ul>
    </Figure>
  )
}

const at = (hour: number) => ({ left: `${((hour - 8) / 12) * 100}%` })

export function WakeUpsFigure() {
  return (
    <Figure title='Wake-ups on the runner’s Saturday'>
      <div className={styles.day}>
        <div className={styles.hours} aria-hidden='true'><span>8 am</span><span>noon</span><span>4 pm</span><span>8 pm</span></div>
        <b>Heartbeat</b>
        <div className={styles.track} role='img' aria-label='Every hour from 8 am to 8 pm'>
          {Array.from({ length: 13 }, (_, i) => <i key={i} style={at(8 + i)} />)}
        </div>
        <b>Self-scheduled</b>
        <div className={`${styles.track} ${styles.self}`} role='img' aria-label='9 am, 2 pm, 5:30 pm, and an 8 pm reminder that was cancelled'>
          <i style={at(9)} /><i style={at(14)} /><i style={at(17.5)} /><i style={at(20)} className={styles.cancelled} />
        </div>
        <div className={styles.reasons}><span>Morning<br />review</span><span>Urgent<br />proposal</span><span>Before<br />the run</span><span>Reminder,<br />cancelled</span></div>
      </div>
    </Figure>
  )
}

const TRIALS: { topic: string; result: string; steps: [string, string, string][] }[] = [
  {
    topic: 'Gear deals',
    result: 'Good ones can now go out as a push.',
    steps: [
      ['Digest line', 'Your running shoes are 30% off this week.', 'They tap it and buy a pair.'],
      ['In-app message', 'The rain jacket you looked at is back in your size.', 'They reply “more like this”.'],
      ['Push notification', 'That jacket is half price until midnight.', 'They open it within a minute.'],
    ],
  },
  {
    topic: 'Other races',
    result: 'Stop, unless they start looking at races themselves.',
    steps: [
      ['Digest line', 'Entries are open for a 10K near you in March.', 'They scroll past it.'],
      ['Digest line', 'A half marathon in April would fit your training plan.', 'They reply “one race is enough”.'],
    ],
  },
]

export function TrialsFigure() {
  return (
    <Figure title='Trying out two kinds of message'>
      {TRIALS.map(({ topic, result, steps }) => (
        <div key={topic} className={styles.trial}>
          <b>{topic}</b>
          <ol>
            {steps.map(([channel, message, reaction]) => (
              <li key={message} data-channel={channel}>
                <small>{channel}</small>
                <q>{message}</q>
                <span>{reaction}</span>
              </li>
            ))}
            <li className={styles.result}><small>What the steward learns</small>{result}</li>
          </ol>
        </div>
      ))}
    </Figure>
  )
}

/** A mocked-up text file: "# " lines are headings, "- " and "key: " lines hang. */
export function File({ name, children }: { name: string; children: string }) {
  return (
    <figure className={styles.file}>
      <figcaption>{name}</figcaption>
      <div>
        {children.trim().split('\n').map((line, i) => {
          if (!line) return <br key={i} />
          if (line.startsWith('# ')) return <p key={i}><b>{line}</b></p>
          const field = line.match(/^([a-z ]+:) (.*)$/)
          if (field) return <p key={i} className={styles.hang}><i>{field[1]}</i> {field[2]}</p>
          return <p key={i} className={line.startsWith('- ') ? styles.hang : undefined}>{line}</p>
        })}
      </div>
    </figure>
  )
}
