import type { Emphasis } from '../data/narrative'
import type { LipSample } from '../avatar/visemes'
import { CartoonAvatar } from '../avatar/CartoonAvatar'

type ActorStageProps = {
  emphasis: Emphasis
  lipRef: { current: LipSample }
  compact: boolean
}

export function ActorStage({ emphasis, lipRef, compact }: ActorStageProps) {
  return (
    <CartoonAvatar
      emphasis={emphasis}
      lipRef={lipRef}
      glance={compact ? 'up' : 'left'}
      compact={compact}
    />
  )
}
