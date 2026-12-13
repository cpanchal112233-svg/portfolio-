import type { Emphasis } from '../data/narrative'
import type { LipSample, VisemeId } from './visemes'
import { clamp01 } from './visemes'
import type { MouthParams } from './mouth'

export type HandPose = 'rest' | 'open' | 'point'

export type Glance = 'left' | 'up'

type PoseTarget = {
  rShoulder: number
  rElbow: number
  rWrist: number
  rHand: HandPose
  lShoulder: number
  lElbow: number
  lWrist: number
  lHand: HandPose
  lean: number
  headTilt: number
  headTurn: number
}

export type RigSnapshot = {
  mouth: MouthParams
  blink: number
  glanceX: number
  glanceY: number
  brow: number
  headTilt: number
  headNod: number
  headTurn: number
  bodyX: number
  bodyRot: number
  breath: number
  rShoulder: number
  rElbow: number
  rWrist: number
  rHand: HandPose
  lShoulder: number
  lElbow: number
  lWrist: number
  lHand: HandPose
  jawDrop: number
  smileLine: number
  viseme: VisemeId
  speaking: boolean
}

export type RigState = {
  mouth: MouthParams
  viseme: VisemeId
  overshoot: number
  blink: number
  blinkPhase: 'wait' | 'close' | 'hold' | 'open'
  blinkWait: number
  blinkHold: number
  doubleBlink: boolean
  glanceX: number
  glanceY: number
  saccadeX: number
  saccadeY: number
  glanceWait: number
  brow: number
  headTilt: number
  headTurn: number
  bodyX: number
  rShoulder: number
  rElbow: number
  rWrist: number
  lShoulder: number
  lElbow: number
  lWrist: number
  rHand: HandPose
  lHand: HandPose
  nodImpulse: number
  prevEnergy: number
}

const POSES: Record<Emphasis, PoseTarget> = {
  welcome: {
    rShoulder: 146,
    rElbow: 16,
    rWrist: -8,
    rHand: 'open',
    lShoulder: -10,
    lElbow: 14,
    lWrist: 0,
    lHand: 'rest',
    lean: -2,
    headTilt: -4,
    headTurn: -3,
  },
  point: {
    rShoulder: 78,
    rElbow: -18,
    rWrist: 4,
    rHand: 'point',
    lShoulder: -16,
    lElbow: 18,
    lWrist: 0,
    lHand: 'rest',
    lean: 5,
    headTilt: 3,
    headTurn: -8,
  },
  present: {
    rShoulder: 58,
    rElbow: 26,
    rWrist: -14,
    rHand: 'open',
    lShoulder: -56,
    lElbow: -22,
    lWrist: 12,
    lHand: 'open',
    lean: 1,
    headTilt: -1,
    headTurn: -2,
  },
  reflect: {
    rShoulder: 112,
    rElbow: 78,
    rWrist: 16,
    rHand: 'rest',
    lShoulder: -12,
    lElbow: 16,
    lWrist: 0,
    lHand: 'rest',
    lean: -3,
    headTilt: 9,
    headTurn: 5,
  },
  invite: {
    rShoulder: 46,
    rElbow: 18,
    rWrist: -18,
    rHand: 'open',
    lShoulder: -44,
    lElbow: -16,
    lWrist: 16,
    lHand: 'open',
    lean: 2,
    headTilt: -2,
    headTurn: 0,
  },
}

function poseFor(emphasis: Emphasis): PoseTarget {
  switch (emphasis) {
    case 'welcome':
    case 'point':
    case 'present':
    case 'reflect':
    case 'invite':
      return POSES[emphasis]
    default: {
      const exhaustive: never = emphasis
      return exhaustive
    }
  }
}

function presetFor(viseme: VisemeId): MouthParams {
  switch (viseme) {
    case 'smile':
      return { jaw: 0.05, width: 1.14, round: 0, teeth: 0.22, press: 0.42, smile: 1 }
    case 'slight':
      return { jaw: 0.34, width: 1.02, round: 0.04, teeth: 0.48, press: 0, smile: 0.62 }
    case 'ah':
      return { jaw: 1, width: 0.96, round: 0.16, teeth: 0.78, press: 0, smile: 0.22 }
    case 'ee':
      return { jaw: 0.4, width: 1.42, round: 0, teeth: 1, press: 0, smile: 0.8 }
    case 'oo':
      return { jaw: 0.66, width: 0.56, round: 1, teeth: 0.05, press: 0, smile: 0.05 }
    case 'teeth':
      return { jaw: 0.24, width: 1.2, round: 0, teeth: 1, press: 0.48, smile: 0.32 }
    default: {
      const exhaustive: never = viseme
      return exhaustive
    }
  }
}

function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

const REST_FACE: MouthParams = {
  jaw: 0.2,
  width: 1.16,
  round: 0,
  teeth: 0.72,
  press: 0.02,
  smile: 1,
}

function mouthGoal(sample: LipSample): MouthParams {
  if (!sample.speaking) return REST_FACE
  const preset = presetFor(sample.viseme)
  const shaped = clamp01(sample.jaw)
  return {
    ...preset,
    jaw: preset.jaw * (0.22 + 0.78 * shaped),
  }
}

export function createRig(emphasis: Emphasis): RigState {
  const pose = poseFor(emphasis)
  return {
    mouth: { jaw: 0.2, width: 1.16, round: 0, teeth: 0.72, press: 0.02, smile: 1 },
    viseme: 'smile',
    overshoot: 0,
    blink: 0,
    blinkPhase: 'wait',
    blinkWait: 0.65,
    blinkHold: 0,
    doubleBlink: false,
    glanceX: -2,
    glanceY: 0.4,
    saccadeX: 0,
    saccadeY: 0,
    glanceWait: 0.8,
    brow: 1,
    headTilt: pose.headTilt,
    headTurn: pose.headTurn,
    bodyX: 0,
    rShoulder: pose.rShoulder,
    rElbow: pose.rElbow,
    rWrist: pose.rWrist,
    lShoulder: pose.lShoulder,
    lElbow: pose.lElbow,
    lWrist: pose.lWrist,
    rHand: pose.rHand,
    lHand: pose.lHand,
    nodImpulse: 0,
    prevEnergy: 0,
  }
}

export function stepRig(
  state: RigState,
  sample: LipSample,
  emphasis: Emphasis,
  glance: Glance,
  time: number,
  dt: number,
): RigSnapshot {
  const pose = poseFor(emphasis)
  const goal = mouthGoal(sample)
  if (sample.speaking && sample.viseme !== state.viseme) {
    state.viseme = sample.viseme
    state.overshoot = 0.16
  }
  if (!sample.speaking) state.viseme = 'smile'
  state.overshoot *= Math.exp(-14 * dt)

  const closing = goal.jaw < state.mouth.jaw
  const jawLambda = closing ? 28 : 16
  state.mouth = {
    jaw: damp(state.mouth.jaw, goal.jaw * (1 + state.overshoot), jawLambda, dt),
    width: damp(state.mouth.width, goal.width * (1 + state.overshoot * 0.12), 18, dt),
    round: damp(state.mouth.round, goal.round, 20, dt),
    teeth: damp(state.mouth.teeth, goal.teeth, 22, dt),
    press: damp(state.mouth.press, goal.press, 24, dt),
    smile: damp(state.mouth.smile, goal.smile, 14, dt),
  }

  if (state.blinkPhase === 'wait') {
    state.blinkWait -= dt
    if (state.blinkWait <= 0) state.blinkPhase = 'close'
  } else if (state.blinkPhase === 'close') {
    state.blink = Math.min(1, state.blink + dt / 0.07)
    if (state.blink >= 1) {
      state.blink = 1
      state.blinkPhase = 'hold'
      state.blinkHold = 0.07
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
        state.blinkWait = 2.4 + Math.random() * 1.8
        state.doubleBlink = Math.random() < 0.28
      }
    }
  }

  state.glanceWait -= dt
  if (state.glanceWait <= 0) {
    state.glanceWait = 1.15 + Math.random() * 1.9
    state.saccadeX = (Math.random() - 0.5) * 3.4
    state.saccadeY = (Math.random() - 0.4) * 2.4
  }
  const baseX = glance === 'left' ? -3.6 : -1.5
  const baseY = glance === 'up' ? -3.1 : 0.5
  const talkBias = sample.speaking ? (glance === 'up' ? -0.4 : -0.9) : 0
  state.glanceX = damp(state.glanceX, baseX + state.saccadeX + talkBias, 7, dt)
  state.glanceY = damp(state.glanceY, baseY + state.saccadeY, 7, dt)

  const emphasisLift = sample.speaking ? sample.emphasis * 9 + sample.energy * 2.2 : 0
  state.brow = damp(state.brow, 1.2 + emphasisLift, 10, dt)

  state.rShoulder = damp(state.rShoulder, pose.rShoulder, 3.4, dt)
  state.rElbow = damp(state.rElbow, pose.rElbow, 3.6, dt)
  state.rWrist = damp(state.rWrist, pose.rWrist, 4, dt)
  state.lShoulder = damp(state.lShoulder, pose.lShoulder, 3.4, dt)
  state.lElbow = damp(state.lElbow, pose.lElbow, 3.6, dt)
  state.lWrist = damp(state.lWrist, pose.lWrist, 4, dt)
  state.headTilt = damp(state.headTilt, pose.headTilt, 5, dt)
  state.headTurn = damp(state.headTurn, pose.headTurn, 5, dt)
  state.rHand = pose.rHand
  state.lHand = pose.lHand

  if (sample.speaking && sample.energy > 0.52 && state.prevEnergy <= 0.52) state.nodImpulse = 1
  state.prevEnergy = sample.energy
  state.nodImpulse *= Math.exp(-7.5 * dt)

  const talk = sample.speaking ? sample.energy : 0
  const beat = Math.sin(time * 2.65)
  const waving = emphasis === 'welcome'
  const flap = waving ? Math.sin(time * 5.4) : 0
  const explain = emphasis === 'present' || emphasis === 'invite' ? 1 : 0.45
  const shoulderTalk = waving ? flap * 10 : beat * (3 + talk * 12 * explain)

  const breath = Math.sin(time * 1.45) * (3.4 + talk * 1.6)
  const sway = Math.sin(time * 0.42) * 9

  return {
    mouth: state.mouth,
    blink: state.blink,
    glanceX: state.glanceX,
    glanceY: state.glanceY,
    brow: state.brow,
    headTilt: state.headTilt + Math.sin(time * 0.55) * 2.2 + Math.sin(time * 1.8) * talk * 2.4,
    headNod: Math.sin(time * 1.25) * 2.4 + Math.sin(time * 3.15) * (1.8 + talk * 7) + state.nodImpulse * 11,
    headTurn: state.headTurn + Math.sin(time * 0.37) * 2.4,
    bodyX: sway,
    bodyRot: pose.lean * 0.45 + Math.sin(time * 0.42) * -1.1,
    breath,
    rShoulder: state.rShoulder + shoulderTalk + sample.emphasis * 8,
    rElbow: state.rElbow + (waving ? flap * (18 + talk * 10) : Math.sin(time * 2.65 + 0.5) * talk * 10),
    rWrist: state.rWrist + (waving ? flap * 28 : Math.sin(time * 2.2) * talk * 8),
    rHand: state.rHand,
    lShoulder: state.lShoulder - (explain ? beat * (2 + talk * 8) : Math.sin(time * 0.7) * 1.5),
    lElbow: state.lElbow + Math.cos(time * 2.4) * talk * 6 * explain,
    lWrist: state.lWrist + (emphasis === 'invite' ? Math.sin(time * 1.8) * 6 : 0),
    lHand: state.lHand,
    jawDrop: state.mouth.jaw * 11,
    smileLine: state.mouth.smile * (0.35 + state.mouth.jaw * 0.2),
    viseme: state.viseme,
    speaking: sample.speaking,
  }
}
