import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { CustomEase } from 'gsap/CustomEase'
import Lenis from 'lenis'
import { Color } from 'three'
import { createGround } from './ground.js'
import { createWorld } from './world.js'
import { OUTLINE, STROKES } from './logo.js'

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase)
CustomEase.create('press', 'M0,0 C0.5,0 0.72,0.2 0.8,0.55 0.88,0.9 0.95,1 1,1')

const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const query = new URLSearchParams(location.search)
const still = query.has('still') // used by the frame-by-frame check
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`
history.scrollRestoration = 'manual'

/* ------------------------------------------------------------------ data */
const END = 97
const tall = innerWidth < innerHeight // phones get their own composition
const STOPS = [0, 22, 40, 56, 73, END] // a resting point inside each of the six sections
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
const stage = $('.stage')
const [ground, W] = await Promise.all([
  (async () => createGround($('#ground')))(), // async, so a failure lands in the catch below
  createWorld($('#scene')),
  document.fonts.load('700 40px "Unbounded Variable"', 'CosmicMöhürı'),
  document.fonts.load('500 20px "Onest Variable"', 'Bakıə'),
]).catch((e) => {
  goStill() // no WebGL: a still page with every link in place
  throw e
})
let vw = 1, vh = 1, rem = 10, view = 5, ax = 1, hero = { x: 0, y: 0, s: 1 }

function goStill() {
  document.documentElement.classList.add('flat')
  $('.veil').remove()
}

/* Sharpness steps down until the graphics card keeps up. */
const SHARP = [1.5, 1.25, 1, 0.8, 0.65].map((q) => Math.min(q, devicePixelRatio || 1)).filter((q, i, a) => a.indexOf(q) === i)
let sharp = 0
function applySharpness() {
  ground.resize(vw, vh, Math.min(SHARP[sharp], 1.25))
  W.renderer.setPixelRatio(SHARP[sharp])
  W.renderer.setSize(vw, vh, false)
}

function resize() {
  vw = stage.clientWidth
  vh = stage.clientHeight
  rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const aspect = vw / vh
  view = tall ? Math.max(5, 3.9 / aspect) : 5 // world units across the height
  ax = tall ? 1 : aspect / 1.6
  W.frameView(aspect, view)
  applySharpness()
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
const intro = { k: 0 }
const pearl = new Color(PEARL), blue = new Color(SHADES[2].rose)
const [hh, , mm] = $('.clock').children
let clockText = '', inkKey = ''

function frame(t) {
  const T = tl.time()
  const idle = calm || still ? 0 : t
  mouse.x += (mouse.tx - mouse.x) * 0.07
  mouse.y += (mouse.ty - mouse.y) * 0.07
  if (!drag.on) { drag.a += drag.v; drag.v *= 0.95 }

  if ((T < 9 || T > 28) && marks.firstChild) marks.replaceChildren()

  /* seal */
  const h = clamp(1 - (T - 6) / 6.5) // 1 while the seal is the "o" of Cosmic
  const hk = gsap.parseEase('power2.inOut')(h)
  const drop = 1 - intro.k
  const x = S.x + hero.x * hk, y = S.y + hero.y * hk, sc = lerp(S.sc, hero.s, hk)
  const shown = S.wax > 0.002 && T < 33
  W.table.visible = shown
  W.table.position.set(x, y + drop * 0.6, drop * 5)
  W.table.rotation.set(S.tilt - mouse.y * 0.28 * (0.4 + 0.6 * hk) - drop * 1.1, mouse.x * 0.34 * (0.3 + 0.7 * hk) + drop * 1.4, 0)
  W.seal.rotation.z = S.turn - 0.5 + drop * 2.4 + (T < 6 ? Math.sin(idle * 0.5) * 0.05 * h : 0)
  W.seal.scale.setScalar(sc)
  W.sealWax.morphTargetInfluences[0] = S.blob
  W.sealInlay.visible = S.inlay > 0.01
  W.sealInlay.position.z = (S.inlay - 1) * 0.08
  W.silver.opacity = S.inlay
  W.wax.opacity = S.wax
  W.wax.roughness = lerp(0.36, 0.16, S.blob)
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
  const sx = S.shake ? Math.sin(T * 70) * S.shake * 0.05 : 0
  W.camera.position.x = sx
  W.camera.position.y = S.shake ? Math.cos(T * 90) * S.shake * 0.07 : 0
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
    ? { x: x / view + 0.012 + drop * 0.05, y: y / view - lerp(0.03, 0.045, 1 - hk) - drop * 0.08, s: (sc / view) * lerp(1.0, 0.72, S.blob) * 1.02, sy: Math.max(ct, 0.2) * 1.05, k: 0.42 * S.wax * intro.k * (T > 28.4 ? clamp(1 - (T - 28.4) / 0.8) : 1), blur: lerp(0.16, 0.3, hk), rot: S.turn - 0.5 }
    : { x: tall ? 0 : (2.1 * ax + 0.1) / view, y: (S.by - 1.47 * bunchScale) / view, s: (1.19 * bunchScale) / view, sy: 0.16, k: wrapSh * 0.26, blur: 0.75, rot: 0 }
  ground.draw({ a, b, wipe, shadow, mouse })

  const ink = k > 0.42 || !i ? cur : prev
  const inkC = css(ink.ink()), on = ink.on || css(live.bg)
  if (inkKey !== inkC + on) {
    inkKey = inkC + on
    stage.style.setProperty('--ink', inkC)
    stage.style.setProperty('--on', on)
  }
  const m = Math.round(S.time / 10) * 10
  const txt = String(Math.floor(m / 60) % 24).padStart(2, '0') + String(m % 60).padStart(2, '0')
  if (txt !== clockText) { clockText = txt; hh.textContent = txt.slice(0, 2); mm.textContent = txt.slice(2) }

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
let lenis
const goTo = (i) => {
  const y = (STOPS[i] / END) * (document.documentElement.scrollHeight - innerHeight)
  if (lenis) lenis.scrollTo(y, { duration: 2.4 })
  else scrollTo({ top: y, behavior: 'smooth' })
}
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

/* ------------------------------------------------------------------ start */
/** Draws the heavy scenes behind the veil: uploads everything to the card, so nothing stalls mid-scroll, and times it. */
async function warmUp() {
  const gl = W.renderer.getContext(), px = new Uint8Array(4)
  const cost = (t) => {
    const s = performance.now()
    tl.time(t)
    frame(0)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) // waits for the card to finish
    return performance.now() - s
  }
  W.scene.traverse((o) => (o.visible = true))
  await W.renderer.compileAsync(W.scene, W.camera)
  for (const t of [0.01, 18, 40, 56, 73, 84.5, END]) {
    cost(t)
    await new Promise((ok) => setTimeout(ok)) // keep the page responsive meanwhile
  }
  for (; ; sharp++) {
    applySharpness()
    cost(56)
    const ms = Math.max(Math.min(cost(56.1), cost(56.2), cost(56.3)), Math.min(cost(END - 0.3), cost(END - 0.2), cost(END - 0.1)))
    if (ms < 9) return true
    if (sharp === SHARP.length - 1) return ms < 40
  }
}

/** Lowers sharpness if frames still arrive late, and goes back if that did not help (a phone saving power, for instance). */
const pace = { last: 0, dts: [], before: 0, done: false }
function watchPace(t) {
  const dt = t - pace.last
  pace.last = t
  if (pace.done || dt > 0.25) return
  pace.dts.push(dt)
  if (pace.dts.length < 45) return
  const mid = pace.dts.sort((a, b) => a - b)[30]
  pace.dts = []
  if (pace.before && mid > pace.before * 0.9) { sharp--; pace.done = true; return applySharpness() }
  pace.before = 0
  if (mid < 1 / 48) return
  if (sharp === SHARP.length - 1) { pace.done = true; return }
  pace.before = mid
  sharp++
  applySharpness()
}

resize()
build()
$('.track').style.height = tall ? END * 10.5 + 'lvh' : END * 12.5 + 'vh'
let size = vw + '×' + vh
addEventListener('resize', () => {
  if (innerWidth < innerHeight !== tall) return location.reload() // turned the phone: other composition
  if (stage.clientWidth + '×' + stage.clientHeight === size) return // only the address bar moved
  resize()
  size = vw + '×' + vh
  ScrollTrigger.refresh()
})
if (still) {
  intro.k = 1
  $('.veil').remove()
  tl.time(0.001).time(0)
  window.__cosmic = { at: (t) => { tl.time(t); frame(t); W.renderer.getContext().finish() }, S, setShade, live, tl, W, END }
} else if (!(await warmUp()) && !query.has('force')) {
  tl.time(0)
  goStill()
} else {
  tl.time(0.001).time(0)
  scrollTo(0, 0)
  const touch = matchMedia('(pointer: coarse)').matches
  if (!calm && !touch) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.9 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((t) => lenis.raf(t * 1000))
  }
  gsap.ticker.lagSmoothing(0)
  ScrollTrigger.config({ ignoreMobileResize: true })
  // Lenis already smooths the wheel, a second delay on top would feel like lag
  ScrollTrigger.create({ trigger: '.track', start: 0, end: 'bottom bottom', scrub: touch && !calm ? 0.3 : true, animation: tl })
  gsap.ticker.add((t) => { watchPace(t); frame(t) })
  gsap.to('.veil', { autoAlpha: 0, duration: 0.6, ease: 'power1.out' })
  gsap.to(intro, { k: 1, duration: calm ? 0 : 1.7, ease: 'power3.out', delay: 0.15 })
  if (!calm) gsap.from('.hero-word', { autoAlpha: 0, duration: 1.2, ease: 'power3.out', delay: 0.25 })
  if (location.hash) goTo(Math.max(0, +location.hash.slice(2) - 1 || 0))
  window.__cosmic = { sharpness: () => SHARP[sharp], time: () => tl.time() }
}
