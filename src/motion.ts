/* How much the site moves. The system setting decides at first; the switch in the footer overrides it.
   "calm" keeps fades and colour changes and drops everything that travels, turns or zooms (--move: 0 in motion.css). */
export type Motion = 'full' | 'calm'

const KEY = 'cosmic-motion'
export const systemCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function getMotion(): Motion {
  let own: string | null = null
  try {
    own = localStorage.getItem(KEY)
  } catch {
    /* private mode */
  }
  return own === 'full' || own === 'calm' ? own : systemCalm() ? 'calm' : 'full'
}

export function setMotion(m: Motion) {
  try {
    localStorage.setItem(KEY, m)
  } catch {
    /* works until the page is closed */
  }
  document.documentElement.dataset.motion = m
}

export const isCalm = () => document.documentElement.dataset.motion === 'calm'

document.documentElement.dataset.motion = getMotion()

/** The fill of a button grows from where the pointer comes in and leaves where it goes out. */
for (const type of ['pointerover', 'pointerout'] as const)
  document.addEventListener(type, (e) => {
    const b = (e.target as Element).closest?.<HTMLElement>('.btn')
    if (!b || b.contains(e.relatedTarget as Node | null)) return
    const r = b.getBoundingClientRect()
    b.style.setProperty('--x', `${e.clientX - r.left}px`)
    b.style.setProperty('--y', `${e.clientY - r.top}px`)
  })
