import { getMotion, setMotion, systemCalm } from '../motion.ts'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { CustomEase } from 'gsap/CustomEase'
import { Color } from 'three'
import { createLoader } from './loader.js'
import { createGround } from './ground.js'
import { createWorld } from './world.js'
import { OUTLINE, STROKES } from './logo.js'

gsap.registerPlugin(SplitText, CustomEase)
CustomEase.create('press', 'M0,0 C0.5,0 0.72,0.2 0.8,0.55 0.88,0.9 0.95,1 1,1')

const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const query = new URLSearchParams(location.search)
const still = query.has('still') // used by the frame-by-frame check
const calm = getMotion() === 'calm' // no idle floating; scrolling stays smooth either way
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`
history.scrollRestoration = 'manual'
if (systemCalm() && calm) { // the system asked for less motion: offer the full version instead of deciding for the visitor
  const b = $('.wake')
  b.hidden = false
  b.onclick = () => { setMotion('full'); location.reload() }
}

/* ------------------------------------------------------------------ data */
const END = 97
const tall = innerWidth < innerHeight // phones get their own composition
const STOPS = [0, 22, 40, 56, 73.5, END] // a resting point inside each of the six sections
const COBALT = '#1c0fa6', STEEL = '#d5d7db', PEARL = '#cfcbd8'
const SHADES = [
  { name: 'Qırmızı', rose: '#cf0626', bg: '#f4b9c4', ink: '#8c0019' },
  { name: 'Pudra', rose: '#f2a7b6', bg: '#a80322', ink: '#ffd9df' },
  { name: 'Kobalt', rose: '#1a0db4', bg: '#dfe2ee', ink: '#1c0fa6' },
  { name: 'Krem', rose: '#f6eedd', bg: '#1c0fa6', ink: '#f6eedd' },
]
const wa = (text) => `https://wa.me/994702220709?text=${encodeURIComponent(text)}`
$$('.order').forEach((a) => (a.href = wa('Salam! Buket sifariş etmək istəyirəm.')))

/* everything the scroll timeline animates */
const S = {
  x: 0, y: 0, sc: 1, tilt: 0, turn: 0.5, blob: 0, inlay: 1, wax: 1, // seal
  stamp: 7, shake: 0,
  px: 0, py: 0, ps: 0, bloom: 0, pitch: -1.15, hp: -1.22, roll: 0.24, ring: 0, tone: 0, spin: 0, // planet
  time: 600,
  by: -5, bs: 1, asm: 0, brot: -1.1, // bouquet
}
let shade = 0, bunchScale = 1.26
const live = { bg: rgb(SHADES[0].bg), from: rgb(SHADES[0].bg), wipe: 9, rose: new Color(SHADES[0].rose), prev: new Color(PEARL), wave: 1, x: 0, y: 0 }

try {
  const n = JSON.parse(localStorage.getItem('cosmic-flowers')).state.cart.reduce((sum, l) => sum + l.qty, 0)
  if (n) $('.cart-n').textContent = n
} catch { /* nothing in the cart yet */ }

/* ------------------------------------------------------------------ boot */
const stage = $('.stage'), loader = createLoader($('.veil'))
loader.to(0.25)
/** Without a graphics card the browser draws 3D on the processor: far too slow, so do not even download the models. */
function checkCard() {
  const gl = document.createElement('canvas').getContext('webgl'), info = gl?.getExtension('WEBGL_debug_renderer_info')
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  if (/swiftshader|llvmpipe|basic render/i.test(name) && !still && !query.has('force')) throw new Error('No graphics card, showing the still page')
}
const [ground, W] = await (async () => {
  checkCard()
  return Promise.all([
    createGround($('#ground')),
    createWorld($('#scene'), (k) => loader.to(0.25 + k * 0.4)),
    document.fonts.load('700 40px "Unbounded Variable"', 'CosmicMöhürı'),
    document.fonts.load('500 20px "Onest Variable"', 'Bakıə'),
  ])
})().catch((e) => {
  goStill() // no WebGL: a still page with every link in place
  throw e
})
const flow = { t: 0, v: 0, max: 1, glide: null } // where the animation is, as opposed to where the scrollbar is
let vw = 1, vh = 1, rem = 10, view = 5, ax = 1, hero = { x: 0, y: 0, s: 1 }

function goStill() {
  document.documentElement.classList.add('flat')
  loader.fade()
}

/* The canvas has more pixels than the screen shows, so edges and highlights are finer than one pixel. A card that cannot
   keep up drops that surplus, and while things move a little more: a smaller part of the same canvas is drawn and
   stretched. Nothing is reallocated, so switching costs nothing. The models themselves never change. */
const native = Math.min(devicePixelRatio || 1, 2), RATIO = Math.max(native, 1.5)
const detail = { now: 1, moving: 1, still: 1, screen: native / RATIO, least: (0.6 * native) / RATIO, rest: 0 }
function setDetail(k) {
  if (k === detail.now) return
  detail.now = k
  W.setDetail(k)
  ground.setDetail(k)
}

function resize() {
  vw = stage.clientWidth
  vh = stage.clientHeight
  rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const aspect = vw / vh
  view = tall ? Math.max(5, 3.9 / aspect) : 5 // world units across the height
  ax = tall ? 1 : aspect / 1.6
  W.frameView(aspect, view)
  ground.resize(vw, vh, native)
  W.resize(vw, vh, RATIO)
  ground.setDetail(detail.now)
  W.setDetail(detail.now)
  flow.max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
  const o = $('.hero-word .o').getBoundingClientRect(), cy = $('.hero-word span:nth-child(3)').getBoundingClientRect()
  hero = { x: ((o.left + o.width / 2 - vw / 2) / vh) * view, y: ((vh / 2 - (cy.top + cy.height * 0.535)) / vh) * view, s: ((o.width * 0.535) / vh) * view }
}

/** words fill their line whatever the letters are */
function fit(el, width) {
  el.style.fontSize = '100px'
  el.style.fontSize = (width * rem * 100) / el.offsetWidth / rem + 'rem'
}
function fitShade() {
  const el = $('#s4 .giant')
  fit(el, tall ? 34.2 : 74)
  el.style.fontSize = Math.min(parseFloat(el.style.fontSize), tall ? 8.6 : 19) + 'rem'
}
rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
fit($('#s2 .giant'), tall ? 34.2 : 137)
fit($('#s3 .b'), tall ? 34.2 : 124)
$('#s3 .a').style.fontSize = $('#s3 .b').style.fontSize
fit($('#s6 .giant'), tall ? 34.2 : 47)

/* ------------------------------------------------------------------ backdrop per scene */
const flat = (hex) => ({ c: rgb(hex), m: 0 })
const steel = { c: rgb(STEEL), m: 1 }
const DAY = rgb('#dfe5f2'), DUSK = rgb('#f0b9b4'), NIGHT = rgb('#0b0546')
const sky = () => {
  const t = (S.time - 600) / 840
  return { c: t < 0.62 ? mix3(DAY, DUSK, clamp((t - 0.35) / 0.27) * 0.9) : mix3(mix3(DAY, DUSK, 0.9), NIGHT, gsap.parseEase('power1.inOut')(clamp((t - 0.62) / 0.24))), m: 0 }
}
const BACK = [
  { at: 0, bg: () => steel, ink: () => rgb(COBALT), on: '#fff' },
  { at: 28.4, len: 4.4, bg: () => flat(COBALT), ink: () => rgb('#e9eaf0'), on: COBALT, from: () => [S.x, S.y] },
  { at: 46.2, len: 4.6, bg: () => ({ c: live.bg, m: 0 }), ink: () => rgb(SHADES[shade].ink), on: '', from: () => [S.px * ax, S.py] },
  { at: 61.5, len: 4.6, bg: sky, ink: () => { const t = clamp((S.time - 1165) / 30); return mix3(rgb(COBALT), rgb('#dfe2f4'), t) }, on: '#fff', from: () => [S.px * ax, S.py] },
  { at: 82.6, len: 4.8, bg: () => steel, ink: () => rgb(COBALT), on: '#fff', from: () => [S.px * ax, S.py] },
]

/* ------------------------------------------------------------------ type */
const split = (q) => new SplitText(q, { type: 'chars', charsClass: 'char' }).chars
const word2 = split('#s2 .giant'), roza = split('#s3 .a'), plan = split('#s3 .b'), word6 = split('#s6 .giant')
fitShade()
let shadeSplit = new SplitText('#s4 .giant', { type: 'chars', charsClass: 'char' }), word4 = shadeSplit.chars
const heroL = $$('.hero-word span')

/* ------------------------------------------------------------------ the one timeline */
const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut', duration: 4 } })
const show = (q, t, d = 1.6) => tl.set(q, { visibility: 'visible' }, t).fromTo(q, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: d, ease: 'power2.out', immediateRender: false }, t)
const hide = (q, t, d = 1.2) => tl.to(q, { autoAlpha: 0, y: -26, duration: d, ease: 'power2.in' }, t)
const vis = (q, a, b) => { tl.set(q, { visibility: 'visible' }, a); if (b) tl.set(q, { visibility: 'hidden' }, b) }

/** The free space between a word and the copy below it, in world units: phones differ a lot in height. */
function gap(word, copy) {
  const top = $(word).getBoundingClientRect().bottom, bottom = $(copy).getBoundingClientRect().top, k = view / vh
  return { h: (bottom - top) * k, y: (vh / 2 - (top + bottom) / 2) * k }
}

function build() {
  const flower = { ps: 1.98, px: -1.86, py: -0.42 }, bunch = { y: -0.52 }
  if (tall) {
    const a = gap('#s4 .giant', '.c4'), b = gap('#s6 .giant', '.c6')
    Object.assign(flower, { ps: Math.min(1.7, a.h / 2.6), px: 0, py: a.y + 0.05 })
    bunchScale = Math.min(1.3, b.h / 3.3)
    bunch.y = b.y - 0.26 * bunchScale
  }
  // 1 → 2: the word flies apart, the seal melts back into hot wax
  tl.set('#s1, .c1', { visibility: 'visible' }, 0)
  tl.to(S, { turn: 0.95, duration: 9, ease: 'power1.in' }, 3)
  hide('.c1', 5)
  heroL.forEach((l, i) => tl.to(l, { x: [-900, 260, 520, 800, 1100][i] * (vw / 1512), y: [-160, 420, -380, 300, -220][i] * (vw / 1512), rotation: [-50, 38, -44, 60, -70][i], duration: 6, ease: 'power2.in' }, 5 + i * 0.18))
  tl.set('#s1', { visibility: 'hidden' }, 12)
  tl.to(S, { x: 0, y: tall ? -0.5 : -0.95, sc: tall ? 1.5 : 1.42, tilt: -1.02, duration: 6.5 }, 6)
  tl.to(S, { inlay: 0, duration: 2.6, ease: 'power1.in' }, 7).to(S, { blob: 1, duration: 4.6 }, 8.2)
  // 2: the press
  vis('#s2', 9, 31)
  tl.fromTo(word2, { yPercent: -190, rotation: (i) => (i % 2 ? 24 : -18) }, { yPercent: 0, rotation: 0, duration: 4, stagger: 0.25, ease: 'power3.out' }, 9.4)
  show('.c2', 13)
  tl.to(S, { stamp: 1.15, duration: 3, ease: 'power2.out' }, 13.4)
  tl.to(S, { stamp: 0.115, duration: 1.5, ease: 'press' }, 16.6)
  tl.to(S, { blob: 0, duration: 0.8, ease: 'power2.out' }, 17.35).set(S, { inlay: 1 }, 17.9)
  tl.to(S, { shake: 1, duration: 0.25, ease: 'none' }, 17.6).to(S, { shake: 0, duration: 1.4, ease: 'power2.out' }, 17.85)
  tl.to(word2, { keyframes: [{ y: (i) => -[70, 46, 88, 40, 76, 58][i], rotation: (i) => [-5, 4, -3, 6, -4, 5][i], duration: 0.5, ease: 'power2.out' }, { y: 0, rotation: 0, duration: 1.1, ease: 'bounce.out' }], stagger: 0.03 }, 17.6)
  tl.to(S, { stamp: 7, duration: 3.6, ease: 'power2.in' }, 19.2)
  tl.to(S, { turn: 0.72, duration: 6, ease: 'none' }, 19)
  // 2 → 3: the seal turns to face us and floods the screen
  hide('.c2', 25.2)
  tl.to(S, { tilt: 0, x: 0, y: 0, sc: tall ? 1.5 : 1.55, turn: 0.5, duration: 4 }, 25)
  tl.to(word2, { scale: 0.4, autoAlpha: 0, duration: 2, stagger: { each: 0.08, from: 'center' }, ease: 'power2.in' }, 28)
  tl.to(S, { sc: tall ? 3.6 : 2.9, inlay: 0, duration: 3, ease: 'power2.in' }, 28.4).to(S, { wax: 0, duration: 1.8, ease: 'none' }, 29.6)
  // 3: rose becomes planet
  vis('#s3', 30.8, 51)
  tl.fromTo(roza, { xPercent: -320 }, { xPercent: 0, duration: 4.4, stagger: { each: 0.22, from: 'end' }, ease: 'power3.out' }, 30.8)
  tl.fromTo(plan, { xPercent: 420 }, { xPercent: 0, duration: 4.4, stagger: 0.14, ease: 'power3.out' }, 31)
  tl.to(S, { ps: tall ? 1.02 : 1.12, duration: 4.4, ease: 'back.out(1.25)' }, 30.4)
  tl.to(S, { ring: 1, duration: 3.6, ease: 'power3.out' }, 32.2)
  tl.to(S, { spin: 1.6, duration: 16, ease: 'none' }, 30.4)
  tl.to(S, { bloom: 0.5, duration: 8.5, ease: 'power1.inOut' }, 36.5)
  tl.to(S, { hp: -1.0, roll: 0.36, duration: 9, ease: 'sine.inOut' }, 36)
  show('.c3', 33.6)
  hide('.c3', 44.6)
  // 3 → 4: dive into the flower
  tl.to(roza, { yPercent: -230, duration: 3, stagger: 0.12, ease: 'power2.in' }, 45)
  tl.to(plan, { yPercent: 230, duration: 3, stagger: 0.08, ease: 'power2.in' }, 45)
  tl.to(S, { ring: 3.4, duration: 5, ease: 'power2.in' }, 45)
  tl.to(S, { ...flower, pitch: -0.42, roll: 0.05, bloom: 1, duration: 6.5 }, 45)
  tl.to(S, { tone: 1, duration: 3 }, 46)
  // 4: pick a shade
  vis('#s4', 48, 66)
  tl.fromTo('#s4 .giant', { xPercent: 130 }, { xPercent: 0, duration: 3.6, ease: 'power3.out' }, 48.4)
  show('.c4', 50.6)
  tl.to(S, { spin: 2.5, duration: 14, ease: 'none' }, 47)
  hide('.c4', 60.2)
  tl.to('#s4 .giant', { yPercent: -260, duration: 3.4, ease: 'power2.in' }, 61)
  // 4 → 5: petals close, the ring comes back
  tl.set(S, { hp: -1.24 }, 58)
  tl.to(S, { ps: 0.98, px: 0, py: -0.02, pitch: -1.12, roll: 0.24, bloom: 0, duration: 6 }, 61)
  tl.to(S, { ring: 1.12, duration: 5, ease: 'power3.out' }, 62.4)
  tl.to(S, { tone: 2, duration: 3 }, 62.4)
  // 5: fourteen hours in one scroll
  vis('#s5', 63, 87)
  tl.fromTo('#s5 b:first-child', { x: '-90vw' }, { x: 0, duration: 4, ease: 'power3.out' }, 63.4)
  tl.fromTo('#s5 b:last-child', { x: '90vw' }, { x: 0, duration: 4, ease: 'power3.out' }, 63.4)
  tl.fromTo('#s5 em', { scale: 0 }, { scale: 1, duration: 1.5, ease: 'back.out(2)' }, 66)
  show('.c5', 66)
  tl.to(S, { time: 1440, duration: 13, ease: 'none' }, 67)
  tl.to(S, { spin: 6, duration: 16, ease: 'none' }, 66)
  hide('.c5', 81)
  // 5 → 6: the planet scatters into a bouquet
  tl.to(S, { ring: 4, duration: 4, ease: 'power2.in' }, 81.6)
  tl.to(S, { ps: 0, duration: 3.4, ease: 'back.in(1.6)' }, 82)
  tl.to('#s5 b:first-child', { y: '-110vh', duration: 3.6, ease: 'power2.in' }, 82)
  tl.to('#s5 b:last-child', { y: '110vh', duration: 3.6, ease: 'power2.in' }, 82)
  tl.to('#s5 em', { scale: 0, duration: 1.4 }, 82)
  tl.to(S, { by: bunch.y, duration: 5.4, ease: 'power3.out' }, 83.4)
  tl.to(S, { asm: 1, duration: 9.5, ease: 'none' }, 84)
  tl.to(S, { brot: 0.12, duration: 12, ease: 'power2.out' }, 84.6)
  vis('#s6', 84.9)
  tl.fromTo(word6, { yPercent: 210, rotation: (i) => [14, -10, 12, -16, 10][i], autoAlpha: 0 }, { yPercent: 0, rotation: 0, autoAlpha: 1, duration: 4.4, stagger: 0.3, ease: 'power3.out' }, 85)
  show('.c6', 91.4)
  show('.c6b', 92)
  tl.fromTo('.home', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.5, ease: 'none' }, 9)
  tl.set({}, {}, END)
}

/* ------------------------------------------------------------------ frame */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
const drag = { on: false, v: 0, a: 0, x: 0 }
const intro = { k: 0, pop: 0 } // the seal arrives from the loader flat, then tips to show it is solid
const pearl = new Color(PEARL), blue = new Color(SHADES[2].rose)
const reel = $('.reel')
reel.innerHTML = Array.from({ length: 15 }, (_, i) => `<span>${String((10 + i) % 24).padStart(2, '0')}</span>`).join('')
let inkKey = ''

function frame(t, dt = 1 / 60) {
  const T = tl.time()
  const idle = calm || still ? 0 : t
  const ease = 1 - Math.exp(-4.4 * dt)
  mouse.x += (mouse.tx - mouse.x) * ease
  mouse.y += (mouse.ty - mouse.y) * ease
  if (!drag.on) { drag.a += drag.v * dt * 60; drag.v *= Math.exp(-3.1 * dt) }

  if ((T < 9 || T > 28) && marks.firstChild) marks.replaceChildren()

  /* seal */
  const h = clamp(1 - (T - 6) / 6.5) // 1 while the seal is the "o" of Cosmic
  const hk = gsap.parseEase('power2.inOut')(h)
  const pop = intro.pop
  const x = S.x + hero.x * hk, y = S.y + hero.y * hk, sc = lerp(S.sc, hero.s, hk)
  const shown = S.wax > 0.002 && T < 33 && intro.k > 0
  W.table.visible = shown
  W.table.position.set(x, y, pop * 0.5)
  W.table.rotation.set(S.tilt - mouse.y * 0.28 * (0.4 + 0.6 * hk) - pop * 0.42, mouse.x * 0.34 * (0.3 + 0.7 * hk) + pop * 0.55, 0)
  W.seal.rotation.z = S.turn - 0.5 + (T < 6 ? Math.sin(idle * 0.5) * 0.05 * h : 0)
  W.seal.scale.setScalar(sc)
  W.sealWax.morphTargetInfluences[0] = S.blob
  W.sealInlay.visible = S.inlay > 0.01
  W.sealInlay.position.z = (S.inlay - 1) * 0.08
  W.silver.opacity = S.inlay
  W.wax.opacity = S.wax
  W.wax.roughness = lerp(0.36, 0.16, S.blob)
  W.wax.normalScale.setScalar(0.5 * (1 - S.blob)) // hot wax is smooth, dents come with the press
  W.wax.clearcoatNormalScale.setScalar(0.35 * (1 - S.blob))
  W.stamp.visible = S.stamp < 6.9
  W.stamp.position.z = S.stamp * sc
  W.stamp.scale.setScalar(sc)
  W.stamp.rotation.z = S.stamp * 0.35

  /* planet */
  W.planet.visible = S.ps > 0.003
  W.planet.position.set(S.px * ax, S.py + Math.sin(idle * 0.9) * 0.03, 0)
  W.planet.scale.setScalar(Math.max(S.ps, 0.001))
  W.planet.rotation.set(0, 0, S.roll - mouse.x * 0.06)
  W.spin.rotation.set(S.pitch - mouse.y * 0.14, mouse.x * 0.16, 0)
  W.rose.rotation.z = S.spin + drag.a + idle * 0.06
  W.rose.morphTargetInfluences[0] = S.bloom
  W.halo.rotation.set(S.hp - mouse.y * 0.2, mouse.x * 0.2, 0)
  W.halo.scale.setScalar(Math.max(S.ring, 0.001))
  W.halo.visible = S.ring > 0.01 && S.ring < 3.35
  const day = (S.time - 600) / 840
  const orb = S.tone > 1.5 ? Math.PI * (1.12 - 1.98 * day) - Math.PI * 0.04 : idle * 0.5 + S.spin * 2
  W.moon.position.set(Math.cos(orb) * 1.55, Math.sin(orb) * 1.55, 0)
  const second = S.tone > 1, petals = W.rose.material.userData.next
  const picking = S.tone === 1 && live.wave < 1
  W.rose.material.color.copy(second ? live.rose : picking ? live.prev : pearl)
  petals.uNext.value.copy(second ? blue : live.rose)
  petals.uWave.value = second ? S.tone - 1 : picking ? live.wave : S.tone

  /* bouquet */
  W.bouquet.visible = T > 83.3
  if (W.bouquet.visible) {
    W.assemble(S.asm)
    W.bouquet.position.set(tall ? 0 : 2.1 * ax, S.by + Math.sin(idle * 0.8) * 0.02, 0)
    W.bouquet.scale.setScalar(bunchScale)
    W.bouquet.rotation.set(-1.18 - mouse.y * 0.12, 0, 0)
    W.wrap.parent.rotation.y = 0
    W.wrap.rotation.z = 0
    W.bouquet.rotateZ(S.brot + mouse.x * 0.35)
  }
  const sx = S.shake ? Math.sin(T * 11) * S.shake * 0.05 : 0
  W.camera.position.x = sx
  W.camera.position.y = S.shake ? Math.cos(T * 14) * S.shake * 0.07 : 0
  W.key.position.set(-3 + mouse.x * 2.5, 5 - mouse.y * 1.5, 7)
  W.renderer.toneMappingExposure = lerp(1.05, 0.9, clamp((S.time - 1080) / 200) * (T < 84 ? 1 : 0))

  /* backdrop */
  let i = 0
  BACK.forEach((b, k) => { if (T >= b.at) i = k })
  const cur = BACK[i], prev = BACK[Math.max(0, i - 1)]
  let a = i ? prev.bg() : cur.bg(), b = cur.bg(), wipe = { s: 0, x: 0, y: 0, rot: 0 }
  let k = i ? clamp((T - cur.at) / cur.len) : 1
  if (i && k < 1) {
    const [fx, fy] = cur.from()
    const e = Math.pow(k, 1.9)
    wipe = { s: i === 1 ? Math.max(S.sc / view * 0.97, e * 3) : e * 3, x: fx / view, y: fy / view, rot: i === 1 ? S.turn - 0.5 : k * 1.2 }
  } else {
    a = b
    if (i === 2 && live.wipe < 1) { a = { c: live.from, m: 0 }; wipe = { s: Math.pow(live.wipe, 1.7) * 3, x: live.x, y: live.y, rot: live.wipe } }
  }
  const wrapSh = clamp((T - 88) / 5)
  const ct = Math.cos(S.tilt)
  const shadow = shown
    ? { x: x / view + 0.012 + pop * 0.01, y: y / view - lerp(0.03, 0.045, 1 - hk) - pop * 0.02, s: (sc / view) * lerp(1.0, 0.72, S.blob) * 1.02, sy: Math.max(ct, 0.2) * 1.05, k: 0.42 * S.wax * intro.k * (T > 28.4 ? clamp(1 - (T - 28.4) / 0.8) : 1), blur: lerp(0.16, 0.3, hk), rot: S.turn - 0.5 }
    : { x: tall ? 0 : (2.1 * ax + 0.1) / view, y: (S.by - 1.47 * bunchScale) / view, s: (1.19 * bunchScale) / view, sy: 0.16, k: wrapSh * 0.26, blur: 0.75, rot: 0 }
  ground.draw({ a, b, wipe, shadow, mouse })

  const ink = k > 0.42 || !i ? cur : prev
  const inkC = css(ink.ink()), on = ink.on || css(live.bg)
  if (inkKey !== inkC + on) {
    inkKey = inkC + on
    stage.style.setProperty('--ink', inkC)
    stage.style.setProperty('--on', on)
  }
  if (T > 62 && T < 87) {
    const h = (S.time - 600) / 60, i = Math.floor(h), f = clamp((h - i - 0.34) / 0.32) // hours roll like an odometer
    reel.style.transform = `translate3d(0, ${(-(i + f * f * (3 - 2 * f)) / 15) * 100}%, 0)`
  }

  /* orbit nav */
  let q = 0
  while (q < 4 && T >= STOPS[q + 1]) q++
  const g = q + clamp((T - STOPS[q]) / (STOPS[q + 1] - STOPS[q]))
  const an = Math.PI + (g / 6) * Math.PI * 2
  moonEl.setAttribute('cx', 110 + Math.cos(an) * 106)
  moonEl.setAttribute('cy', 22 - Math.sin(an) * 17)

  W.renderer.render(W.scene, W.camera)
}
const moonEl = $('.moon'), marks = $('.marks')

/* ------------------------------------------------------------------ interactions */
const goTo = (i) => {
  const glide = { t: flow.t }
  if (flow.glide) gsap.killTweensOf(flow.glide)
  flow.glide = glide
  scrollTo({ top: (STOPS[i] / END) * flow.max, behavior: 'instant' })
  gsap.to(glide, { t: STOPS[i], duration: 1.4 + Math.abs(STOPS[i] - flow.t) * 0.03, ease: 'sine.inOut', onComplete: () => { if (flow.glide === glide) flow.glide = null } })
}
for (const k of ['wheel', 'touchstart', 'keydown']) addEventListener(k, () => {
  if (!flow.glide) return
  gsap.killTweensOf(flow.glide) // the visitor takes over mid-flight
  flow.glide = null
  scrollTo({ top: (flow.t / END) * flow.max, behavior: 'instant' })
}, { passive: true })
STOPS.forEach((_, i) => {
  const b = document.createElement('button'), an = Math.PI + (i / 6) * Math.PI * 2
  b.type = 'button'
  b.ariaLabel = ['Cosmic', 'Möhür', 'Gül planeti', 'Rəng', 'Çatdırılma', 'Buket'][i]
  b.style.left = ((110 + Math.cos(an) * 106) / 220) * 100 + '%'
  b.style.top = ((22 - Math.sin(an) * 17) / 44) * 100 + '%'
  b.onclick = () => goTo(i)
  $('.orbit').append(b)
})
$('.home').onclick = (e) => { e.preventDefault(); goTo(0) }

addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    mouse.tx = (e.clientX / vw) * 2 - 1
    mouse.ty = 1 - (e.clientY / vh) * 2
  }
  if (drag.on) { drag.v = (e.clientX - drag.x) * 0.007; drag.a += drag.v; drag.x = e.clientX }
})
const inShade = () => tl.time() > 49 && tl.time() < 61
addEventListener('pointerdown', (e) => {
  if (e.target.closest('a, button')) return
  const T = tl.time()
  if (inShade() || (T > 33 && T < 45)) { drag.on = true; drag.x = e.clientX; drag.v = 0; document.body.classList.add('dragging') }
  })
addEventListener('click', (e) => {
  const T = tl.time()
  if (T > 12 && T < 26 && !e.target.closest('a, button')) stampMark(e.clientX, e.clientY)
})
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { drag.on = false; document.body.classList.remove('dragging') })

const markSvg = `<svg viewBox="-1.1 -1.1 2.2 2.2"><path d="${OUTLINE}" fill="${COBALT}"/><g fill="none" stroke="#e9eaf0" stroke-linecap="round" stroke-linejoin="round">${STROKES.map(([d, w]) => `<path d="${d}" stroke-width="${w}"/>`).join('')}</g></svg>`
function stampMark(x, y) {
  const box = marks
  box.insertAdjacentHTML('beforeend', markSvg)
  const el = box.lastElementChild
  el.style.left = (x / vw) * 100 + '%'
  el.style.top = (y / vh) * 100 + '%'
  gsap.fromTo(el, { scale: 2.1, autoAlpha: 0, rotation: gsap.utils.random(-60, 60) }, { scale: gsap.utils.random(0.85, 1.25), autoAlpha: 1, rotation: '+=14', duration: 0.38, ease: 'press' })
  if (box.children.length > 24) box.firstElementChild.remove()
}

const sw = $('.swatches')
SHADES.forEach((s, i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.role = 'radio'
  b.ariaLabel = s.name
  b.innerHTML = `<svg viewBox="-1.12 -1.12 2.24 2.24"><path d="${OUTLINE}" fill="${s.rose}"/></svg>`
  b.onclick = (e) => setShade(i, e)
  sw.append(b)
})
function setShade(i, e) {
  if (e && i === shade) return
  shade = i
  const s = SHADES[i]
  ;[...sw.children].forEach((b, k) => b.setAttribute('aria-checked', String(k === i)))
  $('.ask').href = wa(`Salam! «${s.name}» rəngli qızılgüllər haqqında soruşmaq istəyirəm.`)
  if (!e) return
  const r = e.currentTarget.getBoundingClientRect()
  live.from = live.bg
  live.bg = rgb(s.bg)
  live.x = (r.left + r.width / 2 - vw / 2) / vh
  live.y = (vh / 2 - r.top - r.height / 2) / vh
  gsap.killTweensOf(live)
  live.wipe = 0
  gsap.to(live, { wipe: 1, duration: 1.1, ease: 'power2.out' })
  live.prev.copy(live.rose)
  live.rose.set(s.rose)
  gsap.fromTo(live, { wave: 0 }, { wave: 1, duration: 1.2, ease: 'power1.inOut' })
  drag.v = 0.16
  gsap.to(word4, { yPercent: -120, autoAlpha: 0, duration: 0.3, stagger: 0.02, ease: 'power2.in', overwrite: true, onComplete() {
    const el = $('#s4 .giant')
    shadeSplit.revert() // SplitText remembers the old word otherwise
    el.removeAttribute('aria-label')
    el.textContent = SHADES[shade].name
    fitShade()
    shadeSplit = new SplitText(el, { type: 'chars', charsClass: 'char' })
    word4 = shadeSplit.chars
    gsap.from(word4, { yPercent: 130, autoAlpha: 0, duration: 0.7, stagger: 0.035, ease: 'back.out(1.6)' })
  } })
}
setShade(0)

/* ------------------------------------------------------------------ scroll → animation */
/* How hard the animation is pulled. A wheel moves in separate clicks, so it gets a longer glide in which the clicks
   overlap even when they come half a second apart; fingers and trackpads already move smoothly and stay closer. */
const pull = { now: 7.5, to: 7.5, last: 0 }
addEventListener('wheel', (e) => {
  const click = e.deltaMode || (Math.abs(e.deltaY) >= 50 && e.timeStamp - pull.last > 30)
  pull.last = e.timeStamp
  pull.to = click ? 4.2 : 7.5
}, { passive: true })
addEventListener('touchstart', () => { pull.to = 7.5 }, { passive: true })
/** The scrollbar only says where to go. The animation gets there on a critically damped spring, solved exactly,
    so wheel ticks melt into one movement and 60 Hz and 144 Hz screens show the same motion. */
function follow(dt) {
  const p = (pull.now += (pull.to - pull.now) * (1 - Math.exp(-3 * dt)))
  const goal = flow.glide ? flow.glide.t : clamp(scrollY / flow.max) * END
  const d = clamp(flow.t - goal, -9, 9), far = flow.t - d // far flings play through fast instead of skipping frames
  const c = flow.v + p * d, e = Math.exp(-p * dt)
  flow.t = far + (d + c * dt) * e
  flow.v = (flow.v - p * c * dt) * e
  if (Math.abs(flow.t - goal) < 2e-4 && Math.abs(flow.v) < 2e-3) { flow.t = goal; flow.v = 0 }
}

const pace = { dts: [], before: 0, done: false }
/** Trims detail in motion if frames still arrive late, and undoes it if that did not help (a phone saving power, for instance). */
function watchPace(dt) {
  if (Math.abs(flow.v) > 0.5 || drag.on) detail.rest = 0
  else detail.rest += dt
  const moving = detail.rest < 0.12
  setDetail(moving ? detail.moving : detail.still)
  if (!moving || pace.done) return
  if (pace.dts.push(dt) < 40) return
  const mid = pace.dts.sort((a, b) => a - b)[24]
  pace.dts = []
  if (pace.before && mid > pace.before * 0.92) { detail.moving = pace.was; pace.done = true; return }
  pace.before = 0
  if (mid < 1 / 50) return
  if (detail.moving <= detail.least) { pace.done = true; return }
  pace.before = mid
  pace.was = detail.moving
  detail.moving = Math.max(detail.least, detail.moving * 0.8)
}

let last = 0, clock = 0, seen = ''
/** With system animations off nothing floats, so a page at rest does not need to be drawn again. */
function changed() {
  const near = Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) < 1e-3
  const now = [flow.t, near ? 0 : clock, drag.a.toFixed(4), live.wave, live.wipe, intro.k, intro.pop, detail.now, shade, vw, vh].join()
  if (now === seen) return false
  seen = now
  return true
}
function loop(now) {
  requestAnimationFrame(loop)
  const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05) // after a stall carry on from here instead of jumping
  last = now
  clock += dt
  follow(dt)
  tl.time(flow.t)
  watchPace(dt)
  if (!calm || changed()) frame(clock, dt)
}

/* ------------------------------------------------------------------ start */
/** Draws every scene behind the loader, so nothing is compiled or uploaded mid-scroll, and times the heaviest two. */
async function warmUp() {
  const gl = W.renderer.getContext(), px = new Uint8Array(4)
  const breathe = () => new Promise((ok) => setTimeout(ok))
  const cost = (t) => {
    const s = performance.now()
    tl.time(t)
    frame(0)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) // waits for the card to finish
    return performance.now() - s
  }
  intro.k = 1
  W.scene.traverse((o) => (o.visible = true))
  await W.renderer.compileAsync(W.scene, W.camera)
  const scenes = [0.01, 18, 40, 56, 73, 84.5, END]
  for (const [i, t] of scenes.entries()) {
    cost(t)
    if (!i && !query.has('force') && Math.min(cost(t), cost(t)) > 250) return false // no graphics card at all: do not make anyone wait
    loader.to(0.7 + ((i + 1) / scenes.length) * 0.3)
    await breathe()
  }
  const best = (t) => Math.min(cost(t), cost(t - 0.1), cost(t - 0.2))
  const ms = Math.max(best(56), best(END))
  detail.moving = clamp(Math.sqrt(9 / ms), detail.least, 1)
  if (detail.moving > 0.9) detail.moving = 1
  if (ms > 14) detail.still = detail.screen // the screen's own sharpness, without the surplus
  if (ms > 14) W.lightShadows()
  intro.k = 0
  tl.time(0)
  frame(0)
  return ms * detail.moving ** 2 < 70
}

/** The wax seal of the loader flies into the word and becomes the 3D one. */
async function enter() {
  await loader.done()
  const k = vh / view
  const land = { x: hero.x * k, y: -hero.y * k, unit: hero.s * k * 1.015 }
  const go = (window.__cosmic.go = gsap.timeline())
  loader.fly(go, land, 0)
  go.set(intro, { k: 1 }, 1.02)
  if (!calm) go.to(intro, { keyframes: [{ pop: 1, duration: 0.32, ease: 'power2.out' }, { pop: 0, duration: 1.5, ease: 'elastic.out(1, .45)' }] }, 1.2)
  go.fromTo(heroL, { yPercent: 46, autoAlpha: 0, scale: 0.86 }, { yPercent: 0, autoAlpha: 1, scale: 1, duration: 1.05, stagger: 0.06, ease: 'expo.out' }, 0.5)
  go.fromTo('.c1 > *', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.09, ease: 'power3.out' }, 0.95)
  go.fromTo('.bar', { y: -26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out' }, 0.95)
  go.call(() => document.documentElement.classList.remove('loading'), null, 1.1)
}

$('.track').style.height = tall ? END * 10.5 + 'lvh' : END * 12.5 + 'vh'
resize()
build()
let size = vw + '×' + vh
addEventListener('resize', () => {
  if (innerWidth < innerHeight !== tall) return location.reload() // turned the phone: other composition
  flow.max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
  if (stage.clientWidth + '×' + stage.clientHeight === size) return // only the address bar moved
  resize()
  size = vw + '×' + vh
})

if (still) {
  intro.k = 1
  $('.veil').remove()
  document.documentElement.classList.remove('loading')
  tl.time(0.001).time(0)
  window.__cosmic = { at: (t) => { tl.time(t); frame(t); W.renderer.getContext().finish() }, S, setShade, live, tl, W, END, intro }
} else if (!(await warmUp()) && !query.has('force')) {
  goStill()
} else {
  tl.time(0.001).time(0)
  scrollTo(0, 0)
  requestAnimationFrame((now) => { last = now; loop(now) })
  gsap.ticker.lagSmoothing(100, 33)
  window.__cosmic = { time: () => tl.time(), detail, flow }
  if (query.has('fps')) import('./meter.js').then((m) => m.showMeter(W.renderer, detail, calm))
  await enter()
  if (/^#s[2-6]$/.test(location.hash)) goTo(location.hash[2] - 1)
}
