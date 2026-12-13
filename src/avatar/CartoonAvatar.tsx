import { useLayoutEffect, useRef } from 'react'
import type { Emphasis } from '../data/narrative'
import type { LipSample } from './visemes'
import { REST_LIP } from './visemes'
import { mouthPaths } from './mouth'
import { createRig, stepRig, type Glance, type HandPose, type RigSnapshot } from './rig'
import { HandGlyphs } from './hands'

type CartoonAvatarProps = {
  emphasis: Emphasis
  lipRef: { current: LipSample }
  glance: Glance
  compact: boolean
}

function setPath(node: SVGPathElement | null, d: string) {
  if (!node) return
  if (!d) {
    node.setAttribute('display', 'none')
    return
  }
  node.removeAttribute('display')
  node.setAttribute('d', d)
}

function showHand(group: SVGGElement | null, pose: HandPose) {
  if (!group) return
  for (const node of group.children) {
    if (!(node instanceof SVGElement)) continue
    const kind = node.getAttribute('data-hand')
    if (kind === pose) node.removeAttribute('display')
    else node.setAttribute('display', 'none')
  }
}

function applySnapshot(
  nodes: {
    svg: SVGSVGElement | null
    body: SVGGElement | null
    chest: SVGGElement | null
    head: SVGGElement | null
    brows: SVGGElement | null
    jaw: SVGGElement | null
    irisL: SVGGElement | null
    irisR: SVGGElement | null
    lidL: SVGRectElement | null
    lidR: SVGRectElement | null
    smileL: SVGPathElement | null
    smileR: SVGPathElement | null
    cavity: SVGPathElement | null
    tongue: SVGPathElement | null
    teeth: SVGPathElement | null
    gaps: SVGPathElement | null
    upper: SVGPathElement | null
    lower: SVGPathElement | null
    rShoulder: SVGGElement | null
    rElbow: SVGGElement | null
    rWrist: SVGGElement | null
    rHand: SVGGElement | null
    lShoulder: SVGGElement | null
    lElbow: SVGGElement | null
    lWrist: SVGGElement | null
    lHand: SVGGElement | null
  },
  snap: RigSnapshot,
) {
  const paths = mouthPaths(snap.mouth)
  nodes.svg?.setAttribute('data-viseme', snap.viseme)
  nodes.svg?.setAttribute('data-speaking', snap.speaking ? 'true' : 'false')
  nodes.body?.setAttribute('transform', `translate(${snap.bodyX.toFixed(2)} 0) rotate(${snap.bodyRot.toFixed(2)} 240 540)`)
  nodes.chest?.setAttribute('transform', `translate(0 ${(-snap.breath).toFixed(2)})`)
  nodes.head?.setAttribute(
    'transform',
    `rotate(${snap.headTilt.toFixed(2)} 240 304) translate(${snap.headTurn.toFixed(2)} ${(snap.headNod - snap.breath * 0.5).toFixed(2)})`,
  )
  nodes.brows?.setAttribute('transform', `translate(0 ${(-snap.brow).toFixed(2)})`)
  nodes.jaw?.setAttribute('transform', `translate(0 ${snap.jawDrop.toFixed(2)})`)
  nodes.irisL?.setAttribute('transform', `translate(${(204 + snap.glanceX).toFixed(2)} ${(176 + snap.glanceY).toFixed(2)})`)
  nodes.irisR?.setAttribute('transform', `translate(${(276 + snap.glanceX).toFixed(2)} ${(176 + snap.glanceY).toFixed(2)})`)

  const lidY = (119 + 38 * snap.blink).toFixed(2)
  nodes.lidL?.setAttribute('y', lidY)
  nodes.lidR?.setAttribute('y', lidY)
  if (nodes.smileL) nodes.smileL.setAttribute('opacity', snap.smileLine.toFixed(3))
  if (nodes.smileR) nodes.smileR.setAttribute('opacity', snap.smileLine.toFixed(3))

  setPath(nodes.cavity, paths.cavity)
  setPath(nodes.tongue, paths.tongue)
  setPath(nodes.teeth, paths.teeth)
  setPath(nodes.gaps, paths.gaps)
  setPath(nodes.upper, paths.upper)
  setPath(nodes.lower, paths.lower)

  nodes.rShoulder?.setAttribute('transform', `rotate(${snap.rShoulder.toFixed(2)})`)
  nodes.rElbow?.setAttribute('transform', `rotate(${snap.rElbow.toFixed(2)})`)
  nodes.rWrist?.setAttribute('transform', `rotate(${snap.rWrist.toFixed(2)})`)
  nodes.lShoulder?.setAttribute('transform', `rotate(${snap.lShoulder.toFixed(2)})`)
  nodes.lElbow?.setAttribute('transform', `rotate(${snap.lElbow.toFixed(2)})`)
  nodes.lWrist?.setAttribute('transform', `rotate(${snap.lWrist.toFixed(2)})`)
  showHand(nodes.rHand, snap.rHand)
  showHand(nodes.lHand, snap.lHand)
}

export function CartoonAvatar({ emphasis, lipRef, glance, compact }: CartoonAvatarProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const bodyRef = useRef<SVGGElement>(null)
  const chestRef = useRef<SVGGElement>(null)
  const headRef = useRef<SVGGElement>(null)
  const browsRef = useRef<SVGGElement>(null)
  const jawRef = useRef<SVGGElement>(null)
  const irisLRef = useRef<SVGGElement>(null)
  const irisRRef = useRef<SVGGElement>(null)
  const lidLRef = useRef<SVGRectElement>(null)
  const lidRRef = useRef<SVGRectElement>(null)
  const smileLRef = useRef<SVGPathElement>(null)
  const smileRRef = useRef<SVGPathElement>(null)
  const cavityRef = useRef<SVGPathElement>(null)
  const tongueRef = useRef<SVGPathElement>(null)
  const teethRef = useRef<SVGPathElement>(null)
  const gapsRef = useRef<SVGPathElement>(null)
  const upperRef = useRef<SVGPathElement>(null)
  const lowerRef = useRef<SVGPathElement>(null)
  const rShoulderRef = useRef<SVGGElement>(null)
  const rElbowRef = useRef<SVGGElement>(null)
  const rWristRef = useRef<SVGGElement>(null)
  const rHandRef = useRef<SVGGElement>(null)
  const lShoulderRef = useRef<SVGGElement>(null)
  const lElbowRef = useRef<SVGGElement>(null)
  const lWristRef = useRef<SVGGElement>(null)
  const lHandRef = useRef<SVGGElement>(null)

  const emphasisRef = useRef(emphasis)
  const glanceRef = useRef(glance)
  emphasisRef.current = emphasis
  glanceRef.current = glance

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nodes = {
      svg: svgRef.current,
      body: bodyRef.current,
      chest: chestRef.current,
      head: headRef.current,
      brows: browsRef.current,
      jaw: jawRef.current,
      irisL: irisLRef.current,
      irisR: irisRRef.current,
      lidL: lidLRef.current,
      lidR: lidRRef.current,
      smileL: smileLRef.current,
      smileR: smileRRef.current,
      cavity: cavityRef.current,
      tongue: tongueRef.current,
      teeth: teethRef.current,
      gaps: gapsRef.current,
      upper: upperRef.current,
      lower: lowerRef.current,
      rShoulder: rShoulderRef.current,
      rElbow: rElbowRef.current,
      rWrist: rWristRef.current,
      rHand: rHandRef.current,
      lShoulder: lShoulderRef.current,
      lElbow: lElbowRef.current,
      lWrist: lWristRef.current,
      lHand: lHandRef.current,
    }

    const rig = createRig(emphasisRef.current)
    if (reduced) {
      applySnapshot(nodes, stepRig(rig, lipRef.current, emphasisRef.current, glanceRef.current, 0, 1))
      return
    }

    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      applySnapshot(
        nodes,
        stepRig(rig, lipRef.current, emphasisRef.current, glanceRef.current, now / 1000, dt),
      )
      frame = window.requestAnimationFrame(tick)
    }
    applySnapshot(nodes, stepRig(rig, lipRef.current ?? REST_LIP, emphasisRef.current, glanceRef.current, 0, 0.016))
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [lipRef])

  return (
    <svg
      ref={svgRef}
      className="cartoon-avatar"
      viewBox={compact ? '24 8 432 470' : '-16 -8 512 676'}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      data-gesture={emphasis}
      data-viseme="smile"
      data-speaking="false"
    >
      <defs>
        <linearGradient id="ava-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8d7b6" />
          <stop offset="58%" stopColor="#f0c29c" />
          <stop offset="100%" stopColor="#e3ad84" />
        </linearGradient>
        <linearGradient id="ava-skin-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#efc09a" />
          <stop offset="100%" stopColor="#d79d78" />
        </linearGradient>
        <radialGradient id="ava-face" cx="48%" cy="36%" r="68%">
          <stop offset="0%" stopColor="#fbe2c6" />
          <stop offset="62%" stopColor="#f1c5a1" />
          <stop offset="100%" stopColor="#e0aa82" />
        </radialGradient>
        <linearGradient id="ava-suit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3266d6" />
          <stop offset="42%" stopColor="#1d4ab8" />
          <stop offset="100%" stopColor="#153484" />
        </linearGradient>
        <linearGradient id="ava-sleeve" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#16398a" />
          <stop offset="42%" stopColor="#2d63d6" />
          <stop offset="100%" stopColor="#17398c" />
        </linearGradient>
        <linearGradient id="ava-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a3428" />
          <stop offset="28%" stopColor="#241810" />
          <stop offset="100%" stopColor="#120c0a" />
        </linearGradient>
        <linearGradient id="ava-shoe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b47948" />
          <stop offset="100%" stopColor="#6a3e22" />
        </linearGradient>
        <linearGradient id="ava-lip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e08b7c" />
          <stop offset="100%" stopColor="#a85a52" />
        </linearGradient>
        <clipPath id="ava-eye-l">
          <ellipse cx="204" cy="176" rx="17" ry="19" />
        </clipPath>
        <clipPath id="ava-eye-r">
          <ellipse cx="276" cy="176" rx="17" ry="19" />
        </clipPath>
      </defs>

      <g ref={bodyRef}>
        <ellipse cx="240" cy="628" rx="86" ry="13" fill="#1b1915" opacity="0.14" />

        <path d="M198 518 L184 608 Q180 624 214 626 L236 618 L230 518 Z" fill="url(#ava-suit)" />
        <path d="M250 518 L244 618 L272 626 Q310 622 298 606 L282 518 Z" fill="#17398f" />
        <path d="M168 612 L162 630 Q178 646 230 640 L236 618 Q200 606 176 612 Z" fill="url(#ava-shoe)" />
        <path d="M248 616 L256 638 Q300 648 332 632 L318 614 Q286 604 258 614 Z" fill="url(#ava-shoe)" />
        <path d="M176 622 H220" fill="none" stroke="#5c341c" strokeWidth="2" opacity="0.35" />
        <path d="M268 622 H312" fill="none" stroke="#5c341c" strokeWidth="2" opacity="0.35" />

        <g ref={chestRef}>
          <path
            d="M146 356 C168 312 200 298 240 306 C280 298 312 312 334 356 L324 448 C320 498 292 520 258 524 L222 524 C188 520 160 498 156 448 Z"
            fill="url(#ava-suit)"
          />
          <path d="M196 324 L232 402 L242 348 Z" fill="#16357f" />
          <path d="M284 324 L248 402 L238 348 Z" fill="#1a3f96" />
          <path d="M210 326 L240 436 L270 326 Q240 342 210 326 Z" fill="#f7f6f2" />
          <path d="M204 314 L230 352 L240 336 L250 352 L276 314 Q240 304 204 314 Z" fill="#fbfaf7" />
          <circle cx="240" cy="368" r="3.1" fill="#f3f1ec" stroke="#d9d6cf" strokeWidth="0.6" />
          <circle cx="240" cy="394" r="3.1" fill="#f3f1ec" stroke="#d9d6cf" strokeWidth="0.6" />
          <circle cx="240" cy="420" r="3.1" fill="#f3f1ec" stroke="#d9d6cf" strokeWidth="0.6" />
          <rect x="276" y="386" width="36" height="28" rx="4" fill="#2457c4" stroke="#16357f" strokeWidth="1.4" />
          <path d="M282 392 H306" stroke="#d7e2f8" strokeWidth="1.2" opacity="0.7" />
          <rect x="176" y="498" width="128" height="16" rx="3" fill="#7a4e2c" />
          <rect x="226" y="494" width="28" height="22" rx="3" fill="#c6a36a" />
          <rect x="234" y="500" width="12" height="10" rx="1.5" fill="#8a6234" />

          <g transform="translate(328, 372)">
            <g ref={lShoulderRef}>
              <circle cx="0" cy="2" r="18" fill="#16357f" />
              <path d="M-15 8 C-19 36 -15 62 -12 70 L12 70 C15 62 19 36 15 8 Z" fill="url(#ava-sleeve)" />
              <g transform="translate(0, 66)">
                <g ref={lElbowRef}>
                  <circle r="12" fill="#1e4cb8" />
                  <path d="M-11 4 C-13 28 -12 50 -10 56 L10 56 C12 50 13 28 11 4 Z" fill="#2457c8" />
                  <rect x="-13" y="48" width="26" height="10" rx="3" fill="#f4f3ef" />
                  <g transform="translate(0, 58) scale(-1, 1)">
                    <g ref={lWristRef}>
                      <g ref={lHandRef}>
                        <HandGlyphs />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>

          <g transform="translate(152, 372)">
            <g ref={rShoulderRef}>
              <circle cx="0" cy="2" r="19" fill="#14306f" />
              <path d="M-16 8 C-20 38 -16 64 -13 72 L13 72 C16 64 20 38 16 8 Z" fill="url(#ava-sleeve)" />
              <g transform="translate(0, 68)">
                <g ref={rElbowRef}>
                  <circle r="12.5" fill="#1a45aa" />
                  <path d="M-11 4 C-14 30 -12 52 -10 58 L10 58 C12 52 14 30 11 4 Z" fill="#2a5ed0" />
                  <rect x="-13" y="49" width="26" height="10" rx="3" fill="#f7f6f2" />
                  <g transform="translate(0, 59)">
                    <g ref={rWristRef}>
                      <g ref={rHandRef}>
                        <HandGlyphs />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>

        <g ref={headRef}>
          <path
            d="M158 188 C148 110 176 28 248 18 C330 8 392 72 368 156 C378 190 350 214 318 196 C308 120 268 72 214 92 C178 110 164 150 168 186 C162 200 156 198 158 188 Z"
            fill="url(#ava-hair)"
          />
          <ellipse cx="152" cy="198" rx="15" ry="22" fill="url(#ava-skin-deep)" />
          <ellipse cx="328" cy="198" rx="15" ry="22" fill="url(#ava-skin-deep)" />
          <ellipse cx="154" cy="198" rx="7" ry="12" fill="#e0aa84" />
          <ellipse cx="326" cy="198" rx="7" ry="12" fill="#e0aa84" />
          <path
            d="M214 268 Q240 292 266 268 L262 318 Q240 332 218 318 Z"
            fill="url(#ava-skin)"
          />
          <ellipse cx="240" cy="186" rx="94" ry="106" fill="url(#ava-face)" />
          <ellipse cx="188" cy="214" rx="22" ry="12" fill="#e89284" opacity="0.28" />
          <ellipse cx="292" cy="214" rx="22" ry="12" fill="#e89284" opacity="0.28" />

          <g clipPath="url(#ava-eye-l)">
            <ellipse cx="204" cy="176" rx="17" ry="19" fill="#fffdfb" />
            <g ref={irisLRef}>
              <circle r="8.4" fill="#6a4128" />
              <circle r="3.8" cy="0.4" fill="#1a120c" />
              <circle cx="-2.4" cy="-2.8" r="1.7" fill="#fff" />
            </g>
            <rect ref={lidLRef} x="182" y="119" width="44" height="38" fill="#f0c4a2" />
          </g>
          <g clipPath="url(#ava-eye-r)">
            <ellipse cx="276" cy="176" rx="17" ry="19" fill="#fffdfb" />
            <g ref={irisRRef}>
              <circle r="8.4" fill="#6a4128" />
              <circle r="3.8" cy="0.4" fill="#1a120c" />
              <circle cx="-2.4" cy="-2.8" r="1.7" fill="#fff" />
            </g>
            <rect ref={lidRRef} x="254" y="119" width="44" height="38" fill="#f0c4a2" />
          </g>

          <g ref={browsRef} fill="none" stroke="#1a120e" strokeLinecap="round">
            <path d="M182 156 Q204 142 228 154" strokeWidth="5.2" />
            <path d="M252 154 Q276 142 298 156" strokeWidth="5.2" />
          </g>

          <path d="M234 186 Q246 208 236 214 Q228 204 234 190" fill="#e2ae88" />
          <path d="M228 214 Q240 220 252 214" fill="none" stroke="#d9a484" strokeWidth="1.4" strokeLinecap="round" />

          <g ref={smileLRef} opacity="0.4">
            <path d="M176 214 Q166 224 172 234" fill="none" stroke="#e09a86" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          <g ref={smileRRef} opacity="0.4">
            <path d="M304 214 Q314 224 308 234" fill="none" stroke="#e09a86" strokeWidth="1.6" strokeLinecap="round" />
          </g>

          <path
            d="M162 196 C154 228 162 258 188 272 L182 256 C166 240 160 216 170 192 Z"
            fill="#16100e"
          />
          <path
            d="M318 196 C326 228 318 258 292 272 L298 256 C314 240 320 216 310 192 Z"
            fill="#16100e"
          />

          <g ref={jawRef}>
            <path
              d="M190 244 C204 296 276 296 290 244 C266 272 214 272 190 244 Z"
              fill="#16100e"
            />
          </g>

          <g transform="translate(240 214)">
            <path ref={cavityRef} fill="#3d1824" />
            <path ref={tongueRef} fill="#d46a68" />
            <path ref={teethRef} fill="#fffaf6" />
            <path ref={gapsRef} fill="none" stroke="#e6d5c8" strokeWidth="0.8" />
            <path ref={upperRef} fill="url(#ava-lip)" fillRule="evenodd" stroke="#8a403c" strokeWidth="0.9" strokeLinejoin="round" />
            <path ref={lowerRef} fill="#c56b62" stroke="#8a403c" strokeWidth="0.9" strokeLinejoin="round" />
          </g>

          <path d="M208 196 Q224 206 236 196 Q224 200 208 196 Z" fill="#1a120e" />
          <path d="M272 196 Q256 206 244 196 Q256 200 272 196 Z" fill="#1a120e" />

          <path
            d="M178 118 C198 62 250 36 318 58 C286 40 236 58 206 96 C196 114 186 128 178 118 Z"
            fill="#24160f"
          />
          <path
            d="M220 58 C258 42 304 56 324 86 C292 64 250 68 224 92 C218 76 216 66 220 58 Z"
            fill="#5c4030"
            opacity="0.9"
          />
          <path d="M168 124 C160 156 166 178 178 186 C172 160 170 140 178 122 Z" fill="#120c0a" />
          <path d="M312 124 C320 156 314 178 302 186 C308 160 310 140 302 122 Z" fill="#120c0a" />

          <g fill="none" stroke="#cbb892" strokeWidth="2.5">
            <ellipse cx="204" cy="176" rx="27" ry="23" />
            <ellipse cx="276" cy="176" rx="27" ry="23" />
            <path d="M231 174 H249" strokeWidth="2.2" />
            <path d="M177 170 L156 160" strokeWidth="2.2" />
            <path d="M303 170 L324 160" strokeWidth="2.2" />
          </g>
          <path d="M188 166 Q200 162 210 168" fill="none" stroke="#fff" strokeWidth="1.4" opacity="0.75" />
          <path d="M260 166 Q272 162 282 168" fill="none" stroke="#fff" strokeWidth="1.4" opacity="0.7" />
        </g>
      </g>
    </svg>
  )
}
