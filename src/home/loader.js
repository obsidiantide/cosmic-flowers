/* Wax rises in the seal while the page loads, then the seal takes its place in the word. */
import { gsap } from 'gsap'

export function createLoader(veil) {
  const cast = veil.querySelector('.cast'), born = performance.now()
  let top = 0
  const to = (p) => {
    top = Math.max(top, p) // progress never runs backwards
    veil.style.setProperty('--p', top)
    veil.style.setProperty('--n', Math.round(top * 100))
  }
  return {
    to,
    /** resolves once the seal is visibly full, even if everything came from the cache */
    async done() {
      to(1)
      await new Promise((ok) => setTimeout(ok, Math.max(650, 1100 - (performance.now() - born))))
    },
    /** x, y: centre relative to the middle of the screen; unit: px per seal radius */
    fly(tl, { x, y, unit }, at) {
      const scale = unit / (cast.offsetWidth / 2.2)
      tl.to(veil.querySelectorAll('.percent, .moonlet'), { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, at)
      tl.to(cast, { scale: 0.9, duration: 0.28, ease: 'power2.out' }, at)
      tl.to(cast, { x, y, duration: 0.78, ease: 'power3.inOut' }, at + 0.26)
      tl.to(cast, { scale, duration: 0.78, ease: 'back.inOut(1.5)' }, at + 0.26)
      tl.fromTo(cast, { rotation: 0 }, { rotation: 360, duration: 0.78, ease: 'power3.inOut' }, at + 0.26)
      tl.to(veil, { backgroundColor: 'rgb(213 215 219 / 0)', duration: 0.6, ease: 'power1.inOut' }, at + 0.2)
      tl.to(cast, { autoAlpha: 0, duration: 0.16, ease: 'none' }, at + 1.05)
      tl.call(() => veil.remove(), null, at + 1.3)
    },
    fade: () => {
      document.documentElement.classList.remove('loading')
      gsap.to(veil, { autoAlpha: 0, duration: 0.5, onComplete: () => veil.remove() })
    },
  }
}
