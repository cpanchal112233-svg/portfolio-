import type { Emphasis } from '../data/narrative'
import type { LipSample, VisemeId } from './visemes'

export type MouthShape = {
  jaw: number
  width: number
  round: number
  teeth: number
  smile: number
}

export type MotionFrame = {
  mouth: MouthShape
  blink: number
  breath: number
  nod: number
  sway: number
  bounce: number
  lean: number
  talk: number
  from: Emphasis
  to: Emphasis
  mix: number
}

type PerformanceState = {
  mouth: MouthShape
  viseme: VisemeId
  overshoot: number
  blink: number
  blinkPhase: 'wait' | 'close' | 'hold' | 'open'
  blinkWait: number
  blinkHold: number
  doubleBlink: boolean
  nodImpulse: number
  prevEnergy: number
  from: Emphasis
  to: Emphasis
  mix: number
  gestureKick: number
}

const REST_MOUTH: MouthShape = { jaw: 0, width: 1, round: 0, teeth: 0, smile: 1 }
const CROSSFADE_S = 0.24

function presetFor(viseme: VisemeId): MouthShape {
  switch (viseme) {
    case 'smile':
      return { jaw: 0.07, width: 1.08, round: 0, teeth: 0.04, smile: 1 }
    case 'slight':
      return { jaw: 0.42, width: 1.04, round: 0.04, teeth: 0.62, smile: 0.58 }
    case 'ah':
      return { jaw: 1, width: 1.12, round: 0.04, teeth: 0.9, smile: 0.12 }
    case 'ee':
      return { jaw: 0.46, width: 1.56, round: 0, teeth: 1, smile: 0.82 }
    case 'oo':
      return { jaw: 0.94, width: 0.36, round: 1, teeth: 0.02, smile: 0.02 }
    case 'teeth':
      return { jaw: 0.28, width: 1.24, round: 0, teeth: 1, smile: 0.22 }
    default: {
      const exhaustive: never = viseme
      return exhaustive
    }
  }
}

function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

function mouthGoal(sample: LipSample): MouthShape {
  if (!sample.speaking) return REST_MOUTH
  const preset = presetFor(sample.viseme)
  const shaped = Math.min(1, Math.max(0, sample.jaw))
  if (sample.viseme === 'smile') return { ...preset, jaw: 0.06 }
  const jaw = Math.min(1, preset.jaw * (0.22 + 0.78 * shaped) * 1.3)
  return { ...preset, jaw }
}

export function createPerformance(emphasis: Emphasis): PerformanceState {
  return {
    mouth: { ...REST_MOUTH },
    viseme: 'smile',
    overshoot: 0,
    blink: 0,
    blinkPhase: 'wait',
    blinkWait: 0.7,
    blinkHold: 0,
    doubleBlink: false,
    nodImpulse: 0,
    prevEnergy: 0,
    from: emphasis,
    to: emphasis,
    mix: 1,
    gestureKick: 0,
  }
}

export function stepPerformance(
  state: PerformanceState,
  sample: LipSample,
  emphasis: Emphasis,
  time: number,
  dt: number,
  reduceMotion: boolean,
): MotionFrame {
  if (emphasis !== state.to) {
    state.from = state.mix > 0.92 ? state.to : state.from
    state.to = emphasis
    state.mix = 0
    state.gestureKick = 1
  }
  state.mix = reduceMotion ? 1 : Math.min(1, state.mix + dt / CROSSFADE_S)
  state.gestureKick *= Math.exp(-8.5 * dt)

  const goal = mouthGoal(sample)
  if (sample.speaking && sample.viseme !== state.viseme) {
    state.viseme = sample.viseme
    state.overshoot = 0.18
  }
  if (!sample.speaking) state.viseme = 'smile'
  state.overshoot *= Math.exp(-13 * dt)

  const closing = goal.jaw < state.mouth.jaw
  state.mouth = {
    jaw: damp(state.mouth.jaw, Math.min(1, goal.jaw * (1 + state.overshoot)), closing ? 28 : 16, dt),
    width: damp(state.mouth.width, goal.width, 18, dt),
    round: damp(state.mouth.round, goal.round, 20, dt),
    teeth: damp(state.mouth.teeth, goal.teeth, 22, dt),
    smile: damp(state.mouth.smile, goal.smile, 13, dt),
  }

  if (state.blinkPhase === 'wait') {
    state.blinkWait -= dt
    if (state.blinkWait <= 0) state.blinkPhase = 'close'
  } else if (state.blinkPhase === 'close') {
    state.blink = Math.min(1, state.blink + dt / 0.065)
    if (state.blink >= 1) {
      state.blink = 1
      state.blinkPhase = 'hold'
      state.blinkHold = 0.055
    }
  } else if (state.blinkPhase === 'hold') {
    state.blinkHold -= dt
    if (state.blinkHold <= 0) state.blinkPhase = 'open'
  } else {
    state.blink = Math.max(0, state.blink - dt / 0.1)
    if (state.blink <= 0) {
      state.blink = 0
      if (state.doubleBlink) {
        state.doubleBlink = false
        state.blinkPhase = 'close'
      } else {
        state.blinkPhase = 'wait'
        state.blinkWait = 2.1 + Math.random() * 2.2
        state.doubleBlink = Math.random() < 0.28
      }
    }
  }

  if (sample.speaking && sample.energy > 0.5 && state.prevEnergy <= 0.5) state.nodImpulse = 1
  state.prevEnergy = sample.energy
  state.nodImpulse *= Math.exp(-6.8 * dt)

  const talk = sample.speaking ? sample.energy : 0
  const calm = reduceMotion ? 0.22 : 1
  const wave = emphasis === 'welcome' ? 1 : 0
  const breath = Math.sin(time * 1.45) * (8.5 + talk * 4.2) * calm
  const nod =
    (Math.sin(time * 1.15) * 3.6 +
      Math.sin(time * 3.2) * (1.8 + talk * 10.5) +
      state.nodImpulse * 14 +
      Math.sin(time * 2.05) * talk * 3.4) *
    calm
  const sway = Math.sin(time * (wave ? 2.15 : 0.48)) * (wave ? 8 : 6.4) * calm + talk * Math.sin(time * 1.7) * 2.4 * calm
  const bounce = Math.sin(time * 3.2) * talk * 8.2 * calm + state.gestureKick * 11 * calm
  const lean =
    (Math.sin(time * 0.52) * (wave ? 0.014 : 0.007) + talk * 0.01 * Math.sin(time * 1.35)) * calm
  const dip = Math.sin(Math.min(1, state.mix) * Math.PI) * 12 * calm

  return {
    mouth: state.mouth,
    blink: state.blink,
    breath,
    nod: nod + dip,
    sway,
    bounce,
    lean,
    talk,
    from: state.from,
    to: state.to,
    mix: ease(state.mix),
  }
}

function ease(t: number) {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}
