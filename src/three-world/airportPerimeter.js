import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {AIRPORT_Y,AIRPORT_APPROACH} from './airportLayout.js'

// Authored decorative walls in fictional game coordinates. Open ends leave
// the existing public path and runway/taxi gameplay untouched.
const section=(x1,z1,x2,z2)=>Object.freeze({x1,z1,x2,z2})
export const PURI_PERIMETER=Object.freeze([
 section(-2598,-2726,-822,-2726), section(-2598,-2726,-2598,-472),
 section(-2598,-472,-737,-472), section(-822,-2726,-822,-758),
 section(-822,-758,-737,-758),
 section(-737,-758,-737,AIRPORT_APPROACH.z-8),
 section(-737,AIRPORT_APPROACH.z+8,-737,-472)
])
// The invented BBI strip has a solid grass shoulder here. Deliberately
// omit the public terminal access and all connecting flight/taxi surfaces.
export const BBI_PERIMETER=Object.freeze([
 section(-3798,-13440,-3798,-12685),
 section(-3798,-12465,-3798,-11680),
 section(-3980,-13440,-3798,-13440),
 section(-3980,-11680,-3798,-11680)
])
export const PERIMETER_WALL_WIDTH=.52
export const PERIMETER_WALL_HEIGHT=1.64

// Tile a small deterministic masonry image, not thousands of brick meshes.
// Brick colour variation survives close inspection without extra draw calls.
function masonryTexture(){
 const N=128,data=new Uint8Array(N*N*4)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const row=Math.floor(y/16),u=(x+(row%2)*16)%32,brick=Math.floor((x+(row%2)*16)/32)
  const grain=((x*73+y*119+x*y*13)%29)-14
  const shade=((brick*29+row*43)%27)-13
  const joint=y%16<2||u<2,edge=y%16===2||u===2
  const base=joint?[135,123,108]:edge?[169,153,132]:[155+shade,124+shade,102+shade]
  const k=4*(y*N+x)
  for(let i=0;i<3;i++)data[k+i]=Math.max(0,Math.min(255,base[i]+grain*.45))
  data[k+3]=255
 }
 const texture=new THREE.DataTexture(data,N,N)
 texture.colorSpace=THREE.SRGBColorSpace
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping
 texture.minFilter=THREE.LinearMipmapLinearFilter
 texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
export function makeAirportPerimeter(parent,sections,{ground=AIRPORT_Y,origin={x:0,z:0},name='Airport'}={}){
 const root=new THREE.Group();root.name=name+' · decorative masonry boundary';parent.add(root)
 const texture=masonryTexture()
 const wallMaterial=new THREE.MeshStandardMaterial({map:texture,color:0xffffff,roughness:.92})
 const capMaterial=new THREE.MeshStandardMaterial({color:0xaca293,roughness:.88})
 const wireMaterial=new THREE.MeshStandardMaterial({color:0x8c9695,metalness:.63,roughness:.48})
 const wallParts=[],caps=[],piers=[],rings=[],bounds=[]
 for(const s of sections){
  const dx=s.x2-s.x1,dz=s.z2-s.z1,l=Math.hypot(dx,dz)
  if(l<1)continue
  const x=(s.x1+s.x2)/2-origin.x,z=(s.z1+s.z2)/2-origin.z,angle=Math.atan2(-dz,dx)
  const geo=new THREE.BoxGeometry(l+.08,PERIMETER_WALL_HEIGHT,.52)
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getX(i)*(i<8?.52:l)/2,uv.getY(i)*PERIMETER_WALL_HEIGHT/1.6)}
  geo.rotateY(angle);geo.translate(x,ground+PERIMETER_WALL_HEIGHT/2-.08,z);wallParts.push(geo)
  caps.push({x,z,y:ground+PERIMETER_WALL_HEIGHT-.04,w:l+.12,h:.13,d:.66,angle})
  const n=Math.ceil(l/12)
  for(let i=0;i<=n;i++){
   const f=i/n
   piers.push({x:s.x1+dx*f-origin.x,z:s.z1+dz*f-origin.z,y:ground+PERIMETER_WALL_HEIGHT/2,w:.63,h:PERIMETER_WALL_HEIGHT+.10,d:.63,angle})
  }
  // Low-poly ornamental circular silhouettes, no functional security model.
  // Deliberately spaced instances keep long, airborne views inexpensive.
  const count=Math.max(1,Math.ceil(l/1.45))
  for(let i=0;i<count;i++){
   const f=(i+.5)/count
   rings.push({x:s.x1+dx*f-origin.x,z:s.z1+dz*f-origin.z,y:ground+PERIMETER_WALL_HEIGHT+.36,w:1,h:1,d:1,angle:angle+Math.PI/4})
  }
  bounds.push([Math.min(s.x1,s.x2)-.32,Math.max(s.x1,s.x2)+.32,Math.min(s.z1,s.z2)-.32,Math.max(s.z1,s.z2)+.32])
 }
 const wallGeo=mergeGeometries(wallParts);wallParts.forEach(g=>g.dispose())
 const wall=new THREE.Mesh(wallGeo,wallMaterial);wall.name='Solid masonry with textured stone joints';root.add(wall)
 const box=new THREE.BoxGeometry(),rounds=new THREE.TorusGeometry(.32,.025,3,9),dummy=new THREE.Object3D()
 const batch=(name,geometry,material,items)=>{
  const mesh=new THREE.InstancedMesh(geometry,material,items.length);mesh.name=name
  for(const [i,p] of items.entries()){
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.angle,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
  }
  mesh.computeBoundingSphere();root.add(mesh);return mesh
 }
 const cap=batch('Finished stone coping',box,capMaterial,caps),pier=batch('Masonry end and rhythm piers',box,capMaterial,piers),wire=batch('Rounded wire ornamental silhouettes',rounds,wireMaterial,rings)
 let released=false
 return {root,bounds,stats:{draws:4,wallSections:sections.length,rounds:rings.length},release(){
  if(released)return;released=true;root.removeFromParent();cap.dispose();pier.dispose();wire.dispose()
  wallGeo.dispose();box.dispose();rounds.dispose();wallMaterial.dispose();capMaterial.dispose();wireMaterial.dispose();texture.dispose()
 }}
}
