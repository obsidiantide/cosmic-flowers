/* Everything the scene downloads: all files at once, with one progress figure, and unpacked off the main thread. */
import { Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import models from './cosmic.glbz?url'
import petal from './tex/petal.avif?url'
import petalTone from './tex/petal-tone.avif?url'
import wax from './tex/wax.avif?url'
import paper from './tex/paper.avif?url'

const PICTURES = { petal, petalTone, wax, paper }

/** onLoad: called with 0…1 */
export async function loadAssets(onLoad) {
  const got = {}, size = {}
  const report = () => {
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
    if (Object.keys(size).length === 1 + Object.keys(PICTURES).length) onLoad(Math.min(1, sum(got) / sum(size)))
  }
  async function grab(url) {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`${url}: ${res.status}`)
    size[url] = +res.headers.get('content-length') || 1
    got[url] = 0
    const count = new TransformStream({ transform(part, out) { got[url] += part.length; report(); out.enqueue(part) } })
    return res.body.pipeThrough(count)
  }
  async function picture(url) {
    const stream = await grab(url)
    const blob = await new Response(stream, { headers: { 'content-type': 'image/avif' } }).blob()
    // a browser that cannot read AVIF gets plain surfaces instead of an error
    const image = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => null)
    if (!image) return null
    const t = new Texture(image)
    t.flipY = false
    t.needsUpdate = true
    return t
  }
  async function geometry() {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- three.js, not a React hook
    MeshoptDecoder.useWorkers(2)
    const stream = (await grab(models)).pipeThrough(new DecompressionStream('gzip'))
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await new Response(stream).arrayBuffer(), '')
    const kit = {}
    scene.traverse((o) => o.isMesh && (kit[o.name] = o))
    return kit
  }
  const names = Object.keys(PICTURES)
  const [kit, ...pics] = await Promise.all([geometry(), ...names.map((k) => picture(PICTURES[k]))])
  return { kit, tex: Object.fromEntries(names.map((k, i) => [k, pics[i]])) }
}
