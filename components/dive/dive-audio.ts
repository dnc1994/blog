// Synthesized soundtrack for the dive: no audio files, everything is
// generated with WebAudio. Only created after the visitor chooses sound.
//
// Signal path: every voice goes to a dry bus and, in varying amounts, to a
// generated reverb (the size of the stacks), then through a compressor.

export type DiveAudio = {
  /** The fall: noise sweep over a rising tone. */
  whoosh: (seconds: number) => void
  /** Start the ambience of the stacks (idempotent). */
  drone: () => void
  /** Landing in the stacks: a low impact with a long tail. */
  arrive: () => void
  /**
   * Call while floating through the stacks. `depth` is 0 at the newest wall
   * and 1 at the oldest; `speed` is 0..1. Older shelves sound lower and
   * darker, and moving raises a rush of air.
   */
  travel: (depth: number, speed: number) => void
  /** Diving at a cover. */
  plunge: () => void
  /** The tunnel: a riser that resolves into a chord as the title arrives. */
  tunnel: (seconds: number) => void
  setEnabled: (on: boolean) => void
  dispose: () => void
}

// The drone's root at the newest wall (D2); it glides down a minor sixth by the oldest.
const ROOT = 73.42
const LEVEL = 1.5

export function createDiveAudio(): DiveAudio | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  const ctx = new Ctx()

  const master = ctx.createGain()
  master.gain.value = LEVEL
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.ratio.value = 4
  comp.attack.value = 0.01
  comp.release.value = 0.3
  master.connect(comp).connect(ctx.destination)

  // the room: a few seconds of decaying stereo noise as an impulse response
  const REVERB = 2.6 // convolution cost grows with length
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * REVERB), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = impulse.getChannelData(c)
    let lp = 0
    for (let i = 0; i < d.length; i++) {
      const k = i / d.length
      // darken the tail as it decays
      lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * k)
      d[i] = lp * Math.pow(1 - k, 2.6)
    }
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = impulse
  const wet = ctx.createGain()
  wet.gain.value = 0.8
  reverb.connect(wet).connect(master)

  /** Route a node to the dry bus and the reverb. */
  const out = (node: AudioNode, dry: number, send: number) => {
    const d = ctx.createGain()
    d.gain.value = dry
    node.connect(d).connect(master)
    const s = ctx.createGain()
    s.gain.value = send
    node.connect(s).connect(reverb)
  }

  const panner = (pan: number): AudioNode & { pan?: AudioParam } => {
    if (typeof ctx.createStereoPanner !== 'function') return ctx.createGain()
    const p = ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    return p
  }

  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = () => {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer
    src.loop = true
    return src
  }

  // ambience state
  let ambience: {
    oscs: { osc: OscillatorNode; ratio: number }[]
    filter: BiquadFilterNode
    air: GainNode
    rushFilter: BiquadFilterNode
    rushGain: GainNode
    stop: (() => void)[]
  } | null = null

  let travelAt = -1
  let travelD = -1
  let travelS = -1

  const sweep = (seconds: number, peak: number) => {
    const t = ctx.currentTime
    const src = noise()
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.4
    bp.frequency.setValueAtTime(180, t)
    bp.frequency.exponentialRampToValueAtTime(2600, t + seconds * 0.6)
    bp.frequency.exponentialRampToValueAtTime(300, t + seconds)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + seconds * 0.55)
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    src.connect(bp).connect(g)
    out(g, 1, 0.25)
    src.start(t)
    src.stop(t + seconds + 0.1)
  }

  const chord = (freqs: number[], at: number, attack: number, decay: number, gain: number) => {
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = i === 0 ? 'triangle' : 'sine'
      o.frequency.value = f
      o.detune.value = (i % 2 ? 1 : -1) * 4
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(gain, at + attack)
      g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
      const p = panner((i / Math.max(1, freqs.length - 1)) * 1.2 - 0.6)
      o.connect(g).connect(p)
      out(p, 0.6, 0.9)
      o.start(at)
      o.stop(at + attack + decay + 0.1)
    })
  }

  return {
    whoosh(seconds) {
      const t = ctx.currentTime
      sweep(seconds, 0.22)
      // rising tone under the noise
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(40, t)
      o.frequency.exponentialRampToValueAtTime(320, t + seconds * 0.9)
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 500
      const og = ctx.createGain()
      og.gain.setValueAtTime(0.0001, t)
      og.gain.exponentialRampToValueAtTime(0.05, t + seconds * 0.7)
      og.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
      o.connect(lp).connect(og)
      out(og, 1, 0.2)
      o.start(t)
      o.stop(t + seconds + 0.1)
    },

    drone() {
      if (ambience) return
      const t = ctx.currentTime
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 380
      filter.Q.value = 3
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.07
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 70
      lfo.connect(lfoGain).connect(filter.frequency)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.04, t + 3)
      // two detuned saws on the root, a fifth, and an octave
      const oscs = [
        { ratio: 1, type: 'sawtooth' as const },
        { ratio: 1.006, type: 'sawtooth' as const },
        { ratio: 1.5, type: 'sine' as const },
        { ratio: 2, type: 'sine' as const },
      ].map(({ ratio, type }) => {
        const osc = ctx.createOscillator()
        osc.type = type
        osc.frequency.value = ROOT * ratio
        osc.connect(filter)
        osc.start(t)
        return { osc, ratio }
      })
      filter.connect(g)
      out(g, 1, 0.5)

      // a high, thin shimmer that is brighter among the newer shelves
      const air = ctx.createGain()
      air.gain.value = 0.0001
      const airOscs = [4, 6.01].map((ratio) => {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = ROOT * ratio
        osc.connect(air)
        osc.start(t)
        return { osc, ratio }
      })
      out(air, 0.4, 1)

      // air rushing past when you move
      const rush = noise()
      const rushFilter = ctx.createBiquadFilter()
      rushFilter.type = 'bandpass'
      rushFilter.Q.value = 0.8
      rushFilter.frequency.value = 500
      const rushGain = ctx.createGain()
      rushGain.gain.value = 0.0001
      rush.connect(rushFilter).connect(rushGain)
      out(rushGain, 1, 0.35)
      rush.start(t)

      const all = [...oscs, ...airOscs]
      ambience = {
        oscs: all,
        filter,
        air,
        rushFilter,
        rushGain,
        stop: [...all.map(({ osc }) => () => osc.stop()), () => lfo.stop(), () => rush.stop()],
      }
    },

    arrive() {
      const t = ctx.currentTime
      // sub thump
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.setValueAtTime(96, t)
      o.frequency.exponentialRampToValueAtTime(36, t + 0.7)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4)
      o.connect(g)
      out(g, 1, 0.5)
      o.start(t)
      o.stop(t + 1.2)
      // a dull burst of air into the room
      const n = noise()
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(1400, t)
      lp.frequency.exponentialRampToValueAtTime(200, t + 0.5)
      const ng = ctx.createGain()
      ng.gain.setValueAtTime(0.12, t)
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
      n.connect(lp).connect(ng)
      out(ng, 0.6, 1)
      n.start(t)
      n.stop(t + 0.7)
      // and the room answers: D, A, F#
      chord([146.83, 220.0, 369.99], t + 0.15, 0.6, 5.5, 0.075)
    },

    travel(depth, speed) {
      if (!ambience) return
      const t = ctx.currentTime
      // This is called every frame. Scheduling automation that often piles
      // events onto each parameter's timeline and drags the whole page down,
      // so update about ten times a second, only when something has moved,
      // and replace the pending ramp instead of stacking another on top.
      const d = Math.round(Math.max(0, Math.min(1, depth)) * 100) / 100
      const s = Math.round(Math.max(0, Math.min(1, speed)) * 50) / 50
      if (t - travelAt < 0.1 || (d === travelD && s === travelS)) return
      travelAt = t
      travelD = d
      travelS = s
      const glide = (param: AudioParam, value: number, time: number) => {
        if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t)
        else param.cancelScheduledValues(t)
        param.setTargetAtTime(value, t, time)
      }
      // the whole drone sinks as you go back in time, and lifts a little while you move
      const root = ROOT * Math.pow(2, (-8 * d + 2 * s) / 12)
      ambience.oscs.forEach(({ osc, ratio }) => glide(osc.frequency, root * ratio, 0.35))
      glide(ambience.filter.frequency, 560 - 380 * d + 900 * s, 0.2)
      glide(ambience.air.gain, 0.014 * (1 - d) * (1 - d) + 0.001, 0.5)
      glide(ambience.rushFilter.frequency, 380 + 2400 * s, 0.12)
      glide(ambience.rushGain.gain, 0.0001 + 0.2 * Math.pow(s, 1.3), 0.12)
    },

    plunge() {
      const t = ctx.currentTime
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.setValueAtTime(700, t)
      o.frequency.exponentialRampToValueAtTime(50, t + 0.9)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.09, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1)
      o.connect(g)
      out(g, 1, 0.4)
      o.start(t)
      o.stop(t + 1.05)
      sweep(0.9, 0.16)
      // the stacks fall away behind you
      if (ambience) {
        ambience.rushGain.gain.setTargetAtTime(0.0001, t, 0.1)
        ambience.air.gain.setTargetAtTime(0.0001, t, 0.3)
      }
    },

    tunnel(seconds) {
      const t = ctx.currentTime
      const land = t + seconds * 0.8 // the title arrives a little before the end
      sweep(seconds * 0.85, 0.18)
      // riser: two saws an octave apart climbing two octaves, filter opening
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.Q.value = 5
      lp.frequency.setValueAtTime(260, t)
      lp.frequency.exponentialRampToValueAtTime(3200, land)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.06, land - 0.05)
      g.gain.exponentialRampToValueAtTime(0.0001, land + 0.12)
      for (const [from, detune] of [[73.42, -6], [146.83, 7]] as const) {
        const o = ctx.createOscillator()
        o.type = 'sawtooth'
        o.detune.value = detune
        o.frequency.setValueAtTime(from, t)
        o.frequency.exponentialRampToValueAtTime(from * 4, land)
        o.connect(lp)
        o.start(t)
        o.stop(land + 0.2)
      }
      lp.connect(g)
      out(g, 1, 0.5)
      // resolution: the riser lands on an open D chord
      chord([293.66, 440.0, 587.33, 739.99], land, 0.03, 2.6, 0.085)
      const sub = ctx.createOscillator()
      sub.type = 'sine'
      sub.frequency.setValueAtTime(110, land)
      sub.frequency.exponentialRampToValueAtTime(55, land + 0.5)
      const sg = ctx.createGain()
      sg.gain.setValueAtTime(0.0001, land)
      sg.gain.exponentialRampToValueAtTime(0.22, land + 0.02)
      sg.gain.exponentialRampToValueAtTime(0.0001, land + 0.9)
      sub.connect(sg)
      out(sg, 1, 0.3)
      sub.start(land)
      sub.stop(land + 1)
      // the drone bows out so the chord has the room to itself
      if (ambience) ambience.filter.frequency.setTargetAtTime(90, t, seconds * 0.3)
    },

    setEnabled(on) {
      master.gain.setTargetAtTime(on ? LEVEL : 0, ctx.currentTime, 0.15)
      if (on && ctx.state === 'suspended') void ctx.resume()
    },

    dispose() {
      if (ctx.state === 'closed') return
      // fade instead of cutting off whatever is still ringing
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.25)
      window.setTimeout(() => {
        ambience?.stop.forEach((stop) => {
          try {
            stop()
          } catch {}
        })
        if (ctx.state !== 'closed') void ctx.close()
      }, 1400)
    },
  }
}
