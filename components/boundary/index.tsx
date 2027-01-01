import { Box, Diagram, Text } from '@/components/attention'
import styles from '@/components/attention/attention.module.css'

/* Figures for /posts/compilation-boundary-of-intelligence, in the style of the
 * attention figures. Gold is the neural side, teal the compiled side. */

const QUADRANTS = [
  { x: 48, y: 30, tone: 'gen', name: 'Neural Interpreter', lines: ['开放式交互、审美、模糊意图', '没有打分器，也写不成规约'] },
  { x: 384, y: 30, tone: 'gen', name: 'NN 占优', lines: ['语义分割、深度估计、sticky Atari', '能打分，但容易过拟合到打分器'] },
  { x: 48, y: 216, tone: 'plain', name: '直觉试错', lines: ['缺乏闭环的复杂工程探索', '规则清楚，但反馈又慢又贵'] },
  { x: 384, y: 216, tone: 'time', name: 'JIT 甜蜜区', lines: ['围棋、仿真控制、编译器优化', '反馈廉价，搜索可以并行'] },
] as const

export function BoundaryFigure() {
  return (
    <Diagram
      id='boundary'
      title='编译边界：可验证性 × 建模损耗'
      label='二乘二的图。横轴是可验证性，从左到右升高；纵轴是建模损耗，从下到上升高。右下角可验证性高、建模损耗低，适合编译成代码。右上角能打分但损耗高，神经网络占优。左上角只能留给神经解释器。左下角靠直觉试错。编译边界围住右下角，正在向右上角推进。'
      height={396}
      arrows={['M48 356H706', 'M24 336V24', 'M544 214V153']}
    >
      {QUADRANTS.map(({ x, y, tone, name, lines }) => (
        <g key={name}>
          <Box x={x} y={y} w={312} h={120} tone={tone} solid={tone === 'time'} />
          <Text x={x + 16} y={y + 30} strong>{name}</Text>
          {lines.map((l, i) => <Text key={l} x={x + 16} y={y + 60 + i * 22}>{l}</Text>)}
        </g>
      ))}
      <path d='M372 344V200H706' className={styles.boundary} />
      <Text x={558} y={182} strong>编译边界</Text>
      <Text x={48} y={380}>低</Text>
      <Text x={377} y={380} anchor='middle'>可验证性（verifiability）</Text>
      <Text x={706} y={380} anchor='end'>高</Text>
      <g transform='translate(14 183) rotate(-90)'><Text x={0} y={0} anchor='middle'>建模损耗（modeling loss）</Text></g>
    </Diagram>
  )
}

export function JitFigure() {
  return (
    <Diagram
      id='jit'
      title='推测性 JIT 的闭环'
      label='输入先经过守卫。分布假设成立时走编译好的代码，不成立时反优化，退回神经解释器。高频且可验证的子问题由解释器交给 JIT 编译器，编译器搜索出新的代码和守卫。'
      height={264}
      arrows={['M112 70H150', 'M290 70H440', 'M220 104V190', 'M310 225H440', 'M575 190V104']}
    >
      <Box x={1} y={40} w={111} h={60}>输入</Box>
      <Box x={152} y={36} w={138} h={68} tone='explore' solid>{['守卫', '分布假设成立？']}</Box>
      <Box x={442} y={36} w={268} h={68} tone='time' solid>{['编译后的代码', '零 token，确定性']}</Box>
      <Box x={130} y={192} w={180} h={68} tone='gen' solid>{['神经解释器', '慢、贵、通用']}</Box>
      <Box x={442} y={192} w={268} h={68} tone='time'>{['JIT 编译器（coding agent）', '搜索程序，用打分器筛选']}</Box>
      <Text x={365} y={60} anchor='middle'>成立</Text>
      <Text x={232} y={152}>不成立：deopt</Text>
      <Text x={376} y={212} anchor='middle'>高频 + 可验证</Text>
      <Text x={588} y={152}>写入代码和守卫</Text>
    </Diagram>
  )
}
