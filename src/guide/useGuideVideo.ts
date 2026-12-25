import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { clipForSection } from '../avatar/clips'
import type { PixarVideoHandle } from '../avatar/PixarVideoGuide'
import { sectionIds, type SectionId } from '../data/narrative'
import captions from './captions.json'

export type VoiceMode = 'blocked' | 'muted' | 'live'

type GuideTrack = { text: string }

const tracks = captions as Record<SectionId, GuideTrack>

export function useGuideVideo(sectionId: SectionId, playerRef: RefObject<PixarVideoHandle | null>) {
  const [mode, setMode] = useState<VoiceMode>('blocked')
  const [touring, setTouring] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [needsUnmute, setNeedsUnmute] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [captionId, setCaptionId] = useState<SectionId>(sectionId)

  const modeRef = useRef<VoiceMode>('blocked')
  const sectionRef = useRef(sectionId)
  const tourRef = useRef(false)
  const tokenRef = useRef(0)
  const unlockedRef = useRef(false)
  const clickPlayRef = useRef(false)
  const booted = useRef(false)

  sectionRef.current = sectionId

  const setVoiceMode = useCallback((next: VoiceMode) => {
    modeRef.current = next
    setMode(next)
  }, [])

  const playSection = useCallback(
    async (id: SectionId, sound: boolean) => {
      const token = ++tokenRef.current
      const clip = clipForSection(id)
      setCaptionId(id)
      const player = playerRef.current
      if (!clip || !player) {
        player?.showIdle()
        setSpeaking(false)
        return
      }

      setSpeaking(true)
      const result = await player.playClip(clip, { sound })
      if (token !== tokenRef.current) return
      if (result === 'blocked') {
        setSpeaking(false)
        return
      }
      if (result === 'muted' && sound) {
        setNeedsUnmute(true)
        setVoiceMode('muted')
        return
      }
      if (sound && result === 'playing') {
        setNeedsUnmute(false)
        setVoiceMode('live')
      }
    },
    [playerRef, setVoiceMode],
  )

  const handleEnded = useCallback(() => {
    setSpeaking(false)
    playerRef.current?.showIdle()
    if (!tourRef.current) return
    const current = sectionIds.indexOf(sectionRef.current)
    const next = sectionIds[current + 1]
    if (!next) {
      tourRef.current = false
      setTouring(false)
      return
    }
    document.getElementById(next)?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    window.setTimeout(() => {
      if (!tourRef.current) return
      void playSection(next, modeRef.current === 'live')
    }, 420)
  }, [playSection, playerRef, reduceMotion])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduceMotion(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    setCaptionId(sectionId)
    if (!booted.current) {
      booted.current = true
      return
    }
    if (tourRef.current) return
    if (!unlockedRef.current) {
      playerRef.current?.showIdle()
      setSpeaking(false)
      return
    }
    if (clickPlayRef.current) {
      clickPlayRef.current = false
      return
    }
    void playSection(sectionId, modeRef.current === 'live')
  }, [playSection, playerRef, sectionId])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const link = target.closest('a[href^="#"]')
      if (!link) return
      const id = link.getAttribute('href')?.slice(1) as SectionId | undefined
      if (!id || !sectionIds.includes(id)) return
      unlockedRef.current = true
      clickPlayRef.current = true
      void playSection(id, modeRef.current !== 'muted')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [playSection])

  useEffect(() => {
    const cancelTour = () => {
      if (!tourRef.current) return
      tourRef.current = false
      setTouring(false)
    }
    window.addEventListener('wheel', cancelTour, { passive: true })
    window.addEventListener('touchmove', cancelTour, { passive: true })
    const player = playerRef.current
    return () => {
      window.removeEventListener('wheel', cancelTour)
      window.removeEventListener('touchmove', cancelTour)
      tokenRef.current += 1
      player?.showIdle()
    }
  }, [playerRef])

  const hear = useCallback(async () => {
    unlockedRef.current = true
    document.getElementById('about')?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    await playSection('about', true)
  }, [playSection, reduceMotion])

  const toggleMute = useCallback(async () => {
    if (modeRef.current === 'blocked' || needsUnmute) {
      unlockedRef.current = true
      playerRef.current?.setMuted(false)
      await playSection(sectionRef.current === 'resume' ? 'about' : sectionRef.current, true)
      return
    }
    if (modeRef.current === 'live') {
      playerRef.current?.setMuted(true)
      setVoiceMode('muted')
      setNeedsUnmute(false)
      return
    }
    unlockedRef.current = true
    playerRef.current?.setMuted(false)
    await playSection(sectionRef.current, true)
  }, [needsUnmute, playSection, playerRef, setVoiceMode])

  const replay = useCallback(async () => {
    unlockedRef.current = true
    const sound = modeRef.current !== 'muted'
    await playSection(sectionRef.current, sound)
  }, [playSection])

  const toggleTour = useCallback(async () => {
    if (tourRef.current) {
      tourRef.current = false
      setTouring(false)
      tokenRef.current += 1
      playerRef.current?.showIdle()
      setSpeaking(false)
      return
    }
    tourRef.current = true
    setTouring(true)
    unlockedRef.current = true
    document.getElementById('about')?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    await playSection('about', true)
  }, [playSection, playerRef, reduceMotion])

  return {
    mode,
    touring,
    speaking,
    needsUnmute,
    reduceMotion,
    caption: tracks[captionId].text,
    hear,
    toggleMute,
    replay,
    toggleTour,
    handleEnded,
  }
}
