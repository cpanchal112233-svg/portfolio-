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

function Still({ emphasis }: { emphasis: Emphasis }) {
  return (
    <img
      className="guide-still"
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
}

type StageMode = 'pending' | 'off' | 'still' | 'live'

export function ActorStage({ emphasis, beatKey, playing }: ActorStageProps) {
  const progressRef = useRef(0)
  const [mode, setMode] = useState<StageMode>('pending')

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const wide = window.matchMedia('(min-width: 1100px)')

    const update = () => {
      if (!wide.matches) {
        setMode('off')
        return
      }
      setMode(!motion.matches && hasWebGL() ? 'live' : 'still')
    }

    update()
    motion.addEventListener('change', update)
    wide.addEventListener('change', update)
    return () => {
      motion.removeEventListener('change', update)
      wide.removeEventListener('change', update)
    }
  }, [])

  if (mode === 'off') return null
  if (mode !== 'live') return <Still emphasis={emphasis} />

  return (
    <div className="actor-canvas">
      <ErrorBoundary fallback={<Still emphasis={emphasis} />} onError={() => setMode('still')}>
        <Suspense fallback={<Still emphasis={emphasis} />}>
          <ActorScene
            progressRef={progressRef}
            emphasis={emphasis}
            beatKey={beatKey}
            beatIndex={0}
            layout="rail"
            playing={playing}
          />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}
