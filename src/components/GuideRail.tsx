import { useEffect, useRef, useState } from 'react'
import type { PixarVideoHandle } from '../avatar/PixarVideoGuide'
import type { SectionMeta } from '../data/narrative'
import { useGuideVideo } from '../guide/useGuideVideo'
import { ActorStage } from './ActorStage'

export function GuideRail({ section }: { section: SectionMeta }) {
  const [compact, setCompact] = useState(false)
  const [open, setOpen] = useState(true)
  const playerRef = useRef<PixarVideoHandle>(null)
  const voice = useGuideVideo(section.id, playerRef)
  const showFigure = !compact || open

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1099px)')
    const update = () => setCompact(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const hearLabel = voice.needsUnmute
    ? 'Unmute'
    : voice.mode === 'blocked'
      ? 'Hear Chintan'
      : voice.mode === 'live'
        ? 'Mute'
        : 'Unmute'
  const onHear = voice.mode === 'blocked' && !voice.needsUnmute ? voice.hear : voice.toggleMute
  const onStageActivate = () => {
    if (voice.mode === 'blocked' && !voice.needsUnmute) {
      void voice.hear()
      return
    }
    if (voice.needsUnmute) {
      void voice.toggleMute()
      return
    }
    void voice.replay()
  }

  return (
    <aside className={compact && !open ? 'guide is-collapsed' : 'guide'} aria-label="Portfolio guide">
      <div className="guide-panel">
        <div className={showFigure ? 'guide-frame' : 'guide-frame is-hidden'}>
          <ActorStage
            playerRef={playerRef}
            reduceMotion={voice.reduceMotion}
            onEnded={voice.handleEnded}
            onStageActivate={onStageActivate}
          />
        </div>
        <div className="guide-side">
          <p className={voice.speaking ? 'guide-cue is-speaking' : 'guide-cue'}>{voice.caption}</p>
          {voice.needsUnmute ? <p className="guide-unmute-hint">Sound is ready — tap Unmute to hear Chintan.</p> : null}
          <div className="guide-controls">
            <button
              className={voice.mode === 'blocked' || voice.needsUnmute ? 'guide-btn is-primary' : 'guide-btn'}
              type="button"
              onClick={() => void onHear()}
            >
              {hearLabel}
            </button>
            <button className="guide-btn" type="button" onClick={() => void voice.toggleTour()}>
              {voice.touring ? 'Stop tour' : 'Start guided tour'}
            </button>
            <button className="guide-btn" type="button" onClick={() => void voice.replay()}>
              Replay
            </button>
            {compact ? (
              <button className="guide-btn" type="button" onClick={() => setOpen((current) => !current)}>
                {open ? 'Minimise' : 'Show me'}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </aside>
  )
}
