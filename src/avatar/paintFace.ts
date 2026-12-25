import type { MouthShape } from './performance'
import type { EyeAnchor, FacePose, MouthAnchor } from './poses'

type Rgba = { r: number; g: number; b: number; a: number }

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
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  return {
    r: mix(mix(c00.r, c10.r, fx), mix(c01.r, c11.r, fx), fy),
    g: mix(mix(c00.g, c10.g, fx), mix(c01.g, c11.g, fx), fy),
    b: mix(mix(c00.b, c10.b, fx), mix(c01.b, c11.b, fx), fy),
    a: mix(mix(c00.a, c10.a, fx), mix(c01.a, c11.a, fx), fy),
  }
}

function isTooth(pixel: Rgba) {
  return pixel.a > 200 && pixel.r > 186 && pixel.g > 158 && pixel.b > 132 && pixel.r - pixel.b < 96
}

function isLip(pixel: Rgba) {
  return pixel.a > 200 && pixel.r > 105 && pixel.r > pixel.b + 12 && pixel.g < 185
}

function isSkin(pixel: Rgba) {
  return pixel.a > 200 && pixel.r > 150 && pixel.g > 90 && pixel.b > 50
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

function paintOpenMouth(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  mouth: MouthAnchor,
  shape: MouthShape,
) {
  const { cx, cy, rx, maxOpen, bottom, corner, tilt, teeth } = mouth
  const openPx = shape.jaw * maxOpen
  if (openPx < 1.1 && shape.round < 0.45) return

  const round = shape.round
  const oo = round > 0.62
  let hw = rx * 0.98
  if (shape.width > 1.12 && !oo) hw = rx * Math.min(1.06, 0.9 + 0.14 * shape.width)
  if (oo) hw = rx * 0.5

  const lip = average(src, width, height, cx - 10, cy + 1, cx + 10, cy + 8, isLip, {
    r: 176,
    g: 104,
    b: 78,
    a: 255,
  })
  const skin = average(src, width, height, cx - 8, cy - 20, cx + 8, cy - 12, isSkin, lip)
  const tooth = teeth
    ? average(src, width, height, cx - 12, cy - 9, cx + 12, cy - 1, isTooth, { r: 232, g: 214, b: 190, a: 255 })
    : {
        r: skin.r * 0.42 + 150,
        g: skin.g * 0.38 + 120,
        b: skin.b * 0.32 + 96,
        a: 255,
      }

  const x0 = Math.max(1, Math.floor(cx - rx * 1.45))
  const x1 = Math.min(width - 2, Math.ceil(cx + rx * 1.45))
  const y0 = Math.max(1, Math.floor(cy - 18))
  const y1 = Math.min(height - 2, Math.floor(bottom))

  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const ax = Math.abs(x - cx) / Math.max(8, hw)
      const shapeX = ax < 1 ? Math.cos(Math.min(1, ax) * Math.PI * 0.5) ** (oo ? 0.4 : 0.85) : 0
      let seam = cy + tilt * (x - cx) - corner * Math.min(1, ax) ** 1.6
      if (oo) seam -= 3
      const side = smoothstep(0.78, 0.22, ax)
      const vert = smoothstep(bottom, seam + 3, y)
      let shift = openPx * shapeX * vert
      if (oo) shift = openPx * 0.95 * Math.exp(-(ax ** 2) * 2.4) * vert
      if (y <= seam || shift < 1.6) {
        // A rounded vowel replaces the smile, so the original teeth should not sit above the hole.
        if (oo && y > seam - 11 && y <= seam && ax < 1.05 && isTooth(read(src, width, x, y))) {
          const cover = sample(src, width, height, x + Math.sign(x - cx) * 2, y - 7)
          const coverAlpha = smoothstep(1.05, 0.25, ax) * smoothstep(seam - 11, seam - 5, y)
          write(dst, width, x, y, cover, coverAlpha * 0.92)
        }
        continue
      }

      const sy = y - shift
      const gap = sy < seam - 0.35 && y < seam + openPx * Math.max(shapeX, oo ? 0.35 : 0)
      const orig = read(dst, width, x, y)
      if (orig.a < 40) continue

      if (!gap) {
        const col = sample(src, width, height, x, sy)
        const alpha = side * smoothstep(0.15, 0.85, shift / Math.max(1, openPx * 0.45)) * vert
        write(dst, width, x, y, col, alpha)
        continue
      }

      const span = Math.max(1, openPx * (oo ? 0.85 : Math.max(shapeX, 0.2)))
      const t = clamp01((y - seam) / span)
      const light = 0.86 + 0.22 * Math.max(0, (cx - x) / rx)
      const dist = Math.hypot((x - cx) / Math.max(6, hw * 0.62), (t - 0.42) / 0.48)
      const throat = smoothstep(1.05, 0.15, dist)
      const deep = { r: 52, g: 18, b: 20, a: 255 }
      const cheek = scale(lip, 0.62)
      let col = scale(mix(deep, cheek, (1 - throat) * 0.72), light)

      const teethH = !teeth && !oo && maxOpen >= 12 ? 0.32 * (0.45 + 0.55 * shape.teeth) : 0
      const drawTeeth = teethH > 0.04 && t < teethH && shape.teeth > 0.25
      if (drawTeeth) {
        const u = t / Math.max(0.05, teethH)
        const band = 0.58 + 0.42 * Math.sin(u * Math.PI)
        col = scale(tooth, band * Math.min(1.15, light))
        const gapPhase = (x - cx) / 4.7
        if (Math.abs(gapPhase - Math.round(gapPhase)) < 0.08 && u > 0.18 && u < 0.82) {
          col = scale(col, 0.76)
        }
        if (u > 0.72) col = mix(col, scale(lip, 0.35), (u - 0.72) / 0.28)
      } else if (teeth && t < 0.14) {
        col = scale(col, 0.62)
      } else if (!oo && shape.jaw > 0.45 && t > 0.5 && t < 0.84 && ax < 0.55) {
        const tongue = smoothstep(0.5, 0.62, t) * (1 - smoothstep(0.74, 0.88, t)) * (1 - ax)
        const tongueCol = {
          r: lip.r * 0.62 + 24,
          g: lip.g * 0.38 + 8,
          b: lip.b * 0.36 + 10,
          a: 255,
        }
        col = mix(col, tongueCol, tongue * 0.85)
      }

      if (t > 0.62) col = mix(col, scale(lip, 0.82 + 0.18 * light), (t - 0.62) / 0.38)
      if (t < 0.16) col = mix(sample(src, width, height, x, seam - 1), col, t / 0.16)
      const rim = Math.min(t, 1 - t, (1 - ax) * 0.45)
      if (rim < 0.18) col = mix(scale(lip, 0.7 + 0.25 * light), col, rim / 0.18)

      let alpha = side * side * smoothstep(bottom - 2, seam + span * 0.15, y)
      if (oo) {
        const holeCy = seam + span * 0.46
        const hole = Math.hypot((x - cx) / (hw * 0.78), (y - holeCy) / (span * 0.5))
        alpha *= smoothstep(1.08, 0.35, hole)
        const ang = Math.atan2(y - holeCy, x - cx)
        const rimLight = 0.55 + 0.5 * Math.max(0, Math.cos(ang - 2.5))
        if (hole > 0.62 && hole < 1.05) col = mix(col, scale(lip, rimLight), smoothstep(0.62, 0.92, hole))
      }
      write(dst, width, x, y, col, alpha)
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
  const { cx, cy, rx, ry } = eye
  const lid = lidColor(src, width, height, cx, cy, ry)
  const x0 = Math.max(1, Math.floor(cx - rx - 1))
  const x1 = Math.min(width - 2, Math.ceil(cx + rx + 1))
  const y0 = Math.max(1, Math.floor(cy - ry - 2))
  const y1 = Math.min(height - 2, Math.ceil(cy + ry + 1))
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x - cx) / rx
      const ny = (y - cy) / ry
      const ell = nx * nx + ny * ny
      if (ell > 1.02) continue
      const cover = cy - ry + blink * (2.25 * ry) * (1 - 0.22 * nx * nx)
      if (y > cover) continue
      const edge = smoothstep(1.02, 0.62, ell)
      const brim = smoothstep(0, 1.6, cover - y)
      const crease = smoothstep(ry * 0.9, 0, cover - y)
      const lash = cover - y < 2.1
      const lit = lash ? 0.32 : 0.74 + 0.2 * (1 - crease)
      const col = scale(lid, lit * (1 - 0.08 * Math.max(0, nx)))
      write(dst, width, x, y, col, edge * brim * Math.min(1, blink * 1.3))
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
  const y = Math.min(height - 2, Math.round(cy + ry + 5))
  const x = Math.round(cx)
  for (let dy = 0; dy <= 8; dy += 1) {
    const pixel = read(src, width, Math.min(width - 1, Math.max(0, x)), Math.min(height - 1, y + dy))
    if (isSkin(pixel) && !isTooth(pixel)) return pixel
  }
  return fallback
}

export function faceNeedsPaint(shape: MouthShape, blink: number) {
  return shape.jaw > 0.05 || shape.round > 0.45 || blink > 0.04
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
  paintOpenMouth(src, scratch, width, height, pose.mouth, shape)
  paintBlink(src, scratch, width, height, pose.eyes[0], blink)
  paintBlink(src, scratch, width, height, pose.eyes[1], blink)
  return scratch
}
