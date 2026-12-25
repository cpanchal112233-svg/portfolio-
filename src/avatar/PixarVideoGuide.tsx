import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { CLIP_SRC, SECTION_CLIPS, type VideoClipId } from './clips'

export type PixarVideoHandle = {
  playClip: (clip: VideoClipId, options: { sound: boolean }) => Promise<'playing' | 'muted' | 'blocked'>
  showIdle: () => void
  setMuted: (muted: boolean) => void
}

type PixarVideoGuideProps = {
  reduceMotion: boolean
  onEnded: () => void
}

const CROSSFADE_MS = 280

function waitForFrame(video: HTMLVideoElement) {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve()
  return new Promise<void>((resolve, reject) => {
    const finish = (ok: boolean) => {
      video.removeEventListener('loadeddata', onReady)
      video.removeEventListener('canplay', onReady)
      video.removeEventListener('error', onError)
      if (ok) resolve()
      else reject(new Error('video'))
    }
    const onReady = () => finish(true)
    const onError = () => finish(false)
    video.addEventListener('loadeddata', onReady)
    video.addEventListener('canplay', onReady)
    video.addEventListener('error', onError)
  })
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
  { reduceMotion, onEnded },
  ref,
) {
  const idleRef = useRef<HTMLVideoElement>(null)
  const sectionRef = useRef<HTMLVideoElement>(null)
  const tokenRef = useRef(0)
  const clipRef = useRef<VideoClipId>('idle')
  const mutedRef = useRef(false)
  const reduceRef = useRef(reduceMotion)
  const onEndedRef = useRef(onEnded)
  const [sectionVisible, setSectionVisible] = useState(false)
  const [activeClip, setActiveClip] = useState<VideoClipId>('idle')
  const [sectionSrc, setSectionSrc] = useState(CLIP_SRC.about)

  reduceRef.current = reduceMotion
  onEndedRef.current = onEnded

  const showIdle = () => {
    tokenRef.current += 1
    clipRef.current = 'idle'
    setActiveClip('idle')
    setSectionVisible(false)
    const section = sectionRef.current
    if (section) section.pause()
    const idle = idleRef.current
    if (!idle) return
    idle.muted = true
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
      if (section && clipRef.current !== 'idle') section.muted = nextMuted
    },
    playClip: async (clip, options) => {
      if (clip === 'idle') {
        showIdle()
        return 'playing'
      }

      const token = ++tokenRef.current
      clipRef.current = clip
      setActiveClip(clip)
      const section = sectionRef.current
      const idle = idleRef.current
      if (!section) return 'blocked'

      const nextSrc = CLIP_SRC[clip]
      const srcChanged = section.getAttribute('src') !== nextSrc
      if (srcChanged) {
        setSectionSrc(nextSrc)
        section.src = nextSrc
        section.load()
      }

      try {
        if (srcChanged || section.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          await waitForFrame(section)
        }
      } catch {
        if (token === tokenRef.current) showIdle()
        return 'blocked'
      }
      if (token !== tokenRef.current) return 'blocked'

      try {
        section.currentTime = 0
      } catch {
        // Some browsers throw if the media is not yet seekable.
      }

      const wantSound = options.sound && !mutedRef.current
      section.muted = !wantSound
      let started = await playSafe(section)
      let result: 'playing' | 'muted' | 'blocked' = started ? (section.muted ? 'muted' : 'playing') : 'blocked'

      if (!started && wantSound) {
        section.muted = true
        started = await playSafe(section)
        result = started ? 'muted' : 'blocked'
      }

      if (token !== tokenRef.current) return 'blocked'
      if (!started) {
        showIdle()
        return 'blocked'
      }

      setSectionVisible(true)
      if (idle && !reduceRef.current) {
        idle.muted = true
        void playSafe(idle)
      }
      return result
    },
  }))

  useEffect(() => {
    const idle = idleRef.current
    if (!idle) return
    idle.muted = true
    idle.defaultMuted = true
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
    const handleEnded = () => {
      if (clipRef.current === 'idle') return
      onEndedRef.current()
    }
    section.addEventListener('ended', handleEnded)
    return () => section.removeEventListener('ended', handleEnded)
  }, [])

  useEffect(() => {
    if (sectionVisible) return undefined
    const timer = window.setTimeout(() => {
      const section = sectionRef.current
      if (section && clipRef.current === 'idle') section.pause()
    }, CROSSFADE_MS)
    return () => window.clearTimeout(timer)
  }, [sectionVisible])

  return (
    <div className="pixar-video-stage" data-clip={sectionVisible ? activeClip : 'idle'}>
      <video
        ref={idleRef}
        className={sectionVisible ? 'pixar-video-layer' : 'pixar-video-layer is-visible'}
        src={CLIP_SRC.idle}
        muted
        loop
        autoPlay={!reduceMotion}
        playsInline
        preload="auto"
        poster="/videos/avatar/idle-poster.jpg"
        aria-hidden="true"
        data-guide-video="idle"
      />
      <video
        ref={sectionRef}
        className={sectionVisible ? 'pixar-video-layer is-visible' : 'pixar-video-layer'}
        src={sectionSrc}
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        data-guide-video="section"
      />
    </div>
  )
})
