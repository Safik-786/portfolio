import * as THREE from 'three'

// Game rail datum retained across every existing alignment and platform.
// The visible crown is 0.4625 m above the world rail bed datum.
export const RAIL_GAUGE=1.676
export const RAIL_CROWN_Y=.4625
export const RAIL_SLEEPER_SPACING=.72
export const RAIL_SLEEPER_Y=.265
// A faithful foot, narrow web and broad polished crown. Profile dimensions
// remain small enough that the existing wheel/platform geometry is clear.
export const RAIL_SECTION=Object.freeze([
 [-.083,.285],[-.083,.312],[-.026,.334],[-.026,.397],[-.048,.408],[-.048,.445],[-.041,RAIL_CROWN_Y],
 [.041,RAIL_CROWN_Y],[.048,.445],[.048,.408],[.026,.397],[.026,.334],[.083,.312],[.083,.285]
].map(Object.freeze))
// Profile surface uses exact shared chainage endpoints at neighboring tiles.
// Unlike overlapping rectangular pieces, the running crown is unbroken on
// curves and all faces meet with crisp head/web/foot edges.
export function sweptRailGeometry(pose,track,offset,start,end,origin={x:0,z:0},{step=4}={}){
 const rows=Math.max(1,Math.ceil((end-start)/step)),vertex=[],normal=[],idx=[],groups=[]
 const frames=Array.from({length:rows+1},(_,i)=>pose(start+(end-start)*i/rows,track))
 for(let j=0;j<RAIL_SECTION.length;j++){
  const a=RAIL_SECTION[j],b=RAIL_SECTION[(j+1)%RAIL_SECTION.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len,base=vertex.length/3,indexStart=idx.length
  for(const p of frames)for(const [u,y] of [a,b]){
   vertex.push(p.x+p.nx*(offset+u)-origin.x,y,p.z+p.nz*(offset+u)-origin.z);normal.push(nx*p.nx,ny,nx*p.nz)
  }
  for(let i=0;i<rows;i++){const k=base+i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}
  groups.push({start:indexStart,count:idx.length-indexStart,materialIndex:j===6?1:0})
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertex,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3))
 // Reorder the indices so the complete rail crown is one material batch,
 // and the full steel I-section is one second batch (not fourteen draws).
 const sides=[],head=[];for(const g of groups)(g.materialIndex===1?head:sides).push(...idx.slice(g.start,g.start+g.count))
 geo.setIndex([...sides,...head]);geo.addGroup(0,sides.length,0);geo.addGroup(sides.length,head.length,1);geo.computeBoundingBox();geo.computeBoundingSphere()
 return geo
}
export function addSweptRail(root,pose,track,side,start,end,origin,steel,shine,options){
 const rail=new THREE.Mesh(sweptRailGeometry(pose,track,side*RAIL_GAUGE/2,start,end,origin,options),[steel,shine]);rail.name='Continuous profiled broad-gauge rail · foot web polished crown';root.add(rail);return rail
}
// Two sloped concrete end shoulders and a solid flat rail seat. Inexpensive
// 16-vertex prism shares one draw call for all sleepers in a tile.
export function makeSleeperGeometry(){
 // Tapered concrete prism with beveled upper footprint: eight vertices,
 // twelve triangles, the same triangle budget as the previous box.
 const vertices=[-1.325,-.08,-.12,1.325,-.08,-.12,1.325,-.08,.12,-1.325,-.08,.12,-1.23,.08,-.095,1.23,.08,-.095,1.23,.08,.095,-1.23,.08,.095]
 const idx=[0,1,2,0,2,3,4,7,6,4,6,5,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]

 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();return geo
}
// One merged, low-poly rail fastening assembly per sleeper. Steel seats and
// elastic clips sit below the running crown; far tiles can hide this layer.
export function makeRailFastenerGeometry(){
 const vertices=[],idx=[]
 function plate(x,y,z,w,d){const i=vertices.length/3;vertices.push(x-w/2,y,z-d/2,x-w/2,y,z+d/2,x+w/2,y,z+d/2,x+w/2,y,z-d/2);idx.push(i,i+1,i+2,i,i+2,i+3)}
 function clip(x,z){const i=vertices.length/3;vertices.push(x-.034,.298,z-.042,x-.034,.298,z+.042,x+.034,.298,z+.042,x+.034,.298,z-.042,x,.342,z);idx.push(i,i+1,i+4,i+1,i+2,i+4,i+2,i+3,i+4,i+3,i,i+4)}
 for(const side of [-1,1]){const x=side*RAIL_GAUGE/2;plate(x,.286,0,.25,.21);for(const q of [-1,1])clip(x+q*.112,0)}

 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals();return geo
}
// Merge every running track in one tile into exactly two materials/draws.
// This removes the per-rail box-instance batches while keeping continuous
// profiles and exact seam coordinates on the floating-origin corridor.
export function addRailRuns(root,pose,runs,origin,steel,shine,options){
 const pos=[],norm=[],side=[],head=[];let base=0
 for(const {track,side:sign,start,end,offset=sign*RAIL_GAUGE/2} of runs){
  const g=sweptRailGeometry(pose,track,offset,start,end,origin,options),p=g.getAttribute('position'),n=g.getAttribute('normal')
  pos.push(...p.array);norm.push(...n.array)
  for(const group of g.groups){const list=group.materialIndex===1?head:side;for(let i=group.start;i<group.start+group.count;i++)list.push(g.index.getX(i)+base)}
  base+=p.count;g.dispose()
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));geo.setIndex([...side,...head]);geo.addGroup(0,side.length,0);geo.addGroup(side.length,head.length,1);geo.computeBoundingSphere()
 const mesh=new THREE.Mesh(geo,[steel,shine]);mesh.name='Continuous profiled broad-gauge rail set';root.add(mesh);return mesh
}

export function addRailSet(root,pose,tracks,start,end,origin,steel,shine,options){return addRailRuns(root,pose,tracks.flatMap(track=>[-1,1].map(side=>({track,side,start,end}))),origin,steel,shine,options)}
