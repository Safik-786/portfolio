import * as THREE from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

// Identical footprints to the original cave courtyard and projecting apron.
// The two rectangles meet at the courtyard edge without overlapping area.
export function caveDeckRects(L) {
 const {minX,maxX,minZ,maxZ}=L.courtyard
 return [
  {minX,maxX,minZ,maxZ},
  {minX:-L.w/2-2.5,maxX:L.w/2+2.5,minZ:maxZ,maxZ:maxZ+4},
 ]
}

// One closed slab instead of two boxes with coincident top faces.
export function buildCaveDeckGeometry(L) {
 const [a,b]=caveDeckRects(L)
 const shape=new THREE.Shape()
 const outline=[[a.minX,a.minZ],[a.maxX,a.minZ],[a.maxX,a.maxZ],[b.maxX,b.minZ],
  [b.maxX,b.maxZ],[b.minX,b.maxZ],[b.minX,b.minZ],[a.minX,a.maxZ]]
 outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath()
 const raw=new THREE.ExtrudeGeometry(shape,{depth:.24,steps:1,bevelEnabled:false,curveSegments:1})
 raw.rotateX(-Math.PI/2);raw.translate(0,-.20,0)
 const indexed=mergeVertices(raw);raw.dispose()
 return indexed
}

const insideEpsilon=1e-7
function half(poly,distance,inside) {
 const out=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b)
  const ia=inside?da>=-insideEpsilon:da< -insideEpsilon,ib=inside?db>=-insideEpsilon:db< -insideEpsilon
  if(ia)out.push(a)
  if(ia!==ib){
   const t=THREE.MathUtils.clamp(da/(da-db),0,1)
   out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
  }
 }
 return out.length>=3?out:[]
}
// Difference of a convex polygon and an axis-aligned rectangle in a
// cave's local frame. Each outside piece is emitted once, so no new
// coplanar overlap; every new vertex interpolates the original 3D face.
function subtractRect(poly,L,r) {
 const local=poly.map(p=>L.toLocal(p.x,p.z))
 if(local.every(p=>p.x<r.minX-insideEpsilon)||local.every(p=>p.x>r.maxX+insideEpsilon)||
    local.every(p=>p.z<r.minZ-insideEpsilon)||local.every(p=>p.z>r.maxZ+insideEpsilon))return [poly]
 const sides=[p=>L.toLocal(p.x,p.z).x-r.minX,p=>r.maxX-L.toLocal(p.x,p.z).x,
  p=>L.toLocal(p.x,p.z).z-r.minZ,p=>r.maxZ-L.toLocal(p.x,p.z).z]
 let remaining=poly
 const outside=[]
 for(const distance of sides){
  const piece=half(remaining,distance,false);if(piece.length)outside.push(piece)
  remaining=half(remaining,distance,true);if(!remaining.length)break
 }
 return outside
}

export function clipTrailAtCaveDecks(poly,layouts) {
 let pieces=[poly]
 for(const layout of layouts)for(const rect of caveDeckRects(layout)){
  pieces=pieces.flatMap(p=>subtractRect(p,layout,rect))
  if(!pieces.length)return pieces
 }
 return pieces
}
