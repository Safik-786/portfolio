import * as THREE from 'three'

// Interior architectural finish, not an additional traversable space or a new
// lighting system. All pieces stay inside the original fictional hull.
export function addCharterCabinFinish(body,floor){
 const lining=new THREE.MeshStandardMaterial({color:0xd1d0c9,roughness:.86,side:THREE.DoubleSide})
 const panel=new THREE.MeshStandardMaterial({color:0xa5a9a8,roughness:.77})
 const strip=new THREE.MeshStandardMaterial({color:0xece7d7,emissive:0xffe8ca,emissiveIntensity:.34,roughness:.52})
 // Clip a 24-sided cross-section at the existing floor and use a thin,
 // closed extrusion. The partition never enters the side boarding opening.
 function partition(radius,z){
  const points=[];for(let i=0;i<24;i++){
   const a=i*Math.PI/12;points.push(new THREE.Vector2(Math.cos(a)*radius,2.25+Math.sin(a)*radius))
  }
  const clipped=[]
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],inside=a.y>=floor,other=b.y>=floor
   if(inside)clipped.push(a)
   if(inside!==other)clipped.push(new THREE.Vector2(a.x+(b.x-a.x)*(floor-a.y)/(b.y-a.y),floor))
  }
  const shape=new THREE.Shape(clipped),geometry=new THREE.ExtrudeGeometry(shape,{depth:.04,bevelEnabled:false,steps:1});geometry.translate(0,0,z-.02)
  return geometry
 }
 for(const [radius,z] of [[1.296,-14.16],[1.245,6.02]]){
  const m=new THREE.Mesh(partition(radius,z),lining);m.name='Charter cabin · solid end partition';body.add(m)
 }
 // Flush decorative interior finish at each end; does not imply another door.
 const inset=new THREE.InstancedMesh(new THREE.BoxGeometry(.69,1.62,.025),panel,2)
 inset.name='Charter cabin · contrasting bulkhead insert'
 const matrix=new THREE.Matrix4()
 for(const [i,z] of [-14.125,5.985].entries())inset.setMatrixAt(i,matrix.makeTranslation(0,2.17,z))
 inset.computeBoundingSphere();body.add(inset)
 // A narrow overhead spine follows the original constant-radius main cabin.
 // It sits above the seating and camera, and stops before the boarding area.
 const r=1.37,cornerX=r*Math.sin(Math.PI/12),cornerY=2.25+r*Math.cos(Math.PI/12),edgeY=cornerY+(.53-cornerX)/(r*.5-cornerX)*(2.25+r*Math.cos(Math.PI/6)-cornerY)
 const profile=new THREE.Shape([new THREE.Vector2(-.53,3.4225),new THREE.Vector2(.53,3.4225),new THREE.Vector2(.53,edgeY-.006),new THREE.Vector2(cornerX,cornerY-.006),new THREE.Vector2(0,3.614),new THREE.Vector2(-cornerX,cornerY-.006),new THREE.Vector2(-.53,edgeY-.006)])
 const panelGeo=new THREE.ExtrudeGeometry(profile,{depth:17.7,bevelEnabled:false,steps:1});panelGeo.translate(0,0,-13.9)
 const spine=new THREE.Mesh(panelGeo,lining);spine.name='Charter cabin · overhead liner';body.add(spine)
 const lights=new THREE.InstancedMesh(new THREE.BoxGeometry(.077,.018,17.62),strip,2);lights.name='Charter cabin · warm overhead channels'
 for(const [i,x] of [-.37,.37].entries())lights.setMatrixAt(i,matrix.makeTranslation(x,3.414,-5.05))
 lights.computeBoundingSphere();body.add(lights)
}
