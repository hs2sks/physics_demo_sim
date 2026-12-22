// Blender 가 내보낸 GLB 에서 모양(위치·법선·번호)만 읽는다. 재질·변환은 쓰지 않는다(모형은 원점에서 만든다)
import * as THREE from "three";
export async function loadGLB(url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("GLB 가 아님: " + url);
  const jsonLen = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen))), bin = 28 + jsonLen;
  const TYPE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3 };
  const attr = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], T = TYPE[a.componentType], n = a.count * SIZE[a.type];
    return new THREE.BufferAttribute(new T(buf.slice(bin + (v.byteOffset || 0) + (a.byteOffset || 0), bin + (v.byteOffset || 0) + (a.byteOffset || 0) + n * T.BYTES_PER_ELEMENT)), SIZE[a.type]); };
  const out = {};
  for (const node of json.nodes) { if (node.mesh === undefined) continue; const p = json.meshes[node.mesh].primitives[0], g = new THREE.BufferGeometry();
    g.setAttribute("position", attr(p.attributes.POSITION)); g.setAttribute("normal", attr(p.attributes.NORMAL)); g.setIndex(attr(p.indices)); out[node.name] = g; }
  return out;
}
