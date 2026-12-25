import { useLayoutEffect, useRef } from 'react'
import {
  gestureSequences,
  idlePose,
  poseIds,
  type Emphasis,
  type SectionId,
} from '../data/narrative'
import type { LipSample } from './visemes'
import { REST_LIP } from './visemes'
import { createPerformance, stepPerformance, type MotionFrame } from './performance'
import { faceNeedsPaint, paintFace } from './paintFace'
import { FRAME_H, FRAME_W, facePose, type FacePose } from './poses'

type PixarAvatarProps = {
  sectionId: SectionId
  emphasis: Emphasis
  lipRef: { current: LipSample }
  compact: boolean
}

type LoadedPose = {
  pose: FacePose
  image: HTMLImageElement
  pixels: Uint8ClampedArray
}

const GESTURE_HOLD_S = 2.85
const SPEECH_HOLD_S = 0.28

function loadPose(emphasis: Emphasis): Promise<LoadedPose> {
  const pose = facePose(emphasis)
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        reject(new Error('canvas'))
        return
      }
      ctx.drawImage(image, 0, 0)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      resolve({ pose, image, pixels })
    }
    image.onerror = () => reject(new Error(pose.src))
    image.src = pose.src
  })
}

function drawShadow(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const cx = width * 0.5
  const cy = height - Math.max(6, height * 0.035)
  ctx.save()
  ctx.fillStyle = 'rgba(48, 36, 24, 0.16)'
  ctx.beginPath()
  ctx.ellipse(cx, cy, width * 0.22, Math.max(4, height * 0.018), 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawFigure(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  frameW: number,
  frameH: number,
  motion: MotionFrame,
  poseKey: 'from' | 'to',
  alpha: number,
  bounceBoost: number,
  poseScale = 1,
) {
  const sw = FRAME_W
  const sh = FRAME_H
  const fit = Math.min(frameW / sw, frameH / sh)
  const dw = sw * fit
  const dh = sh * fit
  const dx = (frameW - dw) / 2
  const baseY = frameH - dh - Math.max(2, frameH * 0.01)
  const emphasis = poseKey === 'to' ? motion.to : motion.from
  const wave = emphasis === 'welcome' ? 1 : 0
  const ox = (motion.sway * (0.45 + wave * 0.35) + motion.lean * sh * 0.28) * fit
  const oy = (motion.nod * 0.38 + (motion.bounce + bounceBoost) * 0.46 + motion.breath * 0.16) * fit
  const breath = (1 + motion.breath * 0.0009 + bounceBoost * 0.00055) * poseScale
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
  ctx.translate(dx + dw / 2 + ox, baseY + dh)
  ctx.scale(breath, breath)
  ctx.translate(-dw / 2, -dh + oy / breath)
  ctx.drawImage(source, 0, 0, sw, sh, 0, 0, dw, dh)
  ctx.restore()
}

function sectionPriority(sectionId: SectionId, opening: Emphasis): Emphasis[] {
  const sequence = gestureSequences[sectionId]
  const ordered: Emphasis[] = [opening, idlePose]
  for (const pose of sequence) {
    if (!ordered.includes(pose)) ordered.push(pose)
  }
  return ordered
}

export function PixarAvatar({ sectionId, emphasis, lipRef, compact }: PixarAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sectionRef = useRef(sectionId)
  const emphasisRef = useRef(emphasis)
  const compactRef = useRef(compact)
  sectionRef.current = sectionId
  emphasisRef.current = emphasis
  compactRef.current = compact

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let alive = true
    let raf = 0
    let started = false
    const poses = new Map<Emphasis, LoadedPose>()
    const pending = new Map<Emphasis, Promise<void>>()
    const plates = new Map<Emphasis, HTMLCanvasElement>()
    const scratches = new Map<Emphasis, Uint8ClampedArray>()
    const imageData = new Map<Emphasis, ImageData>()
    const perf = createPerformance(emphasisRef.current)
    let last = performance.now()
    let lastDrawn: Emphasis | null = null
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const gesture = {
      section: sectionRef.current,
      index: 0,
      hold: GESTURE_HOLD_S,
      speaking: false,
      silence: 0,
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.max(1, Math.round(rect.width * dpr))
      const h = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }

    const plateFor = (id: Emphasis, loaded: LoadedPose) => {
      let plate = plates.get(id)
      if (!plate) {
        plate = document.createElement('canvas')
        plate.width = loaded.image.naturalWidth
        plate.height = loaded.image.naturalHeight
        plates.set(id, plate)
        scratches.set(id, new Uint8ClampedArray(loaded.pixels.length))
        imageData.set(id, new ImageData(plate.width, plate.height))
      }
      return plate
    }

    const renderPlate = (id: Emphasis, frame: MotionFrame) => {
      const loaded = poses.get(id)
      if (!loaded) return null
      const plate = plateFor(id, loaded)
      const plateCtx = plate.getContext('2d')
      if (!plateCtx) return null
      const shape = frame.mouth
      const blink = frame.blink
      if (!faceNeedsPaint(shape, blink)) {
        plateCtx.clearRect(0, 0, plate.width, plate.height)
        plateCtx.drawImage(loaded.image, 0, 0)
        return plate
      }
      const scratch = scratches.get(id)
      const packed = imageData.get(id)
      if (!scratch || !packed) return null
      const painted = paintFace(loaded.pixels, plate.width, plate.height, loaded.pose, shape, blink, scratch)
      packed.data.set(painted)
      plateCtx.putImageData(packed, 0, 0)
      return plate
    }

    const ensurePose = (id: Emphasis) => {
      if (poses.has(id)) return Promise.resolve()
      const existing = pending.get(id)
      if (existing) return existing
      const task = loadPose(id)
        .then((loaded) => {
          if (alive) poses.set(id, loaded)
        })
        .catch(() => undefined)
        .finally(() => {
          pending.delete(id)
        })
      pending.set(id, task)
      return task
    }

    const pickGesture = (speaking: boolean, dt: number, reduceMotion: boolean): Emphasis => {
      const section = sectionRef.current
      const sequence = gestureSequences[section]
      if (section !== gesture.section) {
        gesture.section = section
        gesture.index = 0
        gesture.hold = GESTURE_HOLD_S
      }
      if (!speaking) {
        gesture.silence += dt
        if (gesture.speaking && gesture.silence < SPEECH_HOLD_S) {
          return sequence[gesture.index] ?? emphasisRef.current
        }
        gesture.speaking = false
        gesture.index = 0
        gesture.hold = GESTURE_HOLD_S
        return idlePose
      }
      gesture.silence = 0
      if (!gesture.speaking) {
        gesture.speaking = true
        gesture.index = 0
        gesture.hold = GESTURE_HOLD_S
        return sequence[0] ?? emphasisRef.current
      }
      if (reduceMotion) return sequence[0] ?? emphasisRef.current
      gesture.hold -= dt
      if (gesture.hold <= 0 && gesture.index < sequence.length - 1) {
        gesture.index += 1
        gesture.hold = GESTURE_HOLD_S
      }
      return sequence[gesture.index] ?? emphasisRef.current
    }

    const frame = (now: number) => {
      if (!alive) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      resize()
      const sample = lipRef.current ?? REST_LIP
      const reduceMotion = motionQuery.matches
      const wanted = pickGesture(sample.speaking, dt, reduceMotion)
      void ensurePose(wanted)
      const sequence = gestureSequences[sectionRef.current]
      const upcoming = sequence[Math.min(gesture.index + 1, sequence.length - 1)]
      if (upcoming) void ensurePose(upcoming)
      void ensurePose(idlePose)

      const fallback =
        lastDrawn && poses.has(lastDrawn)
          ? lastDrawn
          : poses.has(emphasisRef.current)
            ? emphasisRef.current
            : wanted
      const available = poses.has(wanted) ? wanted : fallback
      const motionScale = compactRef.current ? 0.72 : 1
      const motion = stepPerformance(perf, sample, available, now / 1000, dt, reduceMotion)
      const scaled: MotionFrame = {
        ...motion,
        breath: motion.breath * motionScale,
        nod: motion.nod * motionScale,
        sway: motion.sway * motionScale,
        bounce: motion.bounce * motionScale,
        lean: motion.lean * motionScale,
      }

      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)
      drawShadow(ctx, w, h)

      const mix = scaled.mix
      const bounceBoost = mix < 1 ? Math.sin(mix * Math.PI) * 8 : 0
      const fromPlate = mix < 0.995 ? renderPlate(scaled.from, scaled) : null
      const toPlate = renderPlate(scaled.to, scaled)
      if (fromPlate && toPlate && mix < 0.995) {
        // Dip through a clear midpoint so two full-body poses never overlap.
        const dip = Math.sin(mix * Math.PI)
        const poseScale = 1 - 0.038 * dip
        if (mix < 0.5) {
          const t = mix / 0.5
          drawFigure(ctx, fromPlate, w, h, scaled, 'from', 1 - t, bounceBoost * (1 - t), poseScale)
        } else {
          const t = (mix - 0.5) / 0.5
          drawFigure(ctx, toPlate, w, h, scaled, 'to', t, bounceBoost * t, poseScale)
        }
      } else if (toPlate) {
        drawFigure(ctx, toPlate, w, h, scaled, 'to', 1, bounceBoost)
      } else if (fromPlate) {
        drawFigure(ctx, fromPlate, w, h, scaled, 'from', 1, 0)
      }
      if (toPlate || fromPlate) lastDrawn = scaled.to
      raf = requestAnimationFrame(frame)
    }

    const start = () => {
      if (!alive || started) return
      started = true
      raf = requestAnimationFrame(frame)
    }

    const opening = emphasisRef.current
    const priority = sectionPriority(sectionRef.current, opening)
    void Promise.all([ensurePose(opening), ensurePose(idlePose)]).then(() => {
      start()
      priority.forEach((id) => {
        void ensurePose(id)
      })
    })

    const idle = window.requestIdleCallback?.bind(window)
    const preloadRest = () => {
      poseIds.forEach((id) => {
        void ensurePose(id)
      })
    }
    if (idle) idle(preloadRest)
    else window.setTimeout(preloadRest, 280)

    const onResize = () => resize()
    window.addEventListener('resize', onResize)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [lipRef])

  return (
    <canvas
      ref={canvasRef}
      className="pixar-avatar"
      role="img"
      aria-label="Chintan presenting the portfolio"
    />
  )
}
