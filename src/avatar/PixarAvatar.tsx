import { useLayoutEffect, useRef } from 'react'
import type { Emphasis } from '../data/narrative'
import type { LipSample } from './visemes'
import { REST_LIP } from './visemes'
import { createPerformance, stepPerformance, type MotionFrame } from './performance'
import { faceNeedsPaint, paintFace } from './paintFace'
import { FRAME_H, FRAME_W, facePose, type FacePose } from './poses'

type PixarAvatarProps = {
  emphasis: Emphasis
  lipRef: { current: LipSample }
  compact: boolean
}

type LoadedPose = {
  pose: FacePose
  image: HTMLImageElement
  pixels: Uint8ClampedArray
}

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
  const oy = (motion.nod * 0.34 + motion.bounce * 0.4 + motion.breath * 0.16) * fit
  const breath = 1 + motion.breath * 0.00085
  ctx.save()
  ctx.translate(dx + dw / 2 + ox, baseY + dh)
  ctx.scale(breath, breath)
  ctx.translate(-dw / 2, -dh + oy / breath)
  ctx.drawImage(source, 0, 0, sw, sh, 0, 0, dw, dh)
  ctx.restore()
}

export function PixarAvatar({ emphasis, lipRef, compact }: PixarAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const emphasisRef = useRef(emphasis)
  const compactRef = useRef(compact)
  emphasisRef.current = emphasis
  compactRef.current = compact

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let alive = true
    let raf = 0
    const poses = new Map<Emphasis, LoadedPose>()
    const plates = new Map<Emphasis, HTMLCanvasElement>()
    const scratches = new Map<Emphasis, Uint8ClampedArray>()
    const imageData = new Map<Emphasis, ImageData>()
    const perf = createPerformance(emphasisRef.current)
    let last = performance.now()
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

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

    const frame = (now: number) => {
      if (!alive) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      resize()
      const sample = lipRef.current ?? REST_LIP
      const motionScale = compactRef.current ? 0.72 : 1
      const motion = stepPerformance(perf, sample, emphasisRef.current, now / 1000, dt, motionQuery.matches)
      const scaled: MotionFrame = {
        ...motion,
        breath: motion.breath * motionScale,
        nod: motion.nod * motionScale,
        sway: motion.sway * motionScale,
        bounce: motion.bounce * motionScale,
        lean: motion.lean * motionScale,
      }
      canvas.dataset.pose = scaled.to
      canvas.dataset.viseme = sample.viseme
      canvas.dataset.speaking = sample.speaking ? 'true' : 'false'

      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)
      drawShadow(ctx, w, h)

      const toPlate = renderPlate(scaled.to, scaled)
      if (toPlate) drawFigure(ctx, toPlate, w, h, scaled, 'to')
      raf = requestAnimationFrame(frame)
    }

    const ids: Emphasis[] = ['welcome', 'point', 'present', 'reflect', 'invite']
    void Promise.all(ids.map(async (id) => ({ id, loaded: await loadPose(id) }))).then((loaded) => {
      if (!alive) return
      loaded.forEach(({ id, loaded: entry }) => poses.set(id, entry))
      raf = requestAnimationFrame(frame)
    })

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
