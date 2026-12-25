import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { CLIP_DURATION, CLIP_SRC, SECTION_CLIPS, type VideoClipId } from './clips'

export type PixarVideoHandle = {
  playClip: (clip: VideoClipId, options: { sound: boolean }) => Promise<'playing' | 'muted' | 'blocked'>
  showIdle: () => void
  setMuted: (muted: boolean) => void
}

type PixarVideoGuideProps = {
  reduceMotion: boolean
  onEnded: () => void
  onStageActivate?: () => void
}

const CROSSFADE_MS = 280
const IDLE_SRC = `${CLIP_SRC.idle}#t=0.001`
const INLINE_VIDEO_ATTRS = { 'webkit-playsinline': 'true' } as const

function isNotAllowedError(error: unknown) {
  return error instanceof DOMException && error.name === 'NotAllowedError'
}

function applyInlinePlayback(video: HTMLVideoElement) {
  video.playsInline = true
  video.setAttribute('playsinline', '')
  video.setAttribute('webkit-playsinline', 'true')
}

function clipSrcMatches(video: HTMLVideoElement, nextSrc: string) {
  const attr = video.getAttribute('src')
  if (attr === nextSrc) return true
  if (!video.src) return false
  try {
    return new URL(video.src, window.location.href).pathname === nextSrc
  } catch {
    return false
  }
}

async function playSafe(video: HTMLVideoElement) {
  try {
    await video.play()
    return true
  } catch {
    return false
  }
}

export const PixarVideoGuide = forwardRef<PixarVideoHandle, PixarVideoGuideProps>(function PixarVideoGuide(
  { reduceMotion, onEnded, onStageActivate },
  ref,
) {
  const idleRef = useRef<HTMLVideoElement>(null)
  const sectionRef = useRef<HTMLVideoElement>(null)
  const tokenRef = useRef(0)
  const clipRef = useRef<VideoClipId>('idle')
  const mutedRef = useRef(false)
  const reduceRef = useRef(reduceMotion)
  const onEndedRef = useRef(onEnded)
  const onStageActivateRef = useRef(onStageActivate)
  const finishedRef = useRef(false)
  const [sectionVisible, setSectionVisible] = useState(false)
  const [activeClip, setActiveClip] = useState<VideoClipId>('idle')

  reduceRef.current = reduceMotion
  onEndedRef.current = onEnded
  onStageActivateRef.current = onStageActivate

  const notifyEnded = () => {
    if (clipRef.current === 'idle' || finishedRef.current) return
    finishedRef.current = true
    onEndedRef.current()
  }

  const showIdle = () => {
    tokenRef.current += 1
    clipRef.current = 'idle'
    finishedRef.current = true
    setActiveClip('idle')
    setSectionVisible(false)
    const section = sectionRef.current
    if (section) section.pause()
    const idle = idleRef.current
    if (!idle) return
    idle.muted = true
    idle.defaultMuted = true
    if (reduceRef.current) {
      idle.pause()
      return
    }
    void playSafe(idle)
  }

  useImperativeHandle(ref, () => ({
    showIdle,
    setMuted: (nextMuted: boolean) => {
      mutedRef.current = nextMuted
      const section = sectionRef.current
      if (section && clipRef.current !== 'idle') {
        section.muted = nextMuted
        section.defaultMuted = nextMuted
      }
    },
    playClip: async (clip, options) => {
      if (clip === 'idle') {
        showIdle()
        return 'playing'
      }

      const token = ++tokenRef.current
      clipRef.current = clip
      finishedRef.current = false
      setActiveClip(clip)
      const section = sectionRef.current
      const idle = idleRef.current
      if (!section) return 'blocked'

      applyInlinePlayback(section)

      const nextSrc = CLIP_SRC[clip]
      const srcChanged = !clipSrcMatches(section, nextSrc)
      const wantSound = options.sound && !mutedRef.current

      section.muted = !wantSound
      section.defaultMuted = !wantSound

      if (srcChanged) {
        section.src = nextSrc
      } else {
        try {
          section.currentTime = 0
        } catch {
          // Some browsers throw if the media is not yet seekable.
        }
      }

      // iOS Safari drops the user-gesture token across any await, and
      // preload="metadata" often will not fire loadeddata until play() runs.
      const playPromise = section.play()

      let result: 'playing' | 'muted' | 'blocked' = 'blocked'
      try {
        await playPromise
        result = section.muted ? 'muted' : 'playing'
      } catch (error) {
        if (wantSound && isNotAllowedError(error)) {
          section.muted = true
          section.defaultMuted = true
          try {
            await section.play()
            result = 'muted'
          } catch {
            result = 'blocked'
          }
        }
      }

      if (token !== tokenRef.current) return 'blocked'
      if (result === 'blocked') {
        showIdle()
        return 'blocked'
      }

      setSectionVisible(true)
      if (idle && !reduceRef.current) {
        idle.muted = true
        idle.defaultMuted = true
        void playSafe(idle)
      }
      return result
    },
  }))

  useEffect(() => {
    const idle = idleRef.current
    const section = sectionRef.current
    if (idle) {
      applyInlinePlayback(idle)
      idle.defaultMuted = true
      idle.muted = true
    }
    if (section) {
      applyInlinePlayback(section)
      section.defaultMuted = true
      section.muted = true
      if (!section.getAttribute('src')) section.src = CLIP_SRC.about
    }

    if (!idle) return
    if (reduceMotion) {
      idle.pause()
      try {
        idle.currentTime = 0
      } catch {
        // Ignore seek errors before metadata is ready.
      }
      return
    }
    void playSafe(idle)
  }, [reduceMotion])

  useEffect(() => {
    SECTION_CLIPS.forEach((id) => {
      const probe = document.createElement('video')
      probe.preload = 'metadata'
      probe.src = CLIP_SRC[id]
    })
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const handleEnded = () => notifyEnded()
    const handlePause = () => {
      if (section.ended) notifyEnded()
    }
    section.addEventListener('ended', handleEnded)
    section.addEventListener('pause', handlePause)
    return () => {
      section.removeEventListener('ended', handleEnded)
      section.removeEventListener('pause', handlePause)
    }
  }, [])

  useEffect(() => {
    if (!sectionVisible) return undefined
    const timer = window.setInterval(() => {
      const section = sectionRef.current
      if (!section || clipRef.current === 'idle' || finishedRef.current) return
      const duration =
        Number.isFinite(section.duration) && section.duration > 0
          ? section.duration
          : CLIP_DURATION[clipRef.current]
      const finished =
        section.ended ||
        (section.paused && duration > 0 && section.currentTime >= duration - 0.12)
      if (finished) notifyEnded()
    }, 200)
    return () => window.clearInterval(timer)
  }, [sectionVisible])

  useEffect(() => {
    if (sectionVisible) return undefined
    const timer = window.setTimeout(() => {
      const section = sectionRef.current
      if (section && clipRef.current === 'idle') section.pause()
    }, CROSSFADE_MS)
    return () => window.clearTimeout(timer)
  }, [sectionVisible])

  return (
    <div
      className="pixar-video-stage"
      data-clip={sectionVisible ? activeClip : 'idle'}
      onClick={() => onStageActivateRef.current?.()}
    >
      <video
        ref={idleRef}
        className={sectionVisible ? 'pixar-video-layer' : 'pixar-video-layer is-visible'}
        src={IDLE_SRC}
        muted
        loop
        autoPlay={!reduceMotion}
        playsInline
        preload="auto"
        poster="/videos/avatar/idle-poster.jpg"
        aria-hidden="true"
        data-guide-video="idle"
        {...INLINE_VIDEO_ATTRS}
      />
      <video
        ref={sectionRef}
        className={sectionVisible ? 'pixar-video-layer is-visible' : 'pixar-video-layer'}
        playsInline
        preload="metadata"
        aria-hidden="true"
        data-guide-video="section"
        {...INLINE_VIDEO_ATTRS}
      />
    </div>
  )
})
