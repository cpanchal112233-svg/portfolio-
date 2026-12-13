import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import type { Emphasis } from '../data/narrative'
import { ErrorBoundary } from './ErrorBoundary'

const ActorScene = lazy(() =>
  import('../three/ActorScene').then((module) => ({ default: module.ActorScene })),
)

const POSES: Record<Emphasis, string> = {
  welcome: '/actor/about.webp',
  point: '/actor/projects.webp',
  present: '/actor/skills.webp',
  reflect: '/actor/experience.webp',
  invite: '/actor/contact.webp',
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function Still({ emphasis, speaking }: { emphasis: Emphasis; speaking: boolean }) {
  return (
    <img
      className={speaking ? 'guide-still is-speaking' : 'guide-still'}
      alt=""
      src={POSES[emphasis]}
      width={760}
      height={1140}
      decoding="async"
    />
  )
}

type ActorStageProps = {
  emphasis: Emphasis
  beatKey: string
  playing: boolean
  speaking: boolean
  talkRef: { current: number }
  compact: boolean
}

type StageMode = 'pending' | 'still' | 'live'

export function ActorStage({ emphasis, beatKey, playing, speaking, talkRef, compact }: ActorStageProps) {
  const progressRef = useRef(0)
  const [mode, setMode] = useState<StageMode>('pending')

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const update = () => {
      setMode(motion.matches || !hasWebGL() ? 'still' : 'live')
    }

    update()
    motion.addEventListener('change', update)
    return () => motion.removeEventListener('change', update)
  }, [])

  if (mode !== 'live') return <Still emphasis={emphasis} speaking={speaking} />

  return (
    <div className="actor-canvas">
      <ErrorBoundary fallback={<Still emphasis={emphasis} speaking={speaking} />} onError={() => setMode('still')}>
        <Suspense fallback={<Still emphasis={emphasis} speaking={speaking} />}>
          <ActorScene
            progressRef={progressRef}
            emphasis={emphasis}
            beatKey={beatKey}
            beatIndex={0}
            layout={compact ? 'dock' : 'rail'}
            playing={playing}
            talkRef={talkRef}
          />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}
