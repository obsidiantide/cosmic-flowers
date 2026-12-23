// Packs the Blender export for download. Every vertex stays where it was modelled, only the bytes get smaller.
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { dedup, prune, quantize, reorder } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const at = (p) => new URL(p, import.meta.url).pathname
const doc = await io.read(at('out/raw.glb'))
// positions stay float: the bouquet reuses the bare geometry, so it must not depend on a node transform
for (const m of doc.getRoot().listMeshes()) if (!m.getName().startsWith('rose')) for (const p of m.listPrimitives()) p.setAttribute('TEXCOORD_0', null) // only petals use uv
await doc.transform(dedup(), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(NORMAL|TEXCOORD_0)$/, patternTargets: /^NORMAL$/, quantizeNormal: 14 }))
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
await io.write(at('../src/home/cosmic.glb'), doc)
