import { useEffect, useState } from 'react'

/** Last section whose top has crossed the reading line under the sticky nav. */
export function useActiveSection(ids: readonly string[], initial: string) {
  const [activeId, setActiveId] = useState(initial)

  useEffect(() => {
    let frame = 0

    const pick = () => {
      frame = 0
      const anchor = Math.max(150, window.innerHeight * 0.3)
      let bestId = ids[0] ?? initial
      let contained = false

      ids.forEach((id) => {
        const node = document.getElementById(id)
        if (!node) return
        const rect = node.getBoundingClientRect()
        if (rect.top <= anchor && rect.bottom > anchor) {
          bestId = id
          contained = true
        } else if (!contained && rect.top <= anchor) {
          bestId = id
        }
      })

      setActiveId((current) => (current === bestId ? current : bestId))
    }

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(pick)
    }

    const scroller = document.querySelector('[data-scroller]')
    pick()
    scroller?.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', schedule)
    return () => {
      scroller?.removeEventListener('scroll', schedule)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', schedule)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [ids, initial])

  return activeId
}
