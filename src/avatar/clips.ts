import type { SectionId } from '../data/narrative'

export type VideoClipId = 'idle' | 'about' | 'projects' | 'skills' | 'experience' | 'contact'

export const CLIP_SRC: Record<VideoClipId, string> = {
  idle: '/videos/avatar/idle.mp4',
  about: '/videos/avatar/about.mp4',
  projects: '/videos/avatar/projects.mp4',
  skills: '/videos/avatar/skills.mp4',
  experience: '/videos/avatar/experience.mp4',
  contact: '/videos/avatar/contact.mp4',
}

export const SECTION_CLIPS: readonly Exclude<VideoClipId, 'idle'>[] = [
  'about',
  'projects',
  'skills',
  'experience',
  'contact',
]

export function clipForSection(sectionId: SectionId): Exclude<VideoClipId, 'idle'> | null {
  switch (sectionId) {
    case 'about':
    case 'projects':
    case 'skills':
    case 'experience':
    case 'contact':
      return sectionId
    case 'resume':
      return null
    default: {
      const exhaustive: never = sectionId
      return exhaustive
    }
  }
}
