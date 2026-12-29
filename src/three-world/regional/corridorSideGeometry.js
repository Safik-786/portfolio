import * as THREE from 'three'
import {REGIONAL_RAIL_LENGTH,regionalRailwayAt,regionalRailwayNearest} from './regionalRailwayRoute.js'
import {highwayElevation} from './highwayFlyovers.js'
import {HIGHWAY_LENGTH,highwayAt,nearestHighway,HIGHWAY_CROSS_SECTION as S} from './regionalRoute.js'
import {extendedRailPose} from '../intercity/intercityJourney.js'

// A low-cost shared-coordinate companion corridor, visible from either mode.
// Only a few nearby 512m strips are constructed, no extra simulation or props.
export function createCorridorSidePreview(root,kind){
 const rail=kind==='rail',point=rail?(d,off,track=1)=>{const p=extendedRailPose(d,track);return {x:p.x+p.nx*off,z:p.z+p.nz*off}}:highwayAt
 const length=rail?REGIONAL_RAIL_LENGTH:HIGHWAY_LENGTH,near=rail?regionalRailwayNearest:nearestHighway
 const materials={base:new THREE.MeshStandardMaterial({color:rail?0x948779:0x42454a,roughness:.95}),line:new THREE.MeshStandardMaterial({color:rail?0xbcc6c9:0xf6f0df,roughness:.55})}
 const tiles=new Map();const tileLength=512
 function build(index){
  const a=index*tileLength,b=Math.min(length,a+tileLength),origin=point(a,0),group=new THREE.Group();group.name=rail?'Parallel intercity railway':'Parallel NH316 highway';group.userData.origin=origin
  function strip(l,r,y,mat,track=1){
   const n=Math.ceil((b-a)/8),verts=[],idx=[]
   for(let i=0;i<=n;i++){const d=a+(b-a)*i/n;for(const off of [l,r]){const p=point(d,off,track);verts.push(p.x-origin.x,y+(rail?0:highwayElevation(d)),p.z-origin.z)}if(i<n){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();group.add(new THREE.Mesh(g,materials[mat]))
  }
  if(rail){for(const tr of [0,1,2]){strip(-2,2,.20,'base',tr);for(const q of [-.838,.838])strip(q-.07,q+.07,.43,'line',tr)}}
  else{for(const side of [-1,1]){strip(side<0?-S.halfWidth:S.medianHalf,side<0?-S.medianHalf:S.halfWidth,.045,'base');for(const off of [S.medianHalf+.1,...Array.from({length:S.lanesPerSide},(_,i)=>S.medianHalf+(i+1)*S.laneWidth-.1)])strip(side*off-.07,side*off+.07,.062,'line')}}
  return group
 }
 let previous=-Infinity
 return {update(world,origin){const d=near(world.x,world.z).distance,center=Math.min(Math.ceil(length/tileLength)-1,Math.floor(d/tileLength))
  if(center!==previous){previous=center;const wanted=new Set([center-1,center,center+1].filter(i=>i>=0&&i<Math.ceil(length/tileLength)))
   for(const [i,g] of tiles)if(!wanted.has(i)){g.removeFromParent();g.traverse(o=>o.geometry?.dispose());tiles.delete(i)}
   for(const i of wanted)if(!tiles.has(i)){const g=build(i);tiles.set(i,g);root.add(g)}
  }
  for(const g of tiles.values()){const p=g.userData.origin;g.position.set(p.x-origin.x,0,p.z-origin.z)}
 },release(){for(const g of tiles.values()){g.removeFromParent();g.traverse(o=>o.geometry?.dispose())}tiles.clear();Object.values(materials).forEach(m=>m.dispose())}}
}
