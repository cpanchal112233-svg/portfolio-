import type { Emphasis } from '../data/narrative'

/** Pixel anchors measured on the 760×1140 pose art. `cy` is the lip parting. */
export type MouthAnchor = {
  cx: number
  cy: number
  rx: number
  maxOpen: number
  bottom: number
  corner: number
  /** Vertical change of the lip line per pixel of x. Negative lifts the image-right corner. */
  tilt: number
  /** The artwork already shows upper teeth, so the opening starts under them. */
  teeth: boolean
}

export type EyeAnchor = {
  cx: number
  cy: number
  rx: number
  ry: number
}

export type FacePose = {
  src: string
  mouth: MouthAnchor
  eyes: readonly [EyeAnchor, EyeAnchor]
}

export const FRAME_W = 760
export const FRAME_H = 1140

const POSES: Record<Emphasis, FacePose> = {
  welcome: {
    src: '/actor/about.webp',
    mouth: { cx: 397, cy: 182, rx: 28, maxOpen: 12, bottom: 200, corner: 1.5, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 366, cy: 133, rx: 13, ry: 6.5 },
      { cx: 417, cy: 127, rx: 13, ry: 6.5 },
    ],
  },
  point: {
    src: '/actor/projects.webp',
    mouth: { cx: 444, cy: 180, rx: 27, maxOpen: 12, bottom: 198, corner: 1.5, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 413, cy: 131, rx: 13, ry: 6.5 },
      { cx: 463, cy: 125, rx: 13, ry: 6.5 },
    ],
  },
  present: {
    src: '/actor/skills.webp',
    mouth: { cx: 363, cy: 178, rx: 28, maxOpen: 12, bottom: 196, corner: 1.6, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 338, cy: 130, rx: 13, ry: 6.5 },
      { cx: 388, cy: 125, rx: 13, ry: 6.5 },
    ],
  },
  reflect: {
    src: '/actor/experience.webp',
    mouth: { cx: 323, cy: 192, rx: 18, maxOpen: 6, bottom: 204, corner: 0.8, tilt: -0.04, teeth: false },
    eyes: [
      { cx: 300, cy: 151, rx: 11, ry: 4.0 },
      { cx: 348, cy: 143, rx: 12, ry: 4.5 },
    ],
  },
  invite: {
    src: '/actor/contact.webp',
    mouth: { cx: 356, cy: 182, rx: 28, maxOpen: 13, bottom: 200, corner: 1.6, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 330, cy: 133, rx: 13, ry: 6.5 },
      { cx: 380, cy: 126, rx: 13, ry: 6.5 },
    ],
  },
  explain: {
    src: '/actor/explain.webp',
    mouth: { cx: 396, cy: 180, rx: 27, maxOpen: 12, bottom: 198, corner: 1.5, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 368, cy: 132, rx: 13, ry: 6.5 },
      { cx: 420, cy: 125, rx: 13, ry: 6.5 },
    ],
  },
  celebrate: {
    src: '/actor/celebrate.webp',
    mouth: { cx: 372, cy: 182, rx: 28, maxOpen: 12, bottom: 200, corner: 1.6, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 346, cy: 134, rx: 13, ry: 6.5 },
      { cx: 396, cy: 127, rx: 13, ry: 6.5 },
    ],
  },
  listen: {
    src: '/actor/listen.webp',
    mouth: { cx: 348, cy: 181, rx: 24, maxOpen: 8, bottom: 195, corner: 1.2, tilt: -0.08, teeth: false },
    eyes: [
      { cx: 322, cy: 133, rx: 13, ry: 6.5 },
      { cx: 372, cy: 126, rx: 13, ry: 6.5 },
    ],
  },
  laptop: {
    src: '/actor/laptop.webp',
    mouth: { cx: 360, cy: 181, rx: 27, maxOpen: 12, bottom: 199, corner: 1.5, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 334, cy: 134, rx: 13, ry: 6.5 },
      { cx: 385, cy: 127, rx: 13, ry: 6.5 },
    ],
  },
  confident: {
    src: '/actor/confident.webp',
    mouth: { cx: 372, cy: 181, rx: 27, maxOpen: 12, bottom: 199, corner: 1.5, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 346, cy: 133, rx: 13, ry: 6.5 },
      { cx: 397, cy: 126, rx: 13, ry: 6.5 },
    ],
  },
  idea: {
    src: '/actor/idea.webp',
    mouth: { cx: 380, cy: 185, rx: 30, maxOpen: 13, bottom: 198, corner: 1.6, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 357, cy: 137, rx: 13, ry: 6.5 },
      { cx: 405, cy: 129, rx: 13, ry: 6.5 },
    ],
  },
  point_up: {
    src: '/actor/point_up.webp',
    mouth: { cx: 391, cy: 188, rx: 30, maxOpen: 14, bottom: 202, corner: 1.6, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 367, cy: 140, rx: 13, ry: 6.5 },
      { cx: 416, cy: 131, rx: 13, ry: 6.5 },
    ],
  },
  excited: {
    src: '/actor/excited.webp',
    mouth: { cx: 377, cy: 190, rx: 32, maxOpen: 14, bottom: 204, corner: 1.7, tilt: -0.08, teeth: true },
    eyes: [
      { cx: 354, cy: 143, rx: 13, ry: 6.5 },
      { cx: 405, cy: 133, rx: 13, ry: 6.5 },
    ],
  },
  phone: {
    src: '/actor/phone.webp',
    mouth: { cx: 375, cy: 182, rx: 26, maxOpen: 11, bottom: 194, corner: 1.4, tilt: -0.08, teeth: true },
    eyes: [
      { cx: 348, cy: 136, rx: 13, ry: 6.5 },
      { cx: 397, cy: 128, rx: 13, ry: 6.5 },
    ],
  },
  handshake: {
    src: '/actor/handshake.webp',
    mouth: { cx: 362, cy: 183, rx: 27, maxOpen: 11, bottom: 196, corner: 1.4, tilt: -0.08, teeth: true },
    eyes: [
      { cx: 336, cy: 138, rx: 13, ry: 6.5 },
      { cx: 388, cy: 130, rx: 13, ry: 6.5 },
    ],
  },
  casual_talk: {
    src: '/actor/casual_talk.webp',
    mouth: { cx: 400, cy: 181, rx: 28, maxOpen: 13, bottom: 198, corner: 1.5, tilt: -0.1, teeth: true },
    eyes: [
      { cx: 370, cy: 136, rx: 13, ry: 6.5 },
      { cx: 413, cy: 126, rx: 13, ry: 6.5 },
    ],
  },
}

export function facePose(emphasis: Emphasis): FacePose {
  return POSES[emphasis]
}
