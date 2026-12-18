import { useEffect, useState } from 'react'
import type { View } from './views'

type Mix = { room: boolean; music: boolean; volume: number; muted: boolean }
const initial: Mix = { room: false, music: false, volume: .45, muted: false }
const cues = {
  turn: [392],
  toast: [392, 493.88, 587.33],
  gift: [659.25, 783.99, 987.77, 1318.51],
  arrival: [587.33, 880, 1174.66],
  cup: [783.99, 1046.5],
  glass: [1046.5],
}

// All audio is synthesized here. Two independently filtered noise beds,
// scattered ember pops, soft mallet overtones and an original eight-bar lullaby.
const score = [
  [48,67,76,72,67,0], [45,64,72,76,74,0], [41,60,69,72,76,79], [43,62,71,74,0,67],
  [48,64,72,79,76,0], [40,59,67,71,74,0], [41,60,69,76,74,72], [43,62,71,67,62,0],
]

function makeRoomAudio() {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  const ambient = ctx.createGain()
  const music = ctx.createGain()
  const fire = ctx.createGain()
  const air = ctx.createGain()
  const pan = ctx.createStereoPanner()
  master.gain.value = ambient.gain.value = music.gain.value = 0
  fire.gain.value = air.gain.value = 0
  master.connect(ctx.destination)
  music.connect(master)
  ambient.connect(master)
  fire.connect(pan).connect(ambient)
  air.connect(ambient)

  function bed(fireplace: boolean, seconds: number, output: GainNode) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let low = 0, gust = 0
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random() * 2 - 1
      low += (noise - low) * (fireplace ? .066 : .025)
      gust += (noise - gust) * .003
      const t = i / data.length
      const envelope = .73 + .17 * Math.sin(t * Math.PI * 6) + .1 * Math.sin(t * Math.PI * 16)
      data[i] = (low - gust) * envelope * Math.min(1,i/400,(data.length-1-i)/400)
    }
    if (fireplace) {
      for (let j = 0; j < 95; j++) {
        const start = Math.floor(Math.random() * (data.length - 2400))
        const volume = .05 + .54 * Math.random() ** 4
        const tail = 45 + 510 * Math.random()
        let value = 0
        for (let i = 0; i < 2200; i++) {
          value = value * .66 + (Math.random() - .5)
          data[start+i] += volume * value * Math.exp(-i / tail)
        }
      }
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(output)
    source.start()
  }
  bed(true, 9.7, fire)
  bed(false, 13.5, air)

  function note(hz: number, when: number, duration: number, level: number, bus: GainNode) {
    const volume = ctx.createGain()
    volume.gain.setValueAtTime(0, when)
    volume.gain.linearRampToValueAtTime(level, when + .018)
    volume.gain.exponentialRampToValueAtTime(.00001, when + duration)
    volume.connect(bus)
    for (const [partial, amount] of [[1,1],[2.004,.24],[3.012,.074],[5.31,.028]]) {
      const tone = ctx.createOscillator()
      const gain = ctx.createGain()
      gain.gain.value = amount
      tone.frequency.value = hz * partial
      tone.connect(gain).connect(volume)
      tone.start(when)
      tone.stop(when + duration + .03)
    }
  }
  let beat = 0
  let next = 0
  let mix = initial
  const clock = window.setInterval(() => {
    if (ctx.state !== 'running' || !mix.music || mix.muted) return
    next = Math.max(next, ctx.currentTime + .04)
    while (next < ctx.currentTime + .45) {
      const bar = score[Math.floor(beat / 6)]
      const midi = bar[beat % 6]
      const hz = 440 * 2 ** ((midi - 69) / 12)
      if (midi) {
        note(hz, next, 3.8, .115, music)
        if (beat % 6 === 0) note(hz * 1.5, next + .08, 4.2, .042, music)
      }
      next += beat % 2 ? .48 : .53
      beat = (beat + 1) % (score.length * 6)
    }
  }, 180)

  function ease(value: AudioParam, target: number, speed = .12) {
    value.setTargetAtTime(target, ctx.currentTime, speed)
  }
  function position(view: View) {
    const close = view === 'hearth' || view === 'stockings'
    ease(fire.gain, close ? .76 : view === 'window' ? .08 : .36, .4)
    ease(pan.pan, close ? 0 : view === 'room' ? -.38 : -.65, .45)
    ease(air.gain, view === 'window' ? .47 : .1, .34)
  }
  function apply(settings: Mix) {
    mix = settings
    ease(master.gain, mix.muted ? 0 : mix.volume, .028)
    ease(ambient.gain, mix.room ? 1 : 0, .045)
    ease(music.gain, mix.music ? 1 : 0, .085)
    return visibility()
  }
  function visibility() {
    if (document.hidden || mix.muted || !mix.volume || (!mix.music && !mix.room)) return ctx.suspend()
    return ctx.resume()
  }
  const onVisibility = () => { void visibility().catch(() => {}) }
  document.addEventListener('visibilitychange', onVisibility)
  return {
    apply, position,
    cue(which: keyof typeof cues) {
      if (!mix.room || mix.muted || ctx.state !== 'running') return
      cues[which].forEach((hz,i) => note(hz, ctx.currentTime + .025 + i*.135,
        which === 'turn' ? .3 : 1.82, which === 'turn' ? .055 : .106, ambient))
    },
    close() {
      clearInterval(clock)
      document.removeEventListener('visibilitychange', onVisibility)
      void ctx.close()
    },
  }
}

let player: ReturnType<typeof makeRoomAudio> | undefined
export function playCue(which: keyof typeof cues) { player?.cue(which) }

export function useSound(view: View) {
  const [mix, setMix] = useState(initial)
  const [failed, setFailed] = useState(false)
  const fail = () => setFailed(true)
  useEffect(() => () => {
    player?.close()
    player = undefined
  }, [])
  useEffect(() => { player?.position(view) }, [view])

  function change(next: Partial<Mix>) {
    const state = { ...mix, ...next }
    try {
      // Construct and resume synchronously from the visitor's gesture.
      if (!player && (state.room || state.music)) {
        player = makeRoomAudio()
        player.position(view)
      }
      if (!state.room && !state.music) state.muted = false
      if (player) void player.apply(state).catch(fail)
      setMix(state)
    } catch { fail() }
  }
  return { mix, change, failed }
}
