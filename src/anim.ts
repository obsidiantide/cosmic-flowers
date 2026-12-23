import { useLayoutEffect, useRef, type RefObject } from 'react'
import { isCalm, systemCalm } from './motion'

export const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'

/* ------------------------------------------------------------------ entrances */
let skip = false
/** Going back shows the page as it was left, so nothing enters twice. */
export const skipEntrances = (on: boolean) => {
  skip = on
}

const enter = (el: HTMLElement, i: number) => {
  el.style.setProperty('--d', `${Math.min(i, 9) * 50}ms`)
  el.dataset.rv = 'in'
}
const watcher = new IntersectionObserver(
  (entries) => {
    // whatever comes into view together enters one after another
    let i = 0
    for (const e of entries) {
      const el = e.target as HTMLElement
      if (e.isIntersecting) enter(el, i++)
      else if (e.boundingClientRect.bottom < 0) delete el.dataset.rv
      else continue
      watcher.unobserve(el)
    }
  },
  { rootMargin: '0px 0px -7% 0px' },
)

/** Use as a ref: the element enters when it is first seen. */
export const reveal = (el: HTMLElement | null) => {
  if (!el || skip) return
  el.dataset.rv = 'wait'
  watcher.observe(el)
  return () => watcher.unobserve(el)
}

/* ------------------------------------------------------------------ lists that rearrange */
type Box = { x: number; y: number; w: number; h: number }
const measure = (box: HTMLElement) => {
  const all = new Map<HTMLElement, Box>()
  for (const c of box.children)
    if (c instanceof HTMLElement && !c.dataset.ghost) all.set(c, { x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight })
  return all
}

/** When `key` changes, the children of `ref` glide to their new places and the removed ones fade out where they stood. */
export function useRearrange(ref: RefObject<HTMLElement | null>, key: string) {
  const before = useRef(new Map<HTMLElement, Box>())
  const moves = useRef(new Map<HTMLElement, Animation>())
  const height = useRef(0)

  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const now = measure(box), tall = box.offsetHeight, old = before.current
    if (old.size && !isCalm()) {
      for (const [el, b] of now) {
        const a = old.get(el)
        if (!a) continue
        const at = new DOMMatrix(getComputedStyle(el).transform) // it may still be on its way from the last change
        const running = moves.current.get(el)?.playState === 'running'
        const dx = a.x - b.x + (running ? at.e : 0), dy = a.y - b.y + (running ? at.f : 0)
        moves.current.get(el)?.cancel()
        if (Math.abs(dx) + Math.abs(dy) < 1) continue
        // a card from far below would leave a hole while it travels, so it just appears at its place
        const far = Math.hypot(dx, dy) > innerHeight * 0.75
        const from = far ? { opacity: 0, transform: 'translateY(24px)' } : { opacity: 1, transform: `translate(${dx}px, ${dy}px)` }
        moves.current.set(el, el.animate([from, { opacity: 1, transform: 'none' }], { duration: far ? 500 : 650, easing: OUT }))
      }
      for (const [el, a] of old) {
        if (now.has(el)) continue
        const ghost = el.cloneNode(true) as HTMLElement
        ghost.dataset.ghost = '1'
        delete ghost.dataset.rv
        ghost.inert = true
        Object.assign(ghost.style, { position: 'absolute', left: `${a.x}px`, top: `${a.y}px`, width: `${a.w}px`, height: `${a.h}px`, margin: 0, viewTransitionName: 'none' })
        box.append(ghost)
        ghost.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.94)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => ghost.remove()
      }
      if (Math.abs(tall - height.current) > 1) box.animate([{ height: `${height.current}px` }, { height: `${tall}px` }], { duration: 650, easing: OUT })
    }
    before.current = now
    height.current = tall
  }, [ref, key])

  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const seen = new ResizeObserver(() => {
      if (box.getAnimations().length) return
      before.current = measure(box)
      height.current = box.offsetHeight
    })
    seen.observe(box)
    return () => seen.disconnect()
  }, [ref])
}

/** Tells CSS where the active child of `ref` is (--mx --my --mw --mh), so one marker can slide between the options. */
export function useMarker(ref: RefObject<HTMLElement | null>, active: string, key: string) {
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const place = () => {
      const el = box.querySelector<HTMLElement>(active)
      box.toggleAttribute('data-marked', !!el)
      if (!el) return
      for (const [k, v] of [['--mx', el.offsetLeft], ['--my', el.offsetTop], ['--mw', el.offsetWidth], ['--mh', el.offsetHeight]] as const) box.style.setProperty(k, `${v}px`)
    }
    if (!box.hasAttribute('data-marked')) box.removeAttribute('data-slides') // nothing to slide from
    place()
    const seen = new ResizeObserver(place)
    seen.observe(box)
    // the first placement is not a movement
    const f = requestAnimationFrame(() => requestAnimationFrame(() => box.setAttribute('data-slides', '')))
    return () => {
      seen.disconnect()
      cancelAnimationFrame(f)
    }
  }, [ref, active, key])
}

/* ------------------------------------------------------------------ small gestures */
/** A copy of the picture flies in an arc into the bag in the header. */
export function flyToCart(from: Element | null | undefined) {
  const bag = document.querySelector('[data-bag]'), art = from?.querySelector('svg, img')
  if (!bag || !from || !art) return
  const land = () => bag.animate([{ scale: 1 }, { scale: 1.28 }, { scale: 0.92 }, { scale: 1 }], { duration: 480, easing: 'ease-out' })
  if (isCalm()) return
  const a = from.getBoundingClientRect(), b = bag.getBoundingClientRect(), size = Math.min(a.width, 150)
  const lift = document.createElement('div'), disc = lift.appendChild(document.createElement('div'))
  lift.className = 'flight'
  disc.append(art.cloneNode(true))
  Object.assign(lift.style, { left: `${a.left + a.width / 2 - size / 2}px`, top: `${a.top + a.height / 2 - size / 2}px`, width: `${size}px`, height: `${size}px` })
  document.body.append(lift)
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2
  const time = { duration: 850, fill: 'forwards' as const }
  lift.animate([{ transform: 'none' }, { transform: `translateX(${dx}px)` }], { ...time, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' })
  disc.animate(
    [
      { transform: 'scale(0.7)', opacity: 0 },
      { transform: 'translateY(-26px) scale(1)', opacity: 1, offset: 0.22, easing: 'cubic-bezier(0.6, 0, 0.7, 0.6)' },
      { opacity: 1, offset: 0.9 },
      { transform: `translateY(${dy}px) scale(0.12)`, opacity: 0.4 },
    ],
    time,
  ).onfinish = () => {
    lift.remove()
    land()
  }
}

/** Cards lean a little towards the pointer. */
export function followPointer() {
  let card: HTMLElement | null = null
  const rest = () => {
    card?.style.setProperty('--rx', '0')
    card?.style.setProperty('--ry', '0')
    card = null
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      const over = e.pointerType === 'mouse' && !isCalm() ? (e.target as Element).closest<HTMLElement>('[data-tilt]') : null
      if (over !== card) rest()
      if (!over) return
      card = over
      const r = over.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
      over.style.setProperty('--rx', (-y * 5).toFixed(2))
      over.style.setProperty('--ry', (x * 6).toFixed(2))
    },
    { passive: true },
  )
}

/** Windows with animation effects off makes the browser jump a whole step per wheel click.
    Someone who turned motion on for this site gets a smooth glide instead; everyone else keeps native scrolling. */
export function glideWheel() {
  let to = 0, at = 0, speed = 0, last = 0, running = false
  const step = (now: number) => {
    if (Math.abs(scrollY - at) > 3) return void (running = false) // scrollbar, keyboard or a new page took over
    const dt = Math.min((now - last) / 1000, 0.05), d = at - to, c = speed + 11 * d, e = Math.exp(-11 * dt)
    last = now
    at = to + (d + c * dt) * e
    speed = (speed - 11 * c * dt) * e
    running = Math.abs(at - to) > 0.4
    if (!running) at = to
    scrollTo(0, at)
    if (running) requestAnimationFrame(step)
  }
  addEventListener(
    'wheel',
    (e) => {
      if (isCalm() || !systemCalm() || e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) < 40 || (e.target as Element).closest('[data-scrolls], textarea')) return
      e.preventDefault()
      if (!running) {
        to = at = scrollY
        speed = 0
      }
      to = Math.min(Math.max(to + e.deltaY * (e.deltaMode ? 33 : 1), 0), document.documentElement.scrollHeight - innerHeight)
      if (running) return
      running = true
      last = performance.now()
      requestAnimationFrame(step)
    },
    { passive: false },
  )
}
