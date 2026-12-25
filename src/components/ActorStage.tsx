import type { Emphasis, SectionId } from '../data/narrative'
import type { LipSample } from '../avatar/visemes'
import { PixarAvatar } from '../avatar/PixarAvatar'

type ActorStageProps = {
  sectionId: SectionId
  emphasis: Emphasis
  lipRef: { current: LipSample }
  compact: boolean
}

export function ActorStage({ sectionId, emphasis, lipRef, compact }: ActorStageProps) {
  return <PixarAvatar sectionId={sectionId} emphasis={emphasis} lipRef={lipRef} compact={compact} />
}
