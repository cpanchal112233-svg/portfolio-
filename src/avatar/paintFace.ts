import type { MouthShape } from './performance'
import type { EyeAnchor, FacePose, MouthAnchor } from './poses'

type Rgba = { r: number; g: number; b: number; a: number }

const JAW_BOOST = 1.34

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp01((value - edge0) / (edge1 - edge0 + 1e-6))
  return t * t * (3 - 2 * t)
}

function idx(width: number, x: number, y: number) {
  return (y * width + x) * 4
}

function read(data: Uint8ClampedArray, width: number, x: number, y: number): Rgba {
  const i = idx(width, x, y)
  return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] }
}

function sample(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): Rgba {
  const sx = Math.min(width - 1.001, Math.max(0, x))
  const sy = Math.min(height - 1.001, Math.max(0, y))
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  const x1 = Math.min(width - 1, x0 + 1)
  const y1 = Math.min(height - 1, y0 + 1)
  const fx = sx - x0
  const fy = sy - y0
  const c00 = read(data, width, x0, y0)
  const c10 = read(data, width, x1, y0)
  const c01 = read(data, width, x0, y1)
  const c11 = read(data, width, x1, y1)
  const mixChannel = (a: number, b: number, t: number) => a + (b - a) * t
  return {
    r: mixChannel(mixChannel(c00.r, c10.r, fx), mixChannel(c01.r, c11.r, fx), fy),
    g: mixChannel(mixChannel(c00.g, c10.g, fx), mixChannel(c01.g, c11.g, fx), fy),
    b: mixChannel(mixChannel(c00.b, c10.b, fx), mixChannel(c01.b, c11.b, fx), fy),
    a: mixChannel(mixChannel(c00.a, c10.a, fx), mixChannel(c01.a, c11.a, fx), fy),
  }
}

function isTooth(pixel: Rgba) {
  return pixel.a > 200 && pixel.r > 168 && pixel.g > 142 && pixel.b > 118 && pixel.r - pixel.b < 110
}

function isLip(pixel: Rgba) {
  return pixel.a > 200 && pixel.r > 105 && pixel.r > pixel.b + 12 && pixel.g < 185
}

function isSkin(pixel: Rgba) {
  return pixel.a > 200 && pixel.r > 150 && pixel.g > 90 && pixel.b > 50 && !isTooth(pixel)
}

function isFrame(pixel: Rgba) {
  const max = Math.max(pixel.r, pixel.g, pixel.b)
  const min = Math.min(pixel.r, pixel.g, pixel.b)
  return pixel.a > 180 && min > 168 && max - min < 48
}

function average(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  pred: (pixel: Rgba) => boolean,
  fallback: Rgba,
) {
  let r = 0
  let g = 0
  let b = 0
  let n = 0
  const xa = Math.max(0, x0)
  const ya = Math.max(0, y0)
  const xb = Math.min(width - 1, x1)
  const yb = Math.min(height - 1, y1)
  for (let y = ya; y <= yb; y += 1) {
    for (let x = xa; x <= xb; x += 1) {
      const pixel = read(data, width, x, y)
      if (!pred(pixel)) continue
      r += pixel.r
      g += pixel.g
      b += pixel.b
      n += 1
    }
  }
  if (n === 0) return fallback
  return { r: r / n, g: g / n, b: b / n, a: 255 }
}

function mix(a: Rgba, b: Rgba, t: number): Rgba {
  const k = clamp01(t)
  return {
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
    a: a.a,
  }
}

function scale(pixel: Rgba, k: number): Rgba {
  return { r: pixel.r * k, g: pixel.g * k, b: pixel.b * k, a: pixel.a }
}

function write(out: Uint8ClampedArray, width: number, x: number, y: number, pixel: Rgba, alpha: number) {
  const i = idx(width, x, y)
  const origA = out[i + 3]
  if (origA < 40) return
  const a = clamp01(alpha)
  out[i] = Math.max(0, Math.min(255, out[i] * (1 - a) + pixel.r * a))
  out[i + 1] = Math.max(0, Math.min(255, out[i + 1] * (1 - a) + pixel.g * a))
  out[i + 2] = Math.max(0, Math.min(255, out[i + 2] * (1 - a) + pixel.b * a))
}

function lipColors(src: Uint8ClampedArray, width: number, height: number, mouth: MouthAnchor) {
  const { cx, cy } = mouth
  const lip = average(src, width, height, cx - 10, cy + 2, cx + 10, cy + 10, isLip, {
    r: 176,
    g: 104,
    b: 78,
    a: 255,
  })
  const skin = average(src, width, height, cx - 10, cy - 24, cx + 10, cy - 14, isSkin, lip)
  const beard = average(
    src,
    width,
    height,
    cx - 12,
    mouth.bottom - 1,
    cx + 12,
    mouth.bottom + 10,
    (pixel) => pixel.a > 200 && pixel.r < 150 && !isTooth(pixel),
    mix(skin, { r: 42, g: 28, b: 22, a: 255 }, 0.55),
  )
  return { lip, skin, beard }
}

function seamAt(mouth: MouthAnchor, x: number) {
  const ax = Math.abs(x - mouth.cx) / Math.max(8, mouth.rx)
  return mouth.cy + mouth.tilt * (x - mouth.cx) - mouth.corner * Math.min(1, ax) ** 1.6
}

function visemeMetrics(mouth: MouthAnchor, shape: MouthShape) {
  const { rx, maxOpen, bottom, cy } = mouth
  const chinRoom = Math.max(4, bottom - cy - 0.6)
  const openPx = Math.min(chinRoom, Math.max(0, shape.jaw) * maxOpen * JAW_BOOST)
  const round = shape.round
  const oo = round > 0.55
  const wide = shape.width > 1.22 && !oo
  const labial = shape.teeth > 0.82 && shape.jaw < 0.36 && !oo
  const closed = shape.jaw < 0.16 && shape.round < 0.38
  let hw = rx * 1.04
  if (wide) hw = rx * Math.min(1.32, 1.04 + 0.2 * shape.width)
  if (oo) hw = rx * 0.5
  if (labial) hw = rx * 1.14
  if (closed) hw = rx * (1.06 + 0.08 * shape.smile)
  return { openPx, oo, wide, labial, closed, hw, chinRoom }
}

/** Hide the baked-in toothy smile so each viseme can draw a distinct mouth. */
function coverOriginalMouth(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  mouth: MouthAnchor,
  lip: Rgba,
  skin: Rgba,
  beard: Rgba,
) {
  const { cx, rx, bottom } = mouth
  const hw = rx * 1.36
  const x0 = Math.max(1, Math.floor(cx - hw * 1.08))
  const x1 = Math.min(width - 2, Math.ceil(cx + hw * 1.08))
  const y0 = Math.max(1, Math.floor(mouth.cy - 14))
  const y1 = Math.min(height - 2, Math.ceil(bottom + 2))
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const ax = Math.abs(x - cx) / Math.max(8, hw)
      if (ax > 1.02) continue
      const seam = seamAt(mouth, x)
      const arch = Math.sqrt(Math.max(0, 1 - Math.min(1, ax) ** 1.7))
      const top = seam - (5.4 + 1.6 * arch)
      const bot = Math.min(bottom + 0.8, seam + 7.2 + 6.4 * arch)
      if (y < top || y > bot) continue
      const orig = read(src, width, x, y)
      if (orig.a < 40) continue
      const above = sample(src, width, height, x, Math.max(1, top - 2.4))
      const below = sample(src, width, height, x, Math.min(height - 1, bot + 2.2))
      let fill: Rgba
      if (y < seam - 1.2) fill = mix(above.a > 40 ? above : skin, skin, 0.18)
      else if (y < seam + 2.2) fill = mix(lip, above.a > 40 ? above : skin, 0.12)
      else fill = mix(beard, below.a > 40 ? below : beard, 0.5)
      const side = smoothstep(1.02, 0.92, ax)
      const vert = smoothstep(top, top + 1.1, y) * (1 - smoothstep(bot - 1.2, bot, y))
      write(dst, width, x, y, fill, side * Math.max(vert, 0.97))
    }
  }
}

function paintClosedMouth(
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  mouth: MouthAnchor,
  shape: MouthShape,
  lip: Rgba,
) {
  const { cx } = mouth
  const { hw } = visemeMetrics(mouth, shape)
  const seal = mix(lip, { r: 72, g: 30, b: 28, a: 255 }, 0.55)
  const x0 = Math.max(1, Math.floor(cx - hw * 1.14))
  const x1 = Math.min(width - 2, Math.ceil(cx + hw * 1.14))
  const y0 = Math.max(1, Math.floor(mouth.cy - 9))
  const y1 = Math.min(height - 2, Math.ceil(mouth.cy + 10))
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const ax = Math.abs(x - cx) / Math.max(8, hw)
      if (ax > 1.05) continue
      const seam = seamAt(mouth, x)
      const dy = y - seam
      const side = smoothstep(1.05, 0.18, ax)
      const taper = 1 - ax * ax * 0.55
      if (Math.abs(dy) < 1.05 * taper) {
        write(dst, width, x, y, scale(seal, 0.46), side)
      } else if (dy >= 1.05 && dy < 4.4 * taper) {
        write(dst, width, x, y, mix(lip, seal, 0.16), side * (1 - smoothstep(1.05, 4.4 * taper, dy)) * 0.92)
      } else if (dy <= -1.05 && dy > -3.1 * taper) {
        write(dst, width, x, y, mix(lip, seal, 0.1), side * (1 - smoothstep(1.05, 3.1 * taper, -dy)) * 0.74)
      }
    }
  }
}

function paintOpenMouth(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  mouth: MouthAnchor,
  shape: MouthShape,
  lip: Rgba,
  skin: Rgba,
) {
  const { cx, rx, bottom, teeth } = mouth
  const { openPx, oo, labial, hw } = visemeMetrics(mouth, shape)
  if (openPx < 1.05 && shape.round < 0.42) return

  const tooth = teeth
    ? average(src, width, height, cx - 12, mouth.cy - 8, cx + 12, mouth.cy + 3, isTooth, {
        r: 236,
        g: 220,
        b: 196,
        a: 255,
      })
    : {
        r: skin.r * 0.38 + 158,
        g: skin.g * 0.34 + 128,
        b: skin.b * 0.28 + 102,
        a: 255,
      }
  const deep = { r: 16, g: 4, b: 6, a: 255 }
  const tongueCol = {
    r: Math.min(210, lip.r * 0.62 + 58),
    g: lip.g * 0.28 + 18,
    b: lip.b * 0.26 + 16,
    a: 255,
  }

  const x0 = Math.max(1, Math.floor(cx - hw * 1.22))
  const x1 = Math.min(width - 2, Math.ceil(cx + hw * 1.22))
  const y0 = Math.max(1, Math.floor(mouth.cy - 12))
  const y1 = Math.min(height - 2, Math.ceil(bottom + 1))

  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x - cx) / Math.max(6, hw)
      if (Math.abs(nx) > 1.05) continue
      const seam = seamAt(mouth, x)
      const curve = Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(nx)) ** (oo ? 1.35 : 2.05)))
      const top = seam - (oo ? 2.1 : 0.2)
      const span = Math.max(oo ? 5.2 : 1.6, openPx * (oo ? 1.05 : 1) * Math.max(curve, oo ? 0.42 : 0.1))
      const bot = Math.min(bottom, top + span)
      const side = smoothstep(1.05, 0.16, Math.abs(nx))
      const orig = read(dst, width, x, y)
      if (orig.a < 40) continue

      if (y < top - 2.6 || y > bot + 3.1) continue

      if (y < top) {
        write(dst, width, x, y, mix(lip, scale(lip, 0.68), 0.32), side * 0.9)
        continue
      }

      if (y > bot) {
        const lipEdge = 1 - smoothstep(bot, bot + 3.1, y)
        write(
          dst,
          width,
          x,
          y,
          mix(lip, sample(src, width, height, x, Math.min(height - 1, y + 1)), 0.16),
          side * lipEdge * 0.95,
        )
        continue
      }

      const t = (y - top) / Math.max(1.2, bot - top)
      const light = 0.88 + 0.18 * Math.max(0, (cx - x) / rx)
      const dist = Math.hypot(nx / 0.7, (t - 0.48) / 0.56)
      const throat = smoothstep(1.18, 0.1, dist)
      let col = scale(mix(deep, scale(lip, 0.38), (1 - throat) * 0.34), light)

      const teethH = labial ? 0.82 : oo ? 0.08 : teeth || shape.teeth > 0.28 ? 0.26 + 0.18 * shape.teeth : 0.1
      if (teethH > 0.05 && t < teethH) {
        const u = t / Math.max(0.05, teethH)
        col = scale(tooth, 0.74 + 0.26 * Math.sin(u * Math.PI))
        const gapPhase = (x - cx) / 4.1
        if (Math.abs(gapPhase - Math.round(gapPhase)) < 0.09 && u > 0.18 && u < 0.82) col = scale(col, 0.7)
        if (u > 0.76) col = mix(col, scale(lip, 0.3), (u - 0.76) / 0.24)
      } else if (!oo && !labial && shape.jaw > 0.36 && t > 0.56 && t < 0.88 && Math.abs(nx) < 0.5) {
        const tongue = smoothstep(0.56, 0.66, t) * (1 - smoothstep(0.78, 0.9, t)) * (1 - Math.abs(nx))
        col = mix(col, tongueCol, tongue * 0.78)
      }

      if (t > 0.8) col = mix(col, scale(lip, 0.84 + 0.12 * light), (t - 0.8) / 0.2)

      let alpha = side * smoothstep(0, 0.06, t) * (1 - smoothstep(0.95, 1.03, t))
      if (oo) {
        const hole = Math.hypot(nx / 0.9, (t - 0.5) / 0.5)
        alpha *= smoothstep(1.1, 0.38, hole)
        if (hole > 0.58) col = mix(col, scale(lip, 0.7 + 0.22 * light), smoothstep(0.58, 1.04, hole))
        if (hole < 0.52) col = mix(col, deep, 0.62)
      }
      write(dst, width, x, y, col, Math.max(alpha, 0) * 0.99)
    }
  }
}

function paintBlink(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  eye: EyeAnchor,
  blink: number,
) {
  if (blink < 0.04) return
  const rx = eye.rx * 1.04
  const ry = eye.ry + 3.4
  const cx = eye.cx
  const cy = eye.cy + 2.4
  const lid = lidColor(src, width, height, eye.cx, eye.cy, eye.ry)
  const lashCol = scale(lid, 0.24)
  const x0 = Math.max(1, Math.floor(cx - rx - 1))
  const x1 = Math.min(width - 2, Math.ceil(cx + rx + 1))
  const y0 = Math.max(1, Math.floor(cy - ry - 1))
  const y1 = Math.min(height - 2, Math.ceil(cy + ry + 1.2))
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x - cx) / rx
      const ny = (y - cy) / ry
      const ell = nx * nx + ny * ny
      if (ell > 0.98) continue
      const orig = read(src, width, x, y)
      if (isFrame(orig)) continue
      const cover = cy - ry + blink * (2.22 * ry) * (1 - 0.1 * nx * nx)
      const closed = blink > 0.92
      if (!closed && y > cover + 0.3) continue
      const edge = smoothstep(0.98, 0.62, ell)
      const lash = !closed && cover - y < 1.45
      const col = lash ? lashCol : scale(lid, 0.95 + 0.05 * (1 - Math.max(0, ny)))
      write(dst, width, x, y, col, edge * (lash ? 0.97 : 0.99) * Math.min(1, 0.5 + blink * 0.55))
    }
  }
}

function lidColor(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  ry: number,
): Rgba {
  const fallback = { r: 198, g: 142, b: 104, a: 255 }
  const y = Math.min(height - 2, Math.round(cy + ry + 6))
  const x = Math.round(cx)
  for (let dy = 0; dy <= 8; dy += 1) {
    const pixel = read(src, width, Math.min(width - 1, Math.max(0, x)), Math.min(height - 1, y + dy))
    if (isSkin(pixel) && !isTooth(pixel) && !isFrame(pixel)) return pixel
  }
  return fallback
}

export function faceNeedsPaint(shape: MouthShape, blink: number) {
  return shape.jaw > 0.03 || shape.round > 0.42 || blink > 0.04
}

/** Paint visemes and blinks into a copy of the pose. Returns the source when the face is at rest. */
export function paintFace(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  pose: FacePose,
  shape: MouthShape,
  blink: number,
  scratch: Uint8ClampedArray,
): Uint8ClampedArray {
  if (!faceNeedsPaint(shape, blink)) return src
  scratch.set(src)
  const speakingMouth = shape.jaw > 0.03 || shape.round > 0.42
  if (speakingMouth) {
    const { lip, skin, beard } = lipColors(src, width, height, pose.mouth)
    coverOriginalMouth(src, scratch, width, height, pose.mouth, lip, skin, beard)
    const metrics = visemeMetrics(pose.mouth, shape)
    if (metrics.closed) paintClosedMouth(scratch, width, height, pose.mouth, shape, lip)
    else paintOpenMouth(src, scratch, width, height, pose.mouth, shape, lip, skin)
  }
  paintBlink(src, scratch, width, height, pose.eyes[0], blink)
  paintBlink(src, scratch, width, height, pose.eyes[1], blink)
  return scratch
}
