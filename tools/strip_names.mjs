// Remove part, mesh and material names from a GLB (they carry vendor part numbers).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();
let n = 0;
for (const list of [root.listNodes(), root.listMeshes(), root.listMaterials(), root.listTextures(), root.listScenes(), root.listCameras(), root.listAccessors()]) {
  for (const p of list) { if (p.getName()) n++; p.setName(''); p.setExtras({}); }
}
// drop the exported CAD camera
for (const node of root.listNodes()) { if (node.getCamera()) node.setCamera(null); }
for (const cam of root.listCameras()) cam.dispose();
await io.write(dst, doc);
console.log('names cleared:', n);
