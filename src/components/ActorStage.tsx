import type { Ref } from 'react'
import { PixarVideoGuide, type PixarVideoHandle } from '../avatar/PixarVideoGuide'

type ActorStageProps = {
  playerRef: Ref<PixarVideoHandle>
  reduceMotion: boolean
  onEnded: () => void
  onStageActivate?: () => void
}

export function ActorStage({ playerRef, reduceMotion, onEnded, onStageActivate }: ActorStageProps) {
  return (
    <PixarVideoGuide
      ref={playerRef}
      reduceMotion={reduceMotion}
      onEnded={onEnded}
      onStageActivate={onStageActivate}
    />
  )
}
