import styles from './diagram.module.css'

export function CompilationBoundaryDiagram() {
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>
        智能系统的编译边界
        <span className={styles.captionCode}>Verifiability × Modeling Loss</span>
      </figcaption>

      <div className={styles.frame} role='group' aria-label='智能系统的编译边界 2x2 相变图'>
        <div className={`${styles.axisY} ${styles.axisYTop}`}>
          <span className={styles.axisTitle}>高 Modeling Loss</span>
          <span className={styles.axisSub}>噪声大 · 开放世界 · 难以无损形式化</span>
        </div>

        <div className={`${styles.row} ${styles.rowTop}`}>
          <div className={`${styles.cell} ${styles.cellNeural}`}>
            <span className={styles.mobileCoords}>高 Modeling Loss · 低 Verifiability</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>开放式交互 / 审美 / 模糊意图</span>
              <span className={`${styles.badge} ${styles.badgeNeural}`}>Neural Interpreter</span>
            </div>
            <p className={styles.cellDesc}>只能留在通用神经解释器，依靠连续空间兜底与平滑降级。</p>
          </div>

          <div className={`${styles.cell} ${styles.cellMixed}`}>
            <span className={styles.mobileCoords}>高 Modeling Loss · 高 Verifiability</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>真实世界感知 / 深度估计 / 语义分割</span>
            </div>
            <p className={styles.cellDesc}>神经网络占优；离散代码易过拟合仿真器或对微小扰动脆弱。</p>
            <div className={styles.examples}>
              <span className={styles.chip}>CamVid</span>
              <span className={styles.chip}>NYU Depth</span>
              <span className={styles.chip}>25% sticky Atari</span>
            </div>
          </div>
        </div>

        <div className={styles.axisX} aria-hidden='true'>
          <div className={`${styles.axisXEnd} ${styles.axisXLeft}`}>
            <span className={styles.axisTitle}>低 Verifiability</span>
            <span className={styles.axisSub}>难验证 / 非 NP</span>
          </div>
          <div className={styles.axisXLine} />
          <div className={`${styles.axisXEnd} ${styles.axisXRight}`}>
            <span className={styles.axisTitle}>高 Verifiability</span>
            <span className={styles.axisSub}>廉价 Verifier / NP 舒适区</span>
          </div>
        </div>

        <div className={`${styles.row} ${styles.rowBottom}`}>
          <div className={`${styles.cell} ${styles.cellExplore}`}>
            <span className={styles.mobileCoords}>低 Modeling Loss · 低 Verifiability</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>缺乏闭环的复杂工程探索</span>
            </div>
            <p className={styles.cellDesc}>缺少廉价自动验证闭环，依赖人类或强模型直觉试错。</p>
          </div>

          <div className={`${styles.cell} ${styles.cellJit}`}>
            <span className={styles.mobileCoords}>低 Modeling Loss · 高 Verifiability</span>
            <div className={styles.cellHead}>
              <span className={styles.cellDomain}>围棋 / 仿真控制 / 经典基准 / 编译器优化</span>
              <span className={`${styles.badge} ${styles.badgeJit}`}>JIT 编译甜蜜区</span>
            </div>
            <p className={styles.cellDesc}>HL + Swarm 碾压裸跑，推理期智能被近似编译为极小、零 token 的热路径代码。</p>
            <div className={styles.examples}>
              <span className={styles.chip}>Go 75%</span>
              <span className={styles.chip}>转笔 365B</span>
              <span className={styles.chip}>ImageNet 66%</span>
            </div>
          </div>
        </div>

        <div className={`${styles.axisY} ${styles.axisYBottom}`}>
          <span className={styles.axisTitle}>低 Modeling Loss</span>
          <span className={styles.axisSub}>规则清晰 · 确定性或干净仿真</span>
        </div>
      </div>
    </figure>
  )
}
