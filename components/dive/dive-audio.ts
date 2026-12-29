// Synthesized sound for the dive: no audio files, everything is generated with
// WebAudio. Only created after the visitor chooses sound.
//
// The idea: you are inside a ship's hull that is also an archive. So the sound
// is a place, not a score: air, hull, paper, and voices reading too low to make
// out. Going back in time wears the recording down like old tape. The only
// music is one chord, saved for the moment a post's title arrives.
//
// Signal path: the place (air, hull, tape, voices) goes through `hush`, which
// closes when a book is in your hands. That and every one-off sound go to a dry
// bus and, in varying amounts, to a generated reverb.

export type DiveAudio = {
  /** The fall: silence for `wait` seconds, then wind and loose pages for `seconds`, cut dead at the bottom. */
  fall: (wait: number, seconds: number) => void
  /** Start the sound of the stacks (idempotent). */
  room: () => void
  /** Out of the shaft: a beat of nothing, then the room opens up. */
  arrive: () => void
  /**
   * Call while floating through the stacks. `depth` is 0 at the newest wall
   * and 1 at the oldest; `speed` is 0..1. Moving raises a little air.
   */
  travel: (depth: number, speed: number) => void
  /** A book pulled close: paper, the room goes quiet, and it murmurs. */
  hold: () => void
  /** The book put back. */
  release: () => void
  /** Diving at a cover. */
  plunge: () => void
  /** The tunnel: the voices close in, stop at once, and the title gets the chord. */
  tunnel: (seconds: number) => void
  setEnabled: (on: boolean) => void
  dispose: () => void
}

const LEVEL = 1.5
/** Low enough for everything here, and half the work of the usual 44100. */
const RATE = 22050
/** What the hull rings at. Not a chord; the upper ones are there for small speakers. */
const HULL = [62, 93, 148, 221, 337]
/** An open stack of fifths on D. */
const CHORD = [146.83, 220, 329.63, 440, 493.88]
const SILENT = 0.0001

const rand = (min: number, max: number) => min + Math.random() * (max - min)

/** A resonant bandpass, for shaping noise sample by sample. */
function resonator(rate: number) {
  let low = 0
  let band = 0
  return (x: number, freq: number, q: number) => {
    const f = 2 * Math.sin((Math.PI * freq) / rate)
    low += f * band
    band += f * (x - low - band / q)
    return band / q
  }
}

/** Make something the first time it's asked for. */
function once<T>(make: () => T) {
  let made: T | undefined
  return () => (made ??= make())
}

/** `context` is for rendering to a file with an OfflineAudioContext; see AGENTS.md. */
export function createDiveAudio(context?: BaseAudioContext): DiveAudio | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!context && !Ctx) return null
  const live = context ? null : new Ctx()
  const ctx = context ?? live!

  const gain = (value: number) => {
    const g = ctx.createGain()
    g.gain.value = value
    return g
  }
  const filter = (type: BiquadFilterType, freq: number, q = 0.7) => {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    return f
  }

  const master = gain(LEVEL)
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.ratio.value = 4
  comp.attack.value = 0.01
  comp.release.value = 0.3
  master.connect(comp).connect(ctx.destination)

  /** Fill a buffer; `fill` gets each channel. */
  const buffer = (seconds: number, channels: number, fill: (data: Float32Array, channel: number) => void, rate = RATE) => {
    const b = ctx.createBuffer(channels, Math.floor(rate * seconds), rate)
    for (let c = 0; c < channels; c++) fill(b.getChannelData(c), c)
    return b
  }

  // the room: a few seconds of decaying stereo noise as an impulse response
  const reverb = ctx.createConvolver()
  reverb.buffer = buffer(
    2.8, // convolution cost grows with length
    2,
    (d) => {
      let lp = 0
      for (let i = 0; i < d.length; i++) {
        const k = i / d.length
        // darken the tail as it decays
        lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.4 * k)
        d[i] = lp * Math.pow(1 - k, 2.6)
      }
    },
    ctx.sampleRate // a convolver's buffer has to match
  )
  reverb.connect(gain(0.8)).connect(master)

  /** Route a node to the dry bus and the reverb. */
  const out = (node: AudioNode, dry: number, send: number) => {
    node.connect(gain(dry)).connect(master)
    node.connect(gain(send)).connect(reverb)
  }

  const panned = (node: AudioNode, pan: number) => {
    if (typeof ctx.createStereoPanner !== 'function') return node
    const p = ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    return node.connect(p)
  }

  // ---------- raw material ----------
  const noiseBuffer = buffer(4, 2, (d) => {
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  })

  /** Worn tape: hiss with sparse, uneven crackle. */
  const tapeBuffer = once(() =>
    buffer(6, 2, (d) => {
      let prev = 0
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1
        d[i] = (w - prev) * 0.07
        prev = w
      }
      for (let n = 0; n < 34; n++) {
        const at = Math.floor(Math.random() * (d.length - 200))
        const level = 0.12 + 0.4 * Math.random() ** 4
        for (let i = 0; i < 160; i++) d[at + i] += (Math.random() * 2 - 1) * level * Math.exp(-i / rand(6, 26))
      }
    })
  )

  /**
   * People reading under their breath: noise through three moving mouth
   * resonances, in syllables and phrases. Never words. Phrases end before the
   * buffer does, so it loops without a seam.
   */
  const voicesBuffer = once(() => {
    const seconds = 7
    const n = RATE * seconds
    const mix = [new Float32Array(n), new Float32Array(n)]
    const VOWELS = [[730, 1090, 2440], [270, 2290, 3010], [300, 870, 2240], [530, 1840, 2480], [570, 840, 2410], [440, 1020, 2240]]
    for (let v = 0; v < 4; v++) {
      const size = rand(0.88, 1.18) // a bigger or smaller head
      const left = Math.cos((v / 3) * (Math.PI / 2))
      const right = Math.sin((v / 3) * (Math.PI / 2))
      const mouth = [resonator(RATE), resonator(RATE), resonator(RATE)]
      const at = [...VOWELS[v]]
      let t = rand(0, 0.8)
      while (t < seconds - 1.2) {
        const end = Math.min(seconds - 0.3, t + rand(0.9, 2.2))
        while (t < end - 0.12) {
          const len = Math.min(end - t, rand(0.11, 0.24))
          const to = VOWELS[Math.floor(Math.random() * VOWELS.length)]
          const level = rand(0.45, 1)
          const hiss = Math.random() < 0.3 ? 0.16 : 0.03 // an s or a t now and then
          const start = Math.floor(t * RATE)
          const count = Math.floor(len * RATE)
          for (let i = 0; i < count; i++) {
            const k = i / count
            const x = Math.random() * 2 - 1
            let y = 0
            for (let f = 0; f < 3; f++) {
              at[f] += (to[f] - at[f]) * 0.0016
              y += mouth[f](x, at[f] * size, 9) * [1, 0.7, 0.35][f]
            }
            y = (y + x * hiss * (1 - k) ** 6) * level * Math.sin(Math.PI * Math.sqrt(k)) ** 1.4
            mix[0][start + i] += y * left
            mix[1][start + i] += y * right
          }
          t += len
        }
        t = end + rand(0.2, 0.5)
      }
    }
    return buffer(seconds, 2, (d, c) => d.set(mix[c]))
  })

  /** One page turning: a few overlapping rustles. */
  const pages = [0, 1, 2].map(() =>
    buffer(0.42, 1, (d) => {
      const bumps = Array.from({ length: 5 }, (_, i) => ({ at: 0.03 + i * 0.06 + rand(0, 0.04), width: rand(0.008, 0.035), level: rand(0.3, 1) }))
      const paper = resonator(RATE)
      for (let i = 0; i < d.length; i++) {
        const t = i / RATE
        const env = bumps.reduce((sum, b) => sum + b.level * Math.exp(-(((t - b.at) / b.width) ** 2)), 0)
        d[i] = paper(Math.random() * 2 - 1, 1000 + 1300 * t, 0.9) * env * (1 - i / d.length)
      }
    })
  )

  /** The hull settling: slow, uneven stick and slip. */
  const creaks = once(() => [0, 1, 2].map(() =>
    buffer(1.5, 1, (d) => {
      const wood = [resonator(RATE), resonator(RATE), resonator(RATE)]
      const size = rand(0.8, 1.25)
      let next = 0
      for (let i = 0; i < d.length; i++) {
        const k = i / d.length
        let x = 0
        if (i >= next) {
          x = rand(0.4, 1)
          next = i + RATE / (18 + 40 * Math.sin(Math.PI * k) + rand(0, 14))
        }
        const y = wood[0](x, 170 * size, 14) + wood[1](x, 410 * size, 18) * 0.7 + wood[2](x, 880 * size, 16) * 0.3
        d[i] = y * 6 * Math.sin(Math.PI * k) ** 2
      }
    })
  ))
  const creakBuffer = () => creaks()[Math.floor(Math.random() * 3)]

  // ---------- one-off sounds ----------
  const play = (b: AudioBuffer, loop = false, at = ctx.currentTime, rate = 1) => {
    const src = ctx.createBufferSource()
    src.buffer = b
    src.loop = loop
    src.playbackRate.value = rate
    src.start(at)
    return src
  }

  const page = (at: number, level: number, pan: number, rate: number, send: number) => {
    const g = gain(level)
    play(pages[Math.floor(Math.random() * pages.length)], false, at, rate).connect(g)
    out(panned(g, pan), 1, send)
  }

  /** Noise that swells to `peak` and is gone `seconds` later; `low` to `high` is its colour on the way. */
  const gust = (at: number, seconds: number, peak: number, low: number, high: number) => {
    const src = play(noiseBuffer, true, at)
    const f = filter('lowpass', low)
    f.frequency.setValueAtTime(low, at)
    f.frequency.exponentialRampToValueAtTime(high, at + seconds * 0.55)
    f.frequency.exponentialRampToValueAtTime(low, at + seconds)
    const g = gain(0)
    g.gain.setValueAtTime(SILENT, at)
    g.gain.exponentialRampToValueAtTime(peak, at + seconds * 0.55)
    g.gain.exponentialRampToValueAtTime(SILENT, at + seconds)
    src.connect(f).connect(g)
    out(g, 1, 0.3)
    src.stop(at + seconds + 0.1)
  }

  // ---------- the place ----------
  let place: {
    hush: BiquadFilterNode
    level: GainNode
    air: BiquadFilterNode
    modes: { band: BiquadFilterNode; freq: number }[]
    wow: GainNode
    tape: GainNode
    rush: BiquadFilterNode
    rushLevel: GainNode
    voices: GainNode
    voicesTone: BiquadFilterNode
    sources: AudioScheduledSourceNode[]
  } | null = null
  let nextCreak = 0
  let travelAt = -1
  let travelD = -1
  let travelS = -1

  const glide = (param: AudioParam, value: number, time: number) => {
    const t = ctx.currentTime
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t)
    else {
      const now = param.value
      param.cancelScheduledValues(t)
      param.setValueAtTime(now, t)
    }
    param.setTargetAtTime(value, t, time)
  }

  const ROOM = 1.5
  const HELD_VOICES = 0.2

  return {
    fall(wait, seconds) {
      // Shaping noise takes a moment. Do it now, while nothing moves, so that the landing doesn't stutter.
      ;[tapeBuffer, creaks, voicesBuffer].forEach((make, i) => window.setTimeout(make, 100 + i * 150))
      const t = ctx.currentTime + wait
      const end = t + seconds
      // wind past your ears: louder and brighter as you speed up, then gone at once
      const src = play(noiseBuffer, true, t - Math.min(wait, 0.6))
      const body = filter('lowpass', 120)
      body.frequency.setValueAtTime(120, t)
      body.frequency.exponentialRampToValueAtTime(1500, t + seconds * 0.6)
      body.frequency.exponentialRampToValueAtTime(420, end)
      const g = gain(0)
      g.gain.setValueAtTime(SILENT, t - Math.min(wait, 0.6))
      g.gain.exponentialRampToValueAtTime(0.03, t + 0.2)
      g.gain.exponentialRampToValueAtTime(0.24, t + seconds * 0.6)
      g.gain.setValueAtTime(0.24, end - 0.12)
      g.gain.exponentialRampToValueAtTime(SILENT, end)
      // it buffets
      const buffet = gain(0.75)
      const shake = play(noiseBuffer, true, t, 0.0006)
      const depth = gain(0.35)
      shake.connect(depth).connect(buffet.gain)
      src.connect(body).connect(buffet).connect(g)
      out(g, 1, 0.12)
      src.stop(end + 0.05)
      shake.stop(end + 0.05)
      // loose pages going by, thickest where the fall is fastest
      for (let at = 0.5; at < seconds - 0.3; ) {
        const speed = Math.sin((at / seconds) * Math.PI)
        page(t + at, (0.04 + 0.3 * speed) * rand(0.3, 1), rand(-1, 1), 0.6 + 0.5 * speed + rand(0, 0.25), 0.25)
        at += rand(0.05, 0.13) + 0.3 * (1 - speed) ** 2
      }
    },

    room() {
      if (place) return
      const t = ctx.currentTime
      const hush = filter('lowpass', 9000)
      const level = gain(0)
      level.gain.setValueAtTime(SILENT, t)
      level.gain.exponentialRampToValueAtTime(ROOM, t + 3.5)
      hush.connect(level)
      out(level, 1, 0.4)

      const noise = play(noiseBuffer, true)
      const air = filter('lowpass', 620)
      noise.connect(air).connect(gain(0.03)).connect(hush)

      // the hull rings a little with it, each part swelling in its own time
      const slow: AudioScheduledSourceNode[] = []
      const wander = (into: AudioParam, hz: number, amount: number) => {
        const lfo = ctx.createOscillator()
        lfo.frequency.value = hz
        lfo.connect(gain(amount)).connect(into)
        lfo.start(t)
        slow.push(lfo)
      }
      const wow = gain(0)
      const wobble = ctx.createOscillator()
      wobble.frequency.value = 0.55
      wobble.connect(wow)
      wobble.start(t)
      const modes = HULL.map((freq, i) => {
        const band = filter('bandpass', freq, 38)
        wow.connect(band.detune)
        const g = gain(0.36 / (1 + i * 0.55))
        wander(g.gain, 0.031 + i * 0.017, 0.2 / (1 + i * 0.55))
        noise.connect(band).connect(g)
        panned(g, i % 2 ? 0.55 : -0.55).connect(hush)
        return { band, freq }
      })

      const tapeSource = play(tapeBuffer(), true)
      const tape = gain(0)
      tapeSource.connect(filter('lowpass', 3200)).connect(tape).connect(hush)

      // air when you move
      const rushSource = play(noiseBuffer, true, t, 0.83)
      const rush = filter('lowpass', 300)
      const rushLevel = gain(0)
      rushSource.connect(rush).connect(rushLevel).connect(hush)

      // the voices skip `hush`: they are what you hear when the room goes quiet
      const voicesSource = play(voicesBuffer(), true)
      const voicesTone = filter('lowpass', 1300)
      const voices = gain(0)
      voicesSource.connect(voicesTone).connect(voices)
      out(voices, 0.8, 0.5)

      nextCreak = t + rand(7, 12)
      place = {
        hush, level, air, modes, wow, tape, rush, rushLevel, voices, voicesTone,
        sources: [noise, tapeSource, rushSource, voicesSource, wobble, ...slow],
      }
    },

    arrive() {
      const t = ctx.currentTime + 0.35 // the beat of nothing
      // the hull takes the weight, somewhere far below
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(74, t)
      o.frequency.exponentialRampToValueAtTime(41, t + 0.9)
      const g = gain(0)
      g.gain.setValueAtTime(SILENT, t)
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.05)
      g.gain.exponentialRampToValueAtTime(SILENT, t + 1.6)
      o.connect(g)
      out(g, 1, 0.7)
      o.start(t)
      o.stop(t + 1.7)
      const creak = gain(0.3)
      play(creakBuffer(), false, t + 0.1, 0.62).connect(creak)
      out(panned(creak, -0.3), 0.4, 1)
      // the pages that fell with you land
      for (let i = 0; i < 9; i++) page(t + 0.4 + i * 0.24 + rand(0, 0.2), 0.17 * (1 - i / 11), rand(-0.9, 0.9), rand(0.55, 0.85), 0.8)
    },

    travel(depth, speed) {
      if (!place) return
      const t = ctx.currentTime
      if (t > nextCreak) {
        // something shifts in the dark, never in answer to anything you did
        nextCreak = t + rand(13, 28)
        const g = gain(rand(0.12, 0.24))
        play(creakBuffer(), false, t, rand(0.55, 0.95)).connect(g)
        g.connect(gain(0.15)).connect(place.hush)
        panned(g, rand(-0.9, 0.9)).connect(reverb)
      }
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
      // back in time the recording wears out: duller, lower, hissing, unsteady
      glide(place.air.frequency, 620 - 340 * d, 0.4)
      place.modes.forEach(({ band, freq }) => glide(band.frequency, freq * Math.pow(2, (-5 * d) / 12), 0.6))
      glide(place.tape.gain, 0.17 * Math.pow(d, 1.6), 0.5)
      glide(place.wow.gain, 45 * d * d, 0.5)
      glide(place.rush.frequency, 260 + 900 * s, 0.15)
      glide(place.rushLevel.gain, 0.07 * Math.pow(s, 1.4), 0.15)
    },

    hold() {
      page(ctx.currentTime, 0.3, 0, 0.8, 0.25)
      if (!place) return
      glide(place.hush.frequency, 240, 0.25)
      glide(place.level.gain, ROOM * 0.6, 0.3)
      glide(place.voices.gain, HELD_VOICES, 1.2)
    },

    release() {
      if (!place) return
      glide(place.hush.frequency, 9000, 0.5)
      glide(place.level.gain, ROOM, 0.5)
      glide(place.voices.gain, 0, 0.2)
    },

    plunge() {
      // just air: a pitched swoop here sounded like an arcade effect
      gust(ctx.currentTime, 1.1, 0.22, 160, 1300)
      if (!place) return
      // the stacks fall away behind you
      glide(place.level.gain, 0, 0.3)
    },

    tunnel(seconds) {
      const t = ctx.currentTime
      const land = t + seconds * 0.8 // the title arrives a little before the end
      gust(t, seconds * 0.8, 0.16, 140, 800)
      if (place) {
        // the murmur of the book you were holding, now all around you
        const { voices, voicesTone } = place
        for (const [param, first, to] of [[voices.gain, 0.45, 1.3], [voicesTone.frequency, 1800, 5200]] as const) {
          const from = Math.max(0.01, param.value)
          param.cancelScheduledValues(t)
          param.setValueAtTime(from, t)
          param.exponentialRampToValueAtTime(first, t + 0.3)
          param.exponentialRampToValueAtTime(to, land - 0.08)
        }
        voices.gain.exponentialRampToValueAtTime(SILENT, land)
      }
      // and then one thing at a time: the title, and the only chord down here
      CHORD.forEach((freq, i) => {
        const at = land + 0.02 + i * 0.05
        const g = gain(0)
        g.gain.setValueAtTime(SILENT, at)
        g.gain.exponentialRampToValueAtTime(0.075 / (1 + i * 0.3), at + 0.28)
        g.gain.exponentialRampToValueAtTime(SILENT, at + 5)
        const o = ctx.createOscillator()
        o.frequency.value = freq
        o.detune.value = i % 2 ? 4 : -4
        o.connect(g)
        o.start(at)
        o.stop(at + 5.1)
        // breath on the note, so it belongs to the same air
        const breath = play(noiseBuffer, true, at)
        breath.connect(filter('bandpass', freq, 45)).connect(gain(2.2)).connect(g)
        breath.stop(at + 5.1)
        out(panned(g, (i / (CHORD.length - 1)) * 1.2 - 0.6), 0.6, 0.9)
      })
    },

    setEnabled(on) {
      glide(master.gain, on ? LEVEL : 0, 0.15)
      if (on && live?.state === 'suspended') void live.resume()
    },

    dispose() {
      if (!live || live.state === 'closed') return
      // the place is left at once; a chord still ringing follows you onto the page
      if (place) {
        glide(place.level.gain, 0, 0.2)
        glide(place.voices.gain, 0, 0.1)
      }
      master.gain.setTargetAtTime(0, ctx.currentTime + 0.4, 0.8)
      window.setTimeout(() => {
        place?.sources.forEach((s) => s.stop())
        if (live.state !== 'closed') void live.close()
      }, 4500)
    },
  }
}
