export type VisemeId = 'smile' | 'slight' | 'ah' | 'ee' | 'oo' | 'teeth'

export type BandEnergy = {
  low: number
  mid: number
  high: number
  sib: number
}

export type LipSample = {
  viseme: VisemeId
  jaw: number
  energy: number
  emphasis: number
  speaking: boolean
}

export const REST_LIP: LipSample = {
  viseme: 'smile',
  jaw: 0,
  energy: 0,
  emphasis: 0,
  speaking: false,
}

type Token = { viseme: VisemeId; weight: number }

const VOWEL: ReadonlySet<VisemeId> = new Set(['ah', 'ee', 'oo'])

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function pushToken(out: Token[], viseme: VisemeId, weight: number) {
  const last = out[out.length - 1]
  if (last && last.viseme === viseme) last.weight += weight
  else out.push({ viseme, weight })
}

/** Viseme timeline for one word. Vowels hold; consonants sit on the edges. */
export function tokensForWord(raw: string): Token[] {
  const word = raw.toLowerCase().replace(/[^a-z]/g, '')
  if (!word) return [{ viseme: 'slight', weight: 1 }]
  if (word === 'a' || word === 'an' || word === 'the' || word === 'of' || word === 'and') {
    return [{ viseme: 'slight', weight: 1 }]
  }
  if (word === 'to' || word === 'too' || word === 'you') return [{ viseme: 'oo', weight: 1 }]
  if (word === 'i' || word === 'im' || word === 'ill' || word === 'ive') {
    const tokens: Token[] = [
      { viseme: 'ah', weight: 0.55 },
      { viseme: 'ee', weight: 0.45 },
    ]
    if (word === 'im' || word === 'ive') tokens.push({ viseme: 'smile', weight: 0.4 })
    if (word === 'ill') tokens.push({ viseme: 'teeth', weight: 0.35 })
    return tokens
  }

  const out: Token[] = []
  let i = 0
  while (i < word.length) {
    const three = word.slice(i, i + 3)
    const two = word.slice(i, i + 2)
    if (three === 'igh') {
      pushToken(out, 'ee', 1.1)
      i += 3
      continue
    }
    if (two === 'ee' || two === 'ea' || two === 'ie' || two === 'ei' || two === 'ey') {
      pushToken(out, 'ee', 1.05)
      i += 2
      continue
    }
    if (two === 'oo' || two === 'ou' || two === 'ow' || two === 'ue' || two === 'ew') {
      pushToken(out, 'oo', 1.05)
      i += 2
      continue
    }
    if (two === 'ai' || two === 'ay') {
      pushToken(out, 'ee', 1)
      i += 2
      continue
    }
    if (two === 'oa' || two === 'oe') {
      pushToken(out, 'oo', 1)
      i += 2
      continue
    }
    if (two === 'au' || two === 'aw') {
      pushToken(out, 'ah', 1)
      i += 2
      continue
    }
    if (two === 'oi' || two === 'oy') {
      pushToken(out, 'oo', 0.55)
      pushToken(out, 'ee', 0.45)
      i += 2
      continue
    }
    if (two === 'ch' || two === 'sh' || two === 'th' || two === 'ph') {
      pushToken(out, 'teeth', 0.7)
      i += 2
      continue
    }
    if (two === 'wh' || two === 'qu') {
      pushToken(out, 'oo', 0.6)
      i += 2
      continue
    }

    const char = word[i]
    if (char === 'a') pushToken(out, 'ah', 1)
    else if (char === 'e') {
      const silent = word.length > 3 && i === word.length - 1
      pushToken(out, silent ? 'slight' : 'ee', silent ? 0.2 : 0.75)
    }
    else if (char === 'i' || char === 'y') pushToken(out, 'ee', 0.9)
    else if (char === 'o') pushToken(out, 'oo', 1)
    else if (char === 'u') pushToken(out, 'oo', 0.9)
    else if (char === 'm' || char === 'b' || char === 'p') pushToken(out, 'smile', 0.72)
    else if (char === 'f' || char === 'v') pushToken(out, 'teeth', 0.82)
    else if (char === 'w') pushToken(out, 'oo', 0.5)
    else if ('sztdnlckgxjr'.includes(char)) pushToken(out, 'teeth', 0.46)
    else pushToken(out, 'slight', 0.35)
    i += 1
  }

  return out.length > 0 ? out : [{ viseme: 'slight', weight: 1 }]
}

function tokenAt(tokens: Token[], progress: number): VisemeId {
  const total = tokens.reduce((sum, token) => sum + token.weight, 0)
  let cursor = clamp(progress, 0, 0.999) * total
  for (const token of tokens) {
    if (cursor <= token.weight) return token.viseme
    cursor -= token.weight
  }
  return tokens[tokens.length - 1]?.viseme ?? 'slight'
}

function nearestVowel(tokens: Token[], progress: number): VisemeId {
  const total = tokens.reduce((sum, token) => sum + token.weight, 0)
  const pos = clamp(progress, 0, 0.999) * total
  let cursor = 0
  let best: VisemeId = 'slight'
  let bestDist = Number.POSITIVE_INFINITY
  for (const token of tokens) {
    if (VOWEL.has(token.viseme)) {
      const mid = cursor + token.weight / 2
      const dist = Math.abs(mid - pos)
      if (dist < bestDist) {
        bestDist = dist
        best = token.viseme
      }
    }
    cursor += token.weight
  }
  return best
}

export function visemeAtProgress(raw: string, progress: number): VisemeId {
  const tokens = tokensForWord(raw)
  const at = tokenAt(tokens, progress)
  const hasVowel = tokens.some((token) => VOWEL.has(token.viseme))
  if (!hasVowel) return at
  if ((at === 'teeth' || at === 'slight') && progress > 0.22 && progress < 0.76) {
    return nearestVowel(tokens, progress)
  }
  if (at === 'smile' && progress > 0.28 && progress < 0.7) {
    return nearestVowel(tokens, progress)
  }
  return at
}

function spectralViseme(bands: BandEnergy, energy: number): VisemeId | null {
  const body = bands.low + bands.mid + bands.high
  if (body + bands.sib < 0.03) return null
  const sibShare = bands.sib / (body + bands.sib + 0.001)
  const highShare = bands.high / (body + 0.001)
  const lowShare = bands.low / (body + 0.001)
  if (energy < 0.07) return 'smile'
  if (sibShare > 0.27 && energy < 0.75) return 'teeth'
  if (highShare > 0.4 && lowShare < 0.32) return 'ee'
  if (lowShare > 0.5 && highShare < 0.2) return energy > 0.42 ? 'oo' : 'slight'
  if (energy > 0.48 && lowShare > 0.26 && highShare > 0.16) return 'ah'
  if (energy > 0.2) return 'slight'
  return 'smile'
}

export function resolveViseme(input: {
  word: string
  progress: number
  energy: number
  bands?: BandEnergy
  inGap: boolean
}): { viseme: VisemeId; jaw: number } {
  const energy = clamp(input.energy, 0, 1)
  const spectral = input.bands ? spectralViseme(input.bands, energy) : null

  if (input.inGap || !input.word) {
    if (energy < 0.08) return { viseme: 'smile', jaw: energy }
    if (spectral && spectral !== 'smile') return { viseme: spectral, jaw: energy }
    return { viseme: energy > 0.2 ? 'slight' : 'smile', jaw: energy }
  }

  let viseme = visemeAtProgress(input.word, input.progress)
  if (spectral && energy > 0.07) {
    const graphemeVowel = VOWEL.has(viseme)
    const spectralVowel = VOWEL.has(spectral)
    if (spectral === 'teeth' && !graphemeVowel) viseme = 'teeth'
    if (spectral === 'smile' && energy < 0.12) viseme = 'smile'
    if (!graphemeVowel && spectralVowel && energy > 0.38) viseme = spectral
    if (graphemeVowel && spectralVowel && spectral !== viseme && input.bands) {
      const strongEe = spectral === 'ee' && input.bands.high > input.bands.low * 1.35
      const strongOo = spectral === 'oo' && input.bands.low > input.bands.high * 1.55
      const strongAh = spectral === 'ah' && energy > 0.55
      if (strongEe || strongOo || strongAh) viseme = spectral
    }
  }

  if (energy < 0.055) viseme = 'smile'
  return { viseme, jaw: energy }
}

export function energyFromWave(wave: Uint8Array): number {
  let sum = 0
  let count = 0
  for (let i = 0; i < wave.length; i += 4) {
    const sample = (wave[i] - 128) / 128
    sum += sample * sample
    count += 1
  }
  return Math.sqrt(sum / Math.max(1, count))
}

export function bandsFromFrequency(freq: Uint8Array, sampleRate: number, fftSize: number): BandEnergy {
  const hz = sampleRate / fftSize
  const take = (lo: number, hi: number) => {
    const start = Math.max(1, Math.floor(lo / hz))
    const end = Math.min(freq.length - 1, Math.ceil(hi / hz))
    let sum = 0
    let count = 0
    for (let i = start; i <= end; i += 1) {
      sum += freq[i]
      count += 1
    }
    return sum / Math.max(1, count) / 255
  }
  return {
    low: take(80, 450),
    mid: take(450, 1700),
    high: take(1700, 4200),
    sib: take(4200, 8000),
  }
}

export function placementAt(
  words: { text: string; start: number; end: number }[],
  time: number,
): { text: string; progress: number } | null {
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i]
    if (time >= word.start - 0.045 && time <= word.end + 0.02) {
      const span = Math.max(0.07, word.end - word.start)
      return { text: word.text, progress: clamp((time - word.start) / span, 0, 1) }
    }
  }
  return null
}

export function clamp01(value: number) {
  return clamp(value, 0, 1)
}
