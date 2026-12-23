/* Three.js scene built from the Blender models packed into cosmic.glb */
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import models from './cosmic.glb?url'

const FOV = 24
const N = 19

/** photo-studio environment: long soft boxes on a dark room, so silver and wax get crisp reflections */
function studio(renderer) {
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
  const t = g.fromScene(s, 0.025).texture
  g.dispose()
  return t
}

function petalMaterial() {
  const next = { uNext: { value: new THREE.Color(1, 1, 1) }, uWave: { value: 0 } } // recolours petal by petal, heart first
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.62, side: THREE.DoubleSide, sheen: 0.55, sheenRoughness: 0.45, envMapIntensity: 0.55 })
  m.userData.next = next
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, next)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPetal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPetal = uv;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPetal; uniform vec3 uNext; uniform float uWave;').replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      { // glTF flips v, so layer 0 (heart) sits at v = 1
        float layer = 1. - vPetal.y, along = vPetal.x;
        diffuseColor.rgb = mix(diffuseColor.rgb, uNext, smoothstep(0., .06, uWave * 1.5 - layer - along * .38));
        diffuseColor.rgb *= mix(.20, 1., smoothstep(.10, .92, along)) * mix(.78, 1.05, layer);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + .035, smoothstep(.86, 1., along));
      }`,
    )
  }
  return m
}

/** onLoad: called with 0…1 while the models download */
export async function createWorld(canvas, onLoad) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  scene.environment = studio(renderer)
  const camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.5, 60)
  const key = new THREE.DirectionalLight(0xffffff, 2.6)
  key.position.set(-3, 5, 7)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 })
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.025
  key.shadow.radius = 5
  scene.add(key, key.target)

  const kit = {}
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(models, (e) => e.total && onLoad(e.loaded / e.total))
  gltf.scene.traverse((o) => o.isMesh && (kit[o.name] = o))

  const wax = new THREE.MeshPhysicalMaterial({ color: 0x1508a8, roughness: 0.36, clearcoat: 0.75, clearcoatRoughness: 0.22, envMapIntensity: 0.9, transparent: true })
  const silver = new THREE.MeshStandardMaterial({ color: 0xe9ebf0, roughness: 0.2, metalness: 1, transparent: true, side: THREE.DoubleSide })
  const paperMat = new THREE.MeshPhysicalMaterial({ color: 0xd9dbe4, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.8 })
  const lit = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m }

  /* seal + stamp share one tilted table */
  const table = new THREE.Group()
  const seal = new THREE.Group()
  const sealWax = lit(kit.seal_wax), sealInlay = lit(kit.seal_inlay, false)
  sealWax.material = wax
  sealInlay.material = silver
  seal.add(sealWax, sealInlay)
  const stamp = new THREE.Group()
  const lacquer = wax.clone()
  lacquer.transparent = false
  const steel = silver.clone()
  steel.transparent = false
  kit.stamp_head.material = steel
  kit.stamp_handle.material = lacquer
  stamp.add(lit(kit.stamp_head), lit(kit.stamp_handle))
  table.add(seal, stamp)
  scene.add(table)

  /* rose-planet */
  const planet = new THREE.Group()
  const rose = lit(kit.rose)
  rose.material = petalMaterial()
  const spin = new THREE.Group()
  spin.add(rose)
  const ring = lit(kit.orbit)
  ring.material = steel
  const moon = lit(new THREE.Mesh(new THREE.SphereGeometry(0.13, 40, 24), lacquer.clone()))
  const halo = new THREE.Group()
  halo.add(ring, moon)
  planet.add(spin, halo)
  scene.add(planet)

  /* bouquet: the same rose, 19 times, thrown from orbit into the paper */
  const bouquet = new THREE.Group()
  const wrap = new THREE.Group()
  for (const k of ['paper_a', 'paper_b', 'paper_c']) { kit[k].material = paperMat; wrap.add(lit(kit[k])) }
  kit.band.material = lacquer
  wrap.add(lit(kit.band))
  const badge = seal.clone()
  badge.children.forEach((c) => { c.material = c.material.clone(); c.material.transparent = false })
  badge.scale.setScalar(0.42)
  badge.position.set(0, -0.53, -0.8)
  badge.rotation.x = Math.PI / 2 - 0.12
  wrap.add(badge)
  const many = new THREE.InstancedMesh(rose.geometry, petalMaterial(), N)
  many.castShadow = many.receiveShadow = true
  many.frustumCulled = false
  bouquet.add(wrap, many)
  scene.add(bouquet)
  const COLS = ['#1b0fb0', '#cf0a2c', '#f3a9b9', '#f4eee4']
  const pick = [0, 1, 2, 1, 0, 3, 1, 0, 2, 0, 1, 3, 0, 2, 1, 0, 3, 1, 0]
  const slots = Array.from({ length: N }, (_, i) => {
    const f = i / (N - 1), a = i * 2.39996, c = 1 - 0.66 * f, sn = Math.sqrt(1 - c * c)
    const dir = new THREE.Vector3(Math.cos(a) * sn, Math.sin(a) * sn, c)
    many.setColorAt(i, new THREE.Color(COLS[pick[i]]))
    const open = 0.10 + 0.16 * Math.abs(Math.sin(i * 1.7))
    return {
      p: dir.clone().multiply(new THREE.Vector3(0.92, 0.92, 0.8)).add(new THREE.Vector3(0, 0, 0.86)),
      q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().lerp(new THREE.Vector3(0, 0, 1), 0.25).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a)),
      s: 0.275 + 0.03 * Math.sin(i * 3.1), open, d: (N - 1 - i) / N,
      from: new THREE.Vector3(Math.cos(a) * (3 + (i % 4)), Math.sin(a) * (2 + (i % 3)), 4 + (i % 5) * 0.7),
    }
  })
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler(), probe = new THREE.Mesh(rose.geometry)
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

  return { frameView, resize, setDetail, renderer, scene, camera, key, table, seal, sealWax, sealInlay, wax, silver, stamp, planet, spin, rose, halo, ring, moon, bouquet, wrap, assemble }
}
