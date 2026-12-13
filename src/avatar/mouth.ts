export type MouthParams = {
  jaw: number
  width: number
  round: number
  teeth: number
  press: number
  smile: number
}

export type MouthPaths = {
  cavity: string
  tongue: string
  teeth: string
  gaps: string
  upper: string
  lower: string
}

function disk(cx: number, cy: number, rx: number, ry: number) {
  return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`
}

/** One mouth, rebuilt every frame from the live viseme so the lips actually move. */
export function mouthPaths(params: MouthParams): MouthPaths {
  const width = 32 * params.width
  const round = params.round
  const open = (1.15 + 26 * params.jaw) * (1 - params.press * 0.9)
  const lift = 4.4 * params.smile
  const cornerY = 1.4 - lift
  const thick = 2.7 + round * 3
  const innerW = Math.max(3.4, width * (0.74 - round * 0.3))
  const innerOpen = Math.max(0.3, open)

  if (round > 0.72 && params.jaw > 0.16) {
    const hole = 4.2 + params.jaw * 9
    const lip = hole + 4.2
    return {
      cavity: disk(0, 0.5, hole * 0.9, hole * 0.96),
      tongue: '',
      teeth: '',
      gaps: '',
      upper: `${disk(0, 0.5, lip, lip * 0.94)} ${disk(0, 0.5, hole * 0.9, hole * 0.96)}`,
      lower: '',
    }
  }

  const upper = [
    `M ${-width} ${cornerY}`,
    `Q 0 ${cornerY - 8 - params.smile * 3.4 - round * 2} ${width} ${cornerY}`,
    `Q ${innerW} ${cornerY + thick * 0.4} 0 ${cornerY + thick}`,
    `Q ${-innerW} ${cornerY + thick * 0.4} ${-width} ${cornerY}`,
    'Z',
  ].join(' ')

  const lower = [
    `M ${-width * 0.94} ${cornerY + open * 0.04}`,
    `Q 0 ${cornerY + innerOpen + thick + 3.4} ${width * 0.94} ${cornerY + open * 0.04}`,
    `Q ${innerW * 0.9} ${cornerY + innerOpen * 0.7} 0 ${cornerY + innerOpen * 0.52}`,
    `Q ${-innerW * 0.9} ${cornerY + innerOpen * 0.7} ${-width * 0.94} ${cornerY + open * 0.04}`,
    'Z',
  ].join(' ')

  const cavityTop = cornerY + thick * 0.82
  const cavityBottom = cornerY + innerOpen
  const cavity =
    innerOpen < 2.3
      ? ''
      : [
          `M ${-innerW} ${cavityTop}`,
          `Q 0 ${cavityTop - 1.1} ${innerW} ${cavityTop}`,
          `Q ${innerW * (0.88 + round * 0.08)} ${cavityBottom} 0 ${cavityBottom + 0.7}`,
          `Q ${-innerW * (0.88 + round * 0.08)} ${cavityBottom} ${-innerW} ${cavityTop}`,
          'Z',
        ].join(' ')

  const teethH = Math.min(innerOpen * 0.48, 7.4) * params.teeth
  const teeth =
    !cavity || teethH < 0.8
      ? ''
      : [
          `M ${-innerW * 0.9} ${cavityTop + 0.2}`,
          `Q 0 ${cavityTop - 0.8} ${innerW * 0.9} ${cavityTop + 0.2}`,
          `L ${innerW * 0.84} ${cavityTop + teethH}`,
          `Q 0 ${cavityTop + teethH + 1.5} ${-innerW * 0.84} ${cavityTop + teethH}`,
          'Z',
        ].join(' ')

  const gaps = teeth
    ? [
        `M ${-innerW * 0.46} ${cavityTop + 0.6} V ${cavityTop + teethH * 0.86}`,
        `M ${-innerW * 0.16} ${cavityTop + 0.3} V ${cavityTop + teethH * 0.92}`,
        `M ${innerW * 0.16} ${cavityTop + 0.3} V ${cavityTop + teethH * 0.92}`,
        `M ${innerW * 0.46} ${cavityTop + 0.6} V ${cavityTop + teethH * 0.86}`,
      ].join(' ')
    : ''

  const tongue =
    innerOpen < 8 || round > 0.55
      ? ''
      : [
          `M ${-innerW * 0.4} ${cavityBottom - 0.5}`,
          `Q 0 ${cavityBottom - innerOpen * 0.2} ${innerW * 0.4} ${cavityBottom - 0.5}`,
          `Q 0 ${cavityBottom + 2.6} ${-innerW * 0.4} ${cavityBottom - 0.5}`,
          'Z',
        ].join(' ')

  return { cavity, tongue, teeth, gaps, upper, lower }
}
