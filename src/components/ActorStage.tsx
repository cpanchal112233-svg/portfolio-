import type { Emphasis } from '../data/narrative'
import type { LipSample } from '../avatar/visemes'
import { PixarAvatar } from '../avatar/PixarAvatar'

type ActorStageProps = {
  emphasis: Emphasis
  lipRef: { current: LipSample }
  compact: boolean
}

export function ActorStage({ emphasis, lipRef, compact }: ActorStageProps) {
  return <PixarAvatar emphasis={emphasis} lipRef={lipRef} compact={compact} />
}
