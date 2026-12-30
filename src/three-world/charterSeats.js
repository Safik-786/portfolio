// Fictional charter cabin furnishings: shared rounded upholstery, solid floor supports,
// and comfortable-looking contours without changing the existing seats or travel path.
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function addCharterSeats(body,floor){
 const material=(color,roughness=.88,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
 const cloth=material(0x40586e),edge=material(0x314456),head=material(0x64788a),
  support=material(0x3d4549,.57,.32),arm=material(0x283a46,.75)
 // Narrow trim does not need the tessellation used for large upholstery.
 const armRadius=.012,armShape=new THREE.Shape();armShape.moveTo(-.055/2+armRadius,-.065/2+armRadius);armShape.lineTo(.055/2-armRadius,-.065/2+armRadius);armShape.lineTo(.055/2-armRadius,.065/2-armRadius);armShape.lineTo(-.055/2+armRadius,.065/2-armRadius);armShape.closePath()
 const armGeometry=new THREE.ExtrudeGeometry(armShape,{depth:.36-2*armRadius,bevelEnabled:true,bevelSize:armRadius,bevelThickness:armRadius,bevelSegments:1,steps:1});armGeometry.translate(0,0,-.18+armRadius)
 const parts=[
  ['floor supports',new THREE.BoxGeometry(.065,.48,.34),support,[-.17,.17],floor+.24,.015],
  ['cushions',new RoundedBoxGeometry(.55,.16,.57,1,.055),cloth,[0],1.91,0],
  ['back shells',new RoundedBoxGeometry(.55,.60,.13,1,.055),edge,[0],2.105,-.255],
  ['back upholstery',new RoundedBoxGeometry(.47,.48,.055,1,.026),cloth,[0],2.10,-.182],
  ['headrests',new RoundedBoxGeometry(.47,.205,.12,1,.045),head,[0],2.3525,-.221],
  ['armrests',armGeometry,arm,[-.24,.24],2.063,.035],
  ['arm supports',new THREE.BoxGeometry(.04,.12,.065),support,[-.24,.24],1.995,-.11],
 ]
 const matrix=new THREE.Matrix4()
 for(const [name,geometry,mat,offsets,y,zOffset] of parts){
  const batch=new THREE.InstancedMesh(geometry,mat,26*offsets.length);batch.name='Charter seat · '+name
  let at=0
  for(const side of [-1,1])for(let row=0;row<13;row++)for(const dx of offsets){
   matrix.makeTranslation(side*.78+dx,y,-13.6+row*1.34+zOffset)
   batch.setMatrixAt(at++,matrix)
  }
  batch.computeBoundingBox();batch.computeBoundingSphere();body.add(batch)
 }
}
