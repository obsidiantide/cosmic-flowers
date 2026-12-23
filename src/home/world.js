/* Three.js scene built from the Blender models packed into cosmic.glb */
import * as THREE from 'three'
import { loadAssets } from './assets.js'

const FOV = 24
const N = 19

/** photo-studio environment: long soft boxes on a dark room, so silver and wax get crisp reflections */
function studio(renderer, size) {
  const s = new THREE.Scene()
  s.background = new THREE.Color(0.16, 0.165, 0.2)
  const panel = (x, y, z, w, h, k, tint = [1, 1, 1]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...tint).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  panel(-6, 6, 5, 7, 3, 9)
  panel(7, 3, 3, 1.6, 8, 7)
  panel(0, -6, 5, 10, 2, 1.6, [0.8, 0.85, 1])
  panel(-7, -1, 0, 1.2, 9, 4)
  panel(-3.5, 9, -4.6, 2.2, 1.6, 7)
  panel(2.6, 9, -5.4, 5, 0.7, 6)
  panel(0, 9, 1, 10, 1.4, 3)
  panel(2, 1, 10, 3, 3, 0.9)
  const g = new THREE.PMREMGenerator(renderer)
  const t = g.fromScene(s, 0.025, 0.1, 100, { size }).texture
  g.dispose()
  return t
}

/* Contact shading baked in Blender: how much sky a point sees. Applied the way three.js applies an aoMap, but per vertex,
   so it can follow the morph from bud to bloom. */
const AO = THREE.ShaderChunk.aomap_fragment.replace('#ifdef USE_AOMAP', '{').replace(/#endif\s*$/, '}').replace(/float ambientOcclusion = .*;/, 'float ambientOcclusion = mix(.18, 1., clamp(vOpen, 0., 1.));')

/** open: GLSL for the visible share of the sky, from the attribute `ao` */
function contact(m, open, extra) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ao; varying float vOpen;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvOpen = ${open};`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOpen;').replace('#include <aomap_fragment>', AO)
    extra?.(sh)
  }
  m.customProgramCacheKey = () => open + !!extra
  return m
}

function petalMaterial(tex) {
  const next = { uNext: { value: new THREE.Color(1, 1, 1) }, uWave: { value: 0 } } // recolours petal by petal, heart first
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.6, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.055, 0.045, 0.055), envMapIntensity: 0.55, normalMap: tex.petal, normalScale: new THREE.Vector2(0.55, 0.55), map: tex.petalTone })
  m.userData.next = next
  return contact(m, 'mix(ao.x, ao.y, clamp(morphTargetInfluences[0], 0., 1.))', (sh) => {
    Object.assign(sh.uniforms, next)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 petal; varying vec2 vPetal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPetal = petal;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPetal; uniform vec3 uNext; uniform float uWave;').replace(
      '#include <map_fragment>',
      `{ // glTF flips v, so layer 0 (heart) sits at v = 1
        float layer = 1. - vPetal.y, along = vPetal.x;
        diffuseColor.rgb = mix(diffuseColor.rgb, uNext, smoothstep(0., .06, uWave * 1.5 - layer - along * .38));
        diffuseColor.rgb *= mix(.28, 1., smoothstep(.06, .9, along)) * mix(.82, 1.05, layer);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.22 + .03, smoothstep(.88, 1., along));
      }
      #include <map_fragment>`,
    )
  })
}

/** onLoad: called with 0…1 while the models and textures download */
export async function createWorld(canvas, onLoad) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  const small = Math.min(innerWidth, innerHeight) < 600
  scene.environment = studio(renderer, small ? 256 : 512) // crisp reflections in the silver
  const camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.5, 60)
  const key = new THREE.DirectionalLight(0xffffff, 2.6)
  key.position.set(-3, 5, 7)
  key.castShadow = true
  const map = small || renderer.capabilities.maxTextureSize < 8192 ? 2048 : 4096
  key.shadow.mapSize.set(map, map)
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 })
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.018
  key.shadow.radius = map / 410
  scene.add(key, key.target)

  const { kit, tex } = await loadAssets(onLoad)
  for (const t of Object.values(tex)) if (t) t.anisotropy = renderer.capabilities.getMaxAnisotropy()
  for (const t of [tex.petal, tex.petalTone]) if (t) t.channel = 1
  // the exporter only knows numbered uv sets, so give the baked ones their names back
  const name = (mesh, from, to) => mesh.geometry.setAttribute(to, mesh.geometry.getAttribute(from))
  for (const k of ['rose', 'rose_far']) { name(kit[k], 'uv', 'petal'); name(kit[k], 'uv2', 'ao') }
  for (const k of ['seal_wax', 'paper_a', 'paper_b', 'paper_c']) name(kit[k], 'uv1', 'ao')
  name(kit.seal_inlay, 'uv', 'ao')

  const WAX = { color: 0x1508a8, roughness: 0.36, clearcoat: 0.75, clearcoatRoughness: 0.2, envMapIntensity: 0.9 }
  const dent = { normalMap: tex.wax, normalScale: new THREE.Vector2(0.5, 0.5), clearcoatNormalMap: tex.wax, clearcoatNormalScale: new THREE.Vector2(0.35, 0.35) }
  const sealed = () => contact(new THREE.MeshPhysicalMaterial({ ...WAX, ...dent, transparent: true }), 'mix(ao.x, 1., clamp(morphTargetInfluences[0], 0., 1.))')
  const wax = sealed()
  const SILVER = { color: 0xe9ebf0, roughness: 0.17, metalness: 1, side: THREE.DoubleSide }
  const inlaid = () => contact(new THREE.MeshStandardMaterial({ ...SILVER, transparent: true }), 'ao.x')
  const silver = inlaid()
  const paperMat = contact(new THREE.MeshPhysicalMaterial({ color: 0xd9dbe4, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.9, normalMap: tex.paper, normalScale: new THREE.Vector2(0.5, 0.5) }), 'ao.x')
  const lit = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m }

  /* seal + stamp share one tilted table */
  const table = new THREE.Group()
  const seal = new THREE.Group()
  const sealWax = lit(kit.seal_wax), sealInlay = lit(kit.seal_inlay, false)
  sealWax.material = wax
  sealInlay.material = silver
  seal.add(sealWax, sealInlay)
  const stamp = new THREE.Group()
  const lacquer = new THREE.MeshPhysicalMaterial(WAX)
  const steel = new THREE.MeshStandardMaterial(SILVER)
  kit.stamp_head.material = steel
  kit.stamp_handle.material = lacquer
  stamp.add(lit(kit.stamp_head), lit(kit.stamp_handle))
  table.add(seal, stamp)
  scene.add(table)

  /* rose-planet */
  const planet = new THREE.Group()
  const rose = lit(kit.rose)
  rose.material = petalMaterial(tex)
  const spin = new THREE.Group()
  spin.add(rose)
  const ring = lit(kit.orbit)
  ring.material = steel
  const moon = lit(new THREE.Mesh(new THREE.SphereGeometry(0.13, 96, 64), lacquer.clone()))
  const halo = new THREE.Group()
  halo.add(ring, moon)
  planet.add(spin, halo)
  scene.add(planet)

  /* bouquet: the same rose modelled for a smaller size, 19 times, thrown from orbit into the paper */
  const bouquet = new THREE.Group()
  const wrap = new THREE.Group()
  for (const k of ['paper_a', 'paper_b', 'paper_c']) { kit[k].material = paperMat; wrap.add(lit(kit[k])) }
  kit.band.material = lacquer
  wrap.add(lit(kit.band))
  const badge = seal.clone()
  badge.children.forEach((c, i) => { c.material = i ? inlaid() : sealed(); c.material.transparent = false })
  badge.scale.setScalar(0.42)
  badge.position.set(0, -0.53, -0.8)
  badge.rotation.x = Math.PI / 2 - 0.12
  wrap.add(badge)
  const many = new THREE.InstancedMesh(kit.rose_far.geometry, petalMaterial(tex), N)
  many.receiveShadow = true
  // shadows are blurred, so a plain version of the rose casts them: a quarter fewer triangles in the busiest scene
  const shade = new THREE.InstancedMesh(kit.rose_shade.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N)
  shade.castShadow = true
  shade.instanceMatrix = many.instanceMatrix
  shade.onBeforeShadow = () => shade.geometry.setDrawRange(0, Infinity)
  shade.onBeforeRender = () => shade.geometry.setDrawRange(0, 0)
  many.frustumCulled = shade.frustumCulled = false
  bouquet.add(wrap, many, shade)
  scene.add(bouquet)
  const COLS = ['#1b0fb0', '#cf0a2c', '#f3a9b9', '#f4eee4']
  const pick = [0, 1, 2, 1, 0, 3, 1, 0, 2, 0, 1, 3, 0, 2, 1, 0, 3, 1, 0]
  const slots = Array.from({ length: N }, (_, i) => {
    const f = i / (N - 1), a = i * 2.39996, c = 1 - 0.66 * f, sn = Math.sqrt(1 - c * c)
    const dir = new THREE.Vector3(Math.cos(a) * sn, Math.sin(a) * sn, c)
    many.setColorAt(i, new THREE.Color(COLS[pick[i]]))
    const open = 0.10 + 0.16 * Math.abs(Math.sin(i * 1.7))
    return {
      p: dir.clone().multiply(new THREE.Vector3(0.935, 0.935, 0.84)).add(new THREE.Vector3(0, 0, 0.86)),
      q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().lerp(new THREE.Vector3(0, 0, 1), 0.25).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a)),
      s: 0.268 + 0.018 * Math.sin(i * 3.1), open, d: (N - 1 - i) / N,
      from: new THREE.Vector3(Math.cos(a) * (3 + (i % 4)), Math.sin(a) * (2 + (i % 3)), 4 + (i % 5) * 0.7),
    }
  })
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler(), probe = new THREE.Mesh(kit.rose_far.geometry)
  let last = -1
  function assemble(k) {
    if (Math.abs(k - last) < 1e-5) return
    last = k
    slots.forEach((s, i) => {
      const t = Math.min(1, Math.max(0, k * 1.9 - s.d * 0.9))
      const e = 1 - Math.pow(1 - t, 3)
      P.copy(s.from).lerp(s.p, e)
      P.z += Math.sin(e * Math.PI) * 0.9
      Q.setFromEuler(E.set((1 - e) * (4 + i), (1 - e) * 3, 0)).multiply(s.q)
      SC.setScalar(s.s * Math.min(1, t * 5))
      many.setMatrixAt(i, M.compose(P, Q, SC))
      probe.morphTargetInfluences[0] = s.open * Math.min(1, Math.max(0, e * 1.5 - 0.5))
      many.setMorphAt(i, probe)
    })
    many.instanceMatrix.needsUpdate = true
    many.morphTexture.needsUpdate = true
    shade.morphTexture = many.morphTexture
  }
  assemble(0)

  /** v: world units across the viewport height at z = 0 */
  function frameView(aspect, v) {
    camera.aspect = aspect
    camera.position.z = v / 2 / Math.tan((FOV * Math.PI) / 360)
    camera.updateProjectionMatrix()
  }

  let w = 1, h = 1
  function resize(cssW, cssH, ratio) {
    w = cssW
    h = cssH
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
  }
  /** k < 1 draws into the lower left part of the canvas and stretches it over the stage */
  function setDetail(k) {
    renderer.setViewport(0, 0, w * k, h * k)
    renderer.setScissor(0, 0, w * k, h * k)
    renderer.setScissorTest(k < 1)
    canvas.style.transform = k < 1 ? `scale(${1 / k})` : ''
  }

  /** for cards that need the time elsewhere: the shadow map at half the resolution, just as soft */
  function lightShadows() {
    if (key.shadow.mapSize.x <= 2048) return
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.radius = 5
    key.shadow.map?.dispose()
    key.shadow.map = null
  }

  return { lightShadows, frameView, resize, setDetail, renderer, scene, camera, key, table, seal, sealWax, sealInlay, wax, silver, stamp, planet, spin, rose, halo, ring, moon, bouquet, wrap, assemble }
}
