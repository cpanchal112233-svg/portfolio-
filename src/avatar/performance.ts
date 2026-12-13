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
}

const REST_MOUTH: MouthShape = { jaw: 0, width: 1, round: 0, teeth: 0, smile: 1 }

function presetFor(viseme: VisemeId): MouthShape {
  switch (viseme) {
    case 'smile':
      return { jaw: 0.08, width: 1.02, round: 0, teeth: 0.25, smile: 1 }
    case 'slight':
      return { jaw: 0.4, width: 1, round: 0.05, teeth: 0.55, smile: 0.62 }
    case 'ah':
      return { jaw: 1, width: 0.98, round: 0.1, teeth: 0.8, smile: 0.2 }
    case 'ee':
      return { jaw: 0.52, width: 1.28, round: 0, teeth: 1, smile: 0.72 }
    case 'oo':
      return { jaw: 0.78, width: 0.58, round: 1, teeth: 0.08, smile: 0.04 }
    case 'teeth':
      return { jaw: 0.34, width: 1.12, round: 0, teeth: 1, smile: 0.34 }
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
  return { ...preset, jaw: preset.jaw * (0.28 + 0.72 * shaped) }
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
  }
  state.mix = reduceMotion ? 1 : Math.min(1, state.mix + dt / 0.36)

  const goal = mouthGoal(sample)
  if (sample.speaking && sample.viseme !== state.viseme) {
    state.viseme = sample.viseme
    state.overshoot = 0.14
  }
  if (!sample.speaking) state.viseme = 'smile'
  state.overshoot *= Math.exp(-14 * dt)

  const closing = goal.jaw < state.mouth.jaw
  state.mouth = {
    jaw: damp(state.mouth.jaw, goal.jaw * (1 + state.overshoot), closing ? 26 : 15, dt),
    width: damp(state.mouth.width, goal.width, 16, dt),
    round: damp(state.mouth.round, goal.round, 18, dt),
    teeth: damp(state.mouth.teeth, goal.teeth, 20, dt),
    smile: damp(state.mouth.smile, goal.smile, 12, dt),
  }

  if (state.blinkPhase === 'wait') {
    state.blinkWait -= dt
    if (state.blinkWait <= 0) state.blinkPhase = 'close'
  } else if (state.blinkPhase === 'close') {
    state.blink = Math.min(1, state.blink + dt / 0.07)
    if (state.blink >= 1) {
      state.blink = 1
      state.blinkPhase = 'hold'
      state.blinkHold = 0.06
    }
  } else if (state.blinkPhase === 'hold') {
    state.blinkHold -= dt
    if (state.blinkHold <= 0) state.blinkPhase = 'open'
  } else {
    state.blink = Math.max(0, state.blink - dt / 0.11)
    if (state.blink <= 0) {
      state.blink = 0
      if (state.doubleBlink) {
        state.doubleBlink = false
        state.blinkPhase = 'close'
      } else {
        state.blinkPhase = 'wait'
        state.blinkWait = 2.2 + Math.random() * 2.1
        state.doubleBlink = Math.random() < 0.25
      }
    }
  }

  if (sample.speaking && sample.energy > 0.55 && state.prevEnergy <= 0.55) state.nodImpulse = 1
  state.prevEnergy = sample.energy
  state.nodImpulse *= Math.exp(-7.5 * dt)

  const talk = sample.speaking ? sample.energy : 0
  const calm = reduceMotion ? 0.25 : 1
  const wave = emphasis === 'welcome' ? 1 : 0
  const breath = Math.sin(time * 1.45) * (8 + talk * 3) * calm
  const nod =
    (Math.sin(time * 1.2) * 3.2 + Math.sin(time * 3.05) * (1.4 + talk * 7) + state.nodImpulse * 11) * calm
  const sway = Math.sin(time * (wave ? 2.1 : 0.42)) * (wave ? 7 : 5) * calm
  const bounce = Math.sin(time * 3.15) * talk * 6 * calm
  const lean = Math.sin(time * 0.55) * (wave ? 0.012 : 0.005) * calm
  const dip = Math.sin(Math.min(1, state.mix) * Math.PI) * 10 * calm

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
