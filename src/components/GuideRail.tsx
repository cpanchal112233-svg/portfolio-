import { useEffect, useRef, useState } from 'react'
import type { SectionMeta } from '../data/narrative'
import { ActorStage } from './ActorStage'

export function GuideRail({ section }: { section: SectionMeta }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    const node = frameRef.current
    if (!node) return

    let onScreen = true
    let visible = document.visibilityState === 'visible'

    const sync = () => setPlaying(onScreen && visible)

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false
      sync()
    })
    observer.observe(node)

    const onVisibility = () => {
      visible = document.visibilityState === 'visible'
      sync()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <aside className="guide" aria-label="Section guide">
      <div className="guide-panel">
        <div className="guide-frame" ref={frameRef}>
          <ActorStage emphasis={section.emphasis} beatKey={section.id} playing={playing} />
        </div>
        <p className="guide-cue">{section.subtitle}</p>
      </div>
    </aside>
  )
}
