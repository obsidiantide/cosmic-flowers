// Packs the Blender export for download without touching the shapes: positions are floats on a grid of 1/65536
// (a two-hundredth of a pixel on screen), normals and uv are 16 bit, and the bytes are then compressed losslessly.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { dedup, prune, quantize, reorder } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const at = (p) => new URL(p, import.meta.url).pathname
const doc = await io.read(at('out/raw.glb'))
const snap = (p) => { const a = p.getAttribute('POSITION'); a.setArray(a.getArray().map((v) => Math.round(v * 65536) / 65536)) }
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) [p, ...p.listTargets()].forEach(snap)
await doc.transform(dedup(), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(NORMAL|TEXCOORD_\d)$/, patternTargets: /^NORMAL$/, quantizeNormal: 16, quantizeTexcoord: 16 }))
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
writeFileSync(at('../src/home/cosmic.glbz'), gzipSync(await io.writeBinary(doc), { level: 9 })) // the host does not compress .glb itself; the page unpacks it
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) console.log(m.getName().padEnd(14), p.getAttribute('POSITION').getCount(), 'vertices', p.getIndices().getCount() / 3, 'triangles', p.listSemantics().join(' '))
