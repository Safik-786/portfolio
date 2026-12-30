import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as THREE from 'three'
import {buildBinduSagar,pointInRing} from '../src/three-world/regional/binduSagarGeometry.js'
import {OLD_TOWN_LINGARAJ as L,OLD_TOWN_BINDU_SAGAR as B} from '../src/three-world/regional/oldTownRoute.js'
const scene=new THREE.Group(),origin=L.mainSanctum,opts={ring:B.outer.slice(0,-1),island:B.innerIslands[0]?.slice(0,-1),origin,approach:B.shoreApproach}
const model=buildBinduSagar(scene,opts);model.root.updateMatrixWorld(true)
function shapeDigest(root){
 const h=createHash('sha256');let draws=0,tris=0
 for(const o of root.children)if(o.isMesh){
  draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
  h.update(o.name);for(const a of [o.geometry.attributes.position.array,o.geometry.index?.array].filter(Boolean))h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
  h.update(JSON.stringify(o.matrix.toArray()))
 }
 return {digest:h.digest('hex'),draws,tris}
}
const shape=shapeDigest(model.root)
// Independent baseline digest captured from the previous exact builder.
assert.deepEqual(shape,{digest:'3a5b214d843e7050c0bc96ef3e590ba35676e887fc0d95c78766bcaaf53612f1',draws:6,tris:2468})
const surface=model.root.getObjectByName('Actual mapped sacred water boundary'),m=surface.material
assert(m.metalness===.02&&m.roughness===.34&&m.color.getHex()===0x467f82)
const textures=[m.map,m.normalMap,m.roughnessMap]
for(const t of textures){
 assert(t.image.width===128&&t.image.height===128&&t.wrapS===THREE.RepeatWrapping&&t.wrapT===THREE.RepeatWrapping)
 assert(t.image.data.byteLength===65536)
}
const uv=surface.geometry.attributes.uv,pos=surface.geometry.attributes.position
for(let i=0;i<uv.count;i++){assert(Math.abs(uv.getX(i)-pos.getX(i)/9.6)<1e-5);assert(Math.abs(uv.getY(i)-pos.getY(i)/9.6)<1e-5)}
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let rays=0
for(let x=B.center.x-120;x<B.center.x+120;x+=13)for(let z=B.center.z-180;z<B.center.z+180;z+=13){
 ray.set(new THREE.Vector3(x-origin.x,1,z-origin.z),down)
 const inside=pointInRing(x,z,opts.ring)&&!pointInRing(x,z,opts.island)
 const hit=ray.intersectObject(surface)[0]
 assert.equal(!!hit,inside,'actual mapped polygon and island hole')
 if(hit)assert(Math.abs(hit.point.y+1.1)<1e-6)
 rays++
}
let seam=0
for(const t of textures){const a=t.image.data;for(let i=0;i<128;i++)for(let c=0;c<3;c++){seam=Math.max(seam,Math.abs(a[4*(128*i)+c]-a[4*(128*i+127)+c]),Math.abs(a[4*i+c]-a[4*(127*128+i)+c]))}}
assert(seam<18,'periodic texture transition bounded')
const released=new Set();for(const t of textures)t.addEventListener('dispose',()=>released.add(t))
model.release();assert.equal(scene.children.length,0);assert.equal(released.size,3)
console.log('Bindu Sagar original mapped surface and island, '+rays+' actual ray probes, 3 original shared128 maps/196608 bytes',shape,{seam},'PASS')
