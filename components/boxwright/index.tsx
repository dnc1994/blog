/* Figures for the post /posts/my-sokoban-model-repeats-itself. */
import { Board, Figure, Legend, LevelRow } from './board'
import { AimChart, AttemptsChart, TradeoffExplorer } from './charts'
import { EXAMPLES } from './data'
import { LevelGenerator } from './demo'
import { PlayableLevel } from './player'
import styles from './boxwright.module.css'

const INTRO = {
  tiles: [
    '##########',
    '#        #',
    '#  $ .$ ##',
    '#   .$  @#',
    '#.  ##  ##',
    '######$ ##',
    '######. ##',
    '####### ##',
    '###      #',
    '##########',
  ].join(''),
  path: 'luLddDuuLLuLLulDDrR',
}

export function SokobanIntro() {
  return (
    <Figure>
      <div className={styles.intro}>
        <PlayableLevel tiles={INTRO.tiles} solution={INTRO.path} autoplay label='A Sokoban level designed by the model' />
        <div className={styles.introText}>
          <Legend />
          <p>
            Push every box onto a goal. You can only push, one box at a time, so a box shoved into a corner stays
            there.
          </p>
          <p>
            My pretrained model designed this one. The replay is the solver&apos;s shortest solution, 19 moves. To
            try it yourself, click the level and use the arrow keys, or the buttons on a phone.
          </p>
        </div>
      </div>
    </Figure>
  )
}

export function AimFigure() {
  return (
    <Figure>
      <AimChart />
    </Figure>
  )
}

export function AttemptsFigure() {
  return (
    <Figure caption='Averaged over the ten difficulty ranges. Point at or tap the charts to read a value.'>
      <AttemptsChart />
    </Figure>
  )
}

export function CollapseFigure() {
  return (
    <Figure caption={<>Random on-target samples, all solvable in <span className='whitespace-nowrap'>35–38 moves</span>.</>}>
      <LevelRow title='Pretrained' levels={EXAMPLES.pretrained} />
      <LevelRow title='After RL, most accurate run' levels={EXAMPLES['grpo-nokl']} />
    </Figure>
  )
}

export function TradeoffFigure() {
  return (
    <Figure>
      <TradeoffExplorer />
    </Figure>
  )
}

export function FrontierFigure() {
  return (
    <Figure caption={<>Two random levels from each source, asked for <span className='whitespace-nowrap'>35–38 moves</span>.</>}>
      <div className={styles.two}>
        {(
          [
            ['opus', 'Claude Opus 5.6, no tools'],
            ['script', 'The script Opus wrote'],
          ] as const
        ).map(([id, title]) => (
          <div key={id}>
            <div className={styles.rowHead}>
              <span className={styles.rowTitle}>{title}</span>
            </div>
            <div className={styles.two} style={{ gap: '0.75rem', gridTemplateColumns: '1fr 1fr' }}>
              {EXAMPLES[id].slice(0, 2).map((l) => (
                <div key={l.t}>
                  <Board tiles={l.t} label={`${title}: solvable in ${l.m} moves`} />
                  <div className={styles.moves}>{l.m} moves</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Figure>
  )
}

export { LevelGenerator }
