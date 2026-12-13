import { useEffect, useState } from 'react'
import type { SectionMeta } from '../data/narrative'
import { useGuideVoice } from '../guide/useGuideVoice'
import { ActorStage } from './ActorStage'

export function GuideRail({ section }: { section: SectionMeta }) {
  const [compact, setCompact] = useState(false)
  const [open, setOpen] = useState(true)
  const voice = useGuideVoice(section.id)
  const showFigure = !compact || open

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1099px)')
    const update = () => setCompact(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const hearLabel = voice.mode === 'blocked' ? 'Hear me introduce myself' : voice.mode === 'live' ? 'Mute' : 'Unmute'
  const onHear = voice.mode === 'blocked' ? voice.hear : voice.toggleMute

  return (
    <aside className={compact && !open ? 'guide is-collapsed' : 'guide'} aria-label="Portfolio guide">
      <div className="guide-panel">
        {showFigure ? (
          <div className="guide-frame">
            <ActorStage
              emphasis={section.emphasis}
              beatKey={section.id}
              playing={showFigure}
              speaking={voice.speaking}
              talkRef={voice.talkRef}
              compact={compact}
            />
          </div>
        ) : null}
        <div className="guide-side">
          <p className={voice.speaking ? 'guide-cue is-speaking' : 'guide-cue'}>
            {voice.words.map((word, index) => (
              <span className={word.current ? 'guide-word is-current' : 'guide-word'} key={`${word.text}-${index}`}>
                {word.text}{' '}
              </span>
            ))}
          </p>
          <div className="guide-controls">
            <button
              className={voice.mode === 'blocked' ? 'guide-btn is-primary' : 'guide-btn'}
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
