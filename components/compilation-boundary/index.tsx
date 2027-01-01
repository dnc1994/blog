import styles from './diagram.module.css'

const COPY = {
  zh: {
    caption: '智能系统的编译边界',
    ariaLabel: '智能系统的编译边界 2x2 相变图',
    yHighTitle: '高 Modeling Loss',
    yHighSub: '噪声大 · 开放世界 · 难以无损形式化',
    yLowTitle: '低 Modeling Loss',
    yLowSub: '规则清晰 · 确定性或干净仿真',
    xLowTitle: '低 Verifiability',
    xLowSub: '难验证 / 非 NP',
    xHighTitle: '高 Verifiability',
    xHighSub: '廉价 Verifier / NP 舒适区',
    tlCoords: '高 Modeling Loss · 低 Verifiability',
    tlDomain: '开放式交互 / 审美 / 模糊意图',
    tlBadge: 'Neural Interpreter',
    tlDesc: '只能留在通用神经解释器，依靠连续空间兜底与平滑降级。',
    trCoords: '高 Modeling Loss · 高 Verifiability',
    trDomain: '真实世界感知 / 深度估计 / 语义分割',
    trDesc: '神经网络占优；离散代码易过拟合仿真器或对微小扰动脆弱。',
    trChips: ['CamVid', 'NYU Depth', '25% sticky Atari'],
    blCoords: '低 Modeling Loss · 低 Verifiability',
    blDomain: '缺乏闭环的复杂工程探索',
    blDesc: '缺少廉价自动验证闭环，依赖人类或强模型直觉试错。',
    brCoords: '低 Modeling Loss · 高 Verifiability',
    brDomain: '围棋 / 仿真控制 / 经典基准 / 编译器优化',
    brBadge: 'JIT 编译甜蜜区',
    brDesc: 'HL + Swarm 碾压裸跑，推理期智能被近似编译为极小、零 token 的热路径代码。',
    brChips: ['Go 75%', '转笔 365B', 'ImageNet 66%'],
  },
  en: {
    caption: 'The Compilation Boundary of Intelligence',
    ariaLabel: 'The Compilation Boundary of Intelligence 2x2 phase diagram',
    yHighTitle: 'High Modeling Loss',
    yHighSub: 'Noisy · open world · hard to formalize losslessly',
    yLowTitle: 'Low Modeling Loss',
    yLowSub: 'Clear rules · deterministic or clean simulation',
    xLowTitle: 'Low Verifiability',
    xLowSub: 'Hard to verify / outside NP',
    xHighTitle: 'High Verifiability',
    xHighSub: 'Cheap verifier / NP sweet spot',
    tlCoords: 'High Modeling Loss · Low Verifiability',
    tlDomain: 'Open-ended interaction / taste / vague intent',
    tlBadge: 'Neural Interpreter',
    tlDesc: 'Stays in the general neural interpreter, relying on continuous space for graceful degradation.',
    trCoords: 'High Modeling Loss · High Verifiability',
    trDomain: 'Real-world perception / depth / segmentation',
    trDesc: 'Neural nets lead; discrete code overfits the simulator or breaks on tiny perturbations.',
    trChips: ['CamVid', 'NYU Depth', '25% sticky Atari'],
    blCoords: 'Low Modeling Loss · Low Verifiability',
    blDomain: 'Open-loop engineering exploration',
    blDesc: 'No cheap automated feedback loop; relies on human or frontier-model intuition.',
    brCoords: 'Low Modeling Loss · High Verifiability',
    brDomain: 'Go / simulated control / benchmarks / compilers',
    brBadge: 'JIT Sweet Spot',
    brDesc: 'HL + swarms beat raw inference, compiling test-time intelligence into tiny, zero-token hot-path code.',
    brChips: ['Go 75%', 'Pen spin 365B', 'ImageNet 66%'],
  },
} as const

export function CompilationBoundaryDiagram({ lang = 'zh' }: { lang?: 'zh' | 'en' }) {
  const c = COPY[lang]

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>
        {c.caption}
        <span className={styles.captionCode}>Verifiability × Modeling Loss</span>
      </figcaption>

      <div className={styles.frame} role='group' aria-label={c.ariaLabel}>
        <div className={`${styles.axisY} ${styles.axisYTop}`}>
          <span className={styles.axisTitle}>{c.yHighTitle}</span>
          <span className={styles.axisSub}>{c.yHighSub}</span>
        </div>

        <div className={`${styles.row} ${styles.rowTop}`}>
          <div className={`${styles.cell} ${styles.cellNeural}`}>
            <span className={styles.mobileCoords}>{c.tlCoords}</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>{c.tlDomain}</span>
              <span className={`${styles.badge} ${styles.badgeNeural}`}>{c.tlBadge}</span>
            </div>
            <p className={styles.cellDesc}>{c.tlDesc}</p>
          </div>

          <div className={`${styles.cell} ${styles.cellMixed}`}>
            <span className={styles.mobileCoords}>{c.trCoords}</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>{c.trDomain}</span>
            </div>
            <p className={styles.cellDesc}>{c.trDesc}</p>
            <div className={styles.examples}>
              {c.trChips.map((chip) => (
                <span key={chip} className={styles.chip}>{chip}</span>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.axisX} aria-hidden='true'>
          <div className={`${styles.axisXEnd} ${styles.axisXLeft}`}>
            <span className={styles.axisTitle}>{c.xLowTitle}</span>
            <span className={styles.axisSub}>{c.xLowSub}</span>
          </div>
          <div className={styles.axisXLine} />
          <div className={`${styles.axisXEnd} ${styles.axisXRight}`}>
            <span className={styles.axisTitle}>{c.xHighTitle}</span>
            <span className={styles.axisSub}>{c.xHighSub}</span>
          </div>
        </div>

        <div className={`${styles.row} ${styles.rowBottom}`}>
          <div className={`${styles.cell} ${styles.cellExplore}`}>
            <span className={styles.mobileCoords}>{c.blCoords}</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>{c.blDomain}</span>
            </div>
            <p className={styles.cellDesc}>{c.blDesc}</p>
          </div>

          <div className={`${styles.cell} ${styles.cellJit}`}>
            <span className={styles.mobileCoords}>{c.brCoords}</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>{c.brDomain}</span>
              <span className={`${styles.badge} ${styles.badgeJit}`}>{c.brBadge}</span>
            </div>
            <p className={styles.cellDesc}>{c.brDesc}</p>
            <div className={styles.examples}>
              {c.brChips.map((chip) => (
                <span key={chip} className={styles.chip}>{chip}</span>
              ))}
            </div>
          </div>
        </div>

        <div className={`${styles.axisY} ${styles.axisYBottom}`}>
          <span className={styles.axisTitle}>{c.yLowTitle}</span>
          <span className={styles.axisSub}>{c.yLowSub}</span>
        </div>
      </div>
    </figure>
  )
}
