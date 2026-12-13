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
    mouth: { cx: 412, cy: 190, rx: 22, maxOpen: 12, bottom: 222, corner: 1.4, tilt: -0.2, teeth: true },
    eyes: [
      { cx: 376, cy: 140, rx: 10, ry: 5.5 },
      { cx: 429, cy: 131, rx: 9, ry: 5 },
    ],
  },
  point: {
    src: '/actor/projects.webp',
    mouth: { cx: 476, cy: 183, rx: 22, maxOpen: 12, bottom: 214, corner: 1.4, tilt: -0.2, teeth: true },
    eyes: [
      { cx: 442, cy: 136, rx: 10, ry: 5.5 },
      { cx: 491, cy: 127, rx: 9, ry: 5 },
    ],
  },
  present: {
    src: '/actor/skills.webp',
    mouth: { cx: 372, cy: 190, rx: 22, maxOpen: 11, bottom: 216, corner: 2, tilt: -0.12, teeth: false },
    eyes: [
      { cx: 353, cy: 140, rx: 9, ry: 5.5 },
      { cx: 405, cy: 146, rx: 10, ry: 5.5 },
    ],
  },
  reflect: {
    src: '/actor/experience.webp',
    mouth: { cx: 350, cy: 193, rx: 13, maxOpen: 6, bottom: 206, corner: 0.8, tilt: -0.06, teeth: false },
    eyes: [
      { cx: 308, cy: 149, rx: 8, ry: 4.5 },
      { cx: 352, cy: 143, rx: 9, ry: 5 },
    ],
  },
  invite: {
    src: '/actor/contact.webp',
    mouth: { cx: 376, cy: 201, rx: 26, maxOpen: 13, bottom: 232, corner: 1.6, tilt: -0.2, teeth: true },
    eyes: [
      { cx: 337, cy: 149, rx: 10, ry: 6 },
      { cx: 390, cy: 141, rx: 9, ry: 5.5 },
    ],
  },
}

export function facePose(emphasis: Emphasis): FacePose {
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
