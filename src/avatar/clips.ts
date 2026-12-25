import type { SectionId } from '../data/narrative'

export type VideoClipId = 'idle' | 'about' | 'projects' | 'skills' | 'experience' | 'resume' | 'contact'

export const CLIP_SRC: Record<VideoClipId, string> = {
  idle: '/videos/avatar/idle.mp4',
  about: '/videos/avatar/about.mp4',
  projects: '/videos/avatar/projects.mp4',
  skills: '/videos/avatar/skills.mp4',
  experience: '/videos/avatar/experience.mp4',
  resume: '/videos/avatar/resume.mp4',
  contact: '/videos/avatar/contact.mp4',
}

export const CLIP_DURATION: Record<VideoClipId, number> = {
  idle: 6.042,
  about: 21.13,
  projects: 26.333,
  skills: 20.336,
  experience: 21.332,
  resume: 10.3,
  contact: 12.508,
}

export const SECTION_CLIPS: readonly Exclude<VideoClipId, 'idle'>[] = [
  'about',
  'projects',
  'skills',
  'experience',
  'resume',
  'contact',
]

export function clipForSection(sectionId: SectionId): Exclude<VideoClipId, 'idle'> {
  switch (sectionId) {
    case 'about':
    case 'projects':
    case 'skills':
    case 'experience':
    case 'resume':
    case 'contact':
      return sectionId
    default: {
      const exhaustive: never = sectionId
      return exhaustive
    }
  }
}
