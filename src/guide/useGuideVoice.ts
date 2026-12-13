import { useCallback, useEffect, useRef, useState } from 'react'
import { sectionIds, type SectionId } from '../data/narrative'
import captions from './captions.json'

export type VoiceMode = 'blocked' | 'muted' | 'live'

type GuideWord = { text: string; start: number; end: number }
type GuideTrack = { text: string; words: GuideWord[] }

const tracks = captions as Record<SectionId, GuideTrack>

export type CaptionWord = { text: string; current: boolean }

function sentenceRanges(track: GuideTrack) {
  const ranges: { start: number; end: number }[] = []
  let sentenceStart = 0
  let searchFrom = 0
  track.words.forEach((word, index) => {
    const at = track.text.indexOf(word.text, searchFrom)
    const from = at >= 0 ? at : searchFrom
    const wordEnd = from + word.text.length
    searchFrom = wordEnd
    if (/[.!?]/.test(track.text.slice(wordEnd, wordEnd + 1))) {
      ranges.push({ start: sentenceStart, end: index })
      sentenceStart = index + 1
    }
  })
  if (sentenceStart < track.words.length) {
    ranges.push({ start: sentenceStart, end: track.words.length - 1 })
  }
  return ranges
}

function phraseBounds(track: GuideTrack, index: number) {
  const ranges = sentenceRanges(track)
  const cursor = index < 0 ? 0 : index
  return ranges.find((range) => cursor >= range.start && cursor <= range.end) ?? ranges[0] ?? { start: 0, end: 0 }
}

function visibleWords(track: GuideTrack, index: number): CaptionWord[] {
  if (track.words.length === 0) {
    return [{ text: track.text, current: false }]
  }
  const { start, end } = phraseBounds(track, index)
  return track.words.slice(start, end + 1).map((word, offset) => ({
    text: word.text,
    current: index >= 0 && start + offset === index,
  }))
}

function wordIndexAt(words: GuideWord[], time: number) {
  let index = 0
  for (let i = 0; i < words.length; i += 1) {
    if (words[i].start <= time) index = i
  }
  return index
}

export function useGuideVoice(sectionId: SectionId) {
  const [mode, setMode] = useState<VoiceMode>('blocked')
  const [touring, setTouring] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [trackId, setTrackId] = useState<SectionId>(sectionId)
  const [wordIndex, setWordIndex] = useState(-1)

  const modeRef = useRef<VoiceMode>('blocked')
  const sectionRef = useRef(sectionId)
  const tourRef = useRef(false)
  const tokenRef = useRef(0)
  const talkRef = useRef(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const contextRef = useRef<AudioContext | null>(null)
  const waveRef = useRef<Uint8Array<ArrayBuffer> | null>(null)
  const booted = useRef(false)

  sectionRef.current = sectionId

  const setVoiceMode = useCallback((next: VoiceMode) => {
    modeRef.current = next
    setMode(next)
  }, [])

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio()
      audio.preload = 'auto'
      audioRef.current = audio
    }
    return audioRef.current
  }, [])

  const attachGraph = useCallback(async (audio: HTMLAudioElement) => {
    if (contextRef.current) {
      await contextRef.current.resume()
      return
    }
    const context = new AudioContext()
    await context.resume()
    const source = context.createMediaElementSource(audio)
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.72
    source.connect(analyser)
    analyser.connect(context.destination)
    contextRef.current = context
    analyserRef.current = analyser
    waveRef.current = new Uint8Array(new ArrayBuffer(analyser.fftSize))
  }, [])

  const sampleTalk = useCallback((audio: HTMLAudioElement) => {
    const analyser = analyserRef.current
    const wave = waveRef.current
    if (analyser && wave && !audio.paused) {
      analyser.getByteTimeDomainData(wave)
      let sum = 0
      const step = 8
      let count = 0
      for (let i = 0; i < wave.length; i += step) {
        const sample = (wave[i] - 128) / 128
        sum += sample * sample
        count += 1
      }
      const rms = Math.sqrt(sum / Math.max(1, count))
      talkRef.current = Math.min(1, rms * 5.5)
      return
    }
    if (!audio.paused) {
      talkRef.current = 0.28 + 0.5 * Math.abs(Math.sin(performance.now() / 85))
      return
    }
    talkRef.current *= 0.82
  }, [])

  const speak = useCallback(
    async (id: SectionId) => {
      const token = ++tokenRef.current
      const audio = ensureAudio()
      audio.pause()
      window.speechSynthesis?.cancel()
      const track = tracks[id]
      setTrackId(id)
      setWordIndex(0)
      setSpeaking(true)

      const alive = () => token === tokenRef.current

      await new Promise<void>((resolve) => {
        let frame = 0
        const stopLoop = () => {
          if (frame) cancelAnimationFrame(frame)
          frame = 0
        }
        const finish = () => {
          if (!alive()) return
          stopLoop()
          talkRef.current = 0
          setSpeaking(false)
          resolve()
        }
        const follow = () => {
          if (!alive()) return
          if (!audio.paused) setWordIndex(wordIndexAt(track.words, audio.currentTime))
          sampleTalk(audio)
          frame = requestAnimationFrame(follow)
        }

        const synth = () => {
          if (!window.speechSynthesis) {
            finish()
            return
          }
          const utterance = new SpeechSynthesisUtterance(track.text)
          utterance.lang = 'en-GB'
          utterance.rate = 1
          const voices = window.speechSynthesis.getVoices()
          const voice =
            voices.find((item) => item.lang === 'en-GB') ??
            voices.find((item) => item.lang.startsWith('en'))
          if (voice) utterance.voice = voice
          utterance.onboundary = (event) => {
            if (!alive() || event.name !== 'word') return
            const spoken = track.text.slice(0, event.charIndex).trim()
            const count = spoken.length === 0 ? 0 : spoken.split(/\s+/).length
            setWordIndex(Math.min(track.words.length - 1, count))
            talkRef.current = 0.75
          }
          utterance.onend = finish
          utterance.onerror = finish
          window.speechSynthesis.speak(utterance)
          frame = requestAnimationFrame(function cadence() {
            if (!alive()) return
            talkRef.current = 0.3 + 0.5 * Math.abs(Math.sin(performance.now() / 80))
            frame = requestAnimationFrame(cadence)
          })
        }

        audio.onended = finish
        audio.onerror = () => {
          if (!alive()) return
          synth()
        }
        audio.src = `/audio/${id}.mp3`
        audio.currentTime = 0
        void audio.play().then(
          () => {
            if (!alive()) {
              audio.pause()
              return
            }
            setVoiceMode('live')
            frame = requestAnimationFrame(follow)
          },
          () => {
            if (!alive()) return
            if (modeRef.current === 'blocked') {
              stopLoop()
              setSpeaking(false)
              setWordIndex(-1)
              resolve()
              return
            }
            synth()
          },
        )
      })
    },
    [ensureAudio, sampleTalk, setVoiceMode],
  )

  const unlock = useCallback(async () => {
    const audio = ensureAudio()
    await attachGraph(audio)
    setVoiceMode('live')
  }, [attachGraph, ensureAudio, setVoiceMode])

  useEffect(() => {
    if (!booted.current) {
      booted.current = true
      const idle = window.requestIdleCallback?.bind(window)
      const prefetch = () => {
        sectionIds.forEach((id) => {
          const clip = new Audio()
          clip.preload = 'auto'
          clip.src = `/audio/${id}.mp3`
        })
      }
      if (idle) idle(prefetch)
      else window.setTimeout(prefetch, 400)
      void speak(sectionRef.current)
      return
    }
    if (tourRef.current) return
    if (modeRef.current === 'live') {
      void speak(sectionId)
      return
    }
    setTrackId(sectionId)
    setWordIndex(-1)
  }, [sectionId, speak])

  useEffect(() => {
    const cancelTour = () => {
      if (!tourRef.current) return
      tourRef.current = false
      setTouring(false)
    }
    window.addEventListener('wheel', cancelTour, { passive: true })
    window.addEventListener('touchmove', cancelTour, { passive: true })
    return () => {
      window.removeEventListener('wheel', cancelTour)
      window.removeEventListener('touchmove', cancelTour)
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()
      tokenRef.current += 1
    }
  }, [])

  const hear = useCallback(async () => {
    await unlock()
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    await speak('about')
  }, [speak, unlock])

  const toggleMute = useCallback(async () => {
    if (modeRef.current === 'blocked') {
      await hear()
      return
    }
    if (modeRef.current === 'live') {
      tourRef.current = false
      setTouring(false)
      tokenRef.current += 1
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()
      talkRef.current = 0
      setSpeaking(false)
      setVoiceMode('muted')
      return
    }
    await unlock()
    await speak(sectionRef.current)
  }, [hear, setVoiceMode, speak, unlock])

  const replay = useCallback(async () => {
    await unlock()
    await speak(sectionRef.current)
  }, [speak, unlock])

  const toggleTour = useCallback(async () => {
    if (tourRef.current) {
      tourRef.current = false
      setTouring(false)
      tokenRef.current += 1
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()
      talkRef.current = 0
      setSpeaking(false)
      return
    }
    tourRef.current = true
    setTouring(true)
    await unlock()
    for (const id of sectionIds) {
      if (!tourRef.current) break
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      await new Promise((resolve) => window.setTimeout(resolve, 420))
      if (!tourRef.current) break
      await speak(id)
    }
    tourRef.current = false
    setTouring(false)
  }, [speak, unlock])

  const track = tracks[trackId]

  return {
    mode,
    touring,
    speaking,
    words: visibleWords(track, wordIndex),
    talkRef,
    hear,
    toggleMute,
    replay,
    toggleTour,
  }
}
