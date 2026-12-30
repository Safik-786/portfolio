import * as THREE from 'three'

// Decorative aircraft model geometry only. The fictional sightseeing jet's
// original envelope, flight physics, passenger access and collisions remain
// unchanged. No propulsion simulation is introduced.
export function addCharterNacelles(body,navy){
 const segments=32,metal=new THREE.MeshStandardMaterial({color:0xb2b8ba,roughness:.36,metalness:.65}),inner=new THREE.MeshStandardMaterial({color:0x202a30,roughness:.80,metalness:.18}),fan=new THREE.MeshStandardMaterial({color:0x64717a,roughness:.48,metalness:.38})
 const coords=[-3.1,3.1],dummy=new THREE.Object3D()
 function pair(geometry,material,name,z=-3.9,y=.57){
  const m=new THREE.InstancedMesh(geometry,material,2);m.name=name
  coords.forEach((x,i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)})
  m.computeBoundingSphere();body.add(m);return m
 }
 function lathe(points){const g=new THREE.LatheGeometry(points.map(([r,z])=>new THREE.Vector2(r,z)),segments);g.rotateX(Math.PI/2);return g}
 // A closed rounded outer casing with a gently rolled front rim and a
 // recessed dark liner. Joined ring boundaries lie on the original cylinder
 // envelope; its forward and rear surfaces are no longer opaque flat caps.
 pair(lathe([[.36,-1.1],[.43,-1.06],[.475,-.83],[.48,-.63],[.468,-.20],[.448,.48],[.43,.94]]),navy,'Charter · shaped navy nacelle casing')
 pair(lathe([[.43,.94],[.428,1.035],[.415,1.085],[.395,1.10],[.354,1.10],[.332,1.07],[.322,1.02]]),metal,'Charter · rounded polished intake rim')
 const lining=lathe([[.322,1.02],[.309,.94],[.288,.74],[.284,.52]])
 pair(lining,inner,'Charter · recessed dark intake liner')
 pair(lathe([[.25,-.90],[.25,-1.022],[.27,-1.10],[.36,-1.10]]),metal,'Charter · recessed rear rim')
 // Flat dark decorative backing set well inside the lip; the visible blade
 // motif is purely visual and is deliberately static.
 const disk=new THREE.CircleGeometry(.286,32)
 pair(disk,inner,'Charter · recessed intake backing',-3.9+.52)
 const v=[],idx=[]
 for(let i=0;i<12;i++){
  const a=i*Math.PI*2/12,c=Math.cos(a),s=Math.sin(a),o=v.length/3
  for(const [x,y] of [[.055,-.022],[.265,-.052],[.28,.003],[.10,.032]])v.push(c*x-s*y,s*x+c*y,0)
  idx.push(o,o+1,o+2,o,o+2,o+3)
 }
 const motif=new THREE.BufferGeometry();motif.setAttribute('position',new THREE.Float32BufferAttribute(v,3));motif.setIndex(idx);motif.computeVertexNormals()
 pair(motif,fan,'Charter · decorative recessed fan face',-3.9+.535)
 const spinner=new THREE.SphereGeometry(.070,16,8);spinner.scale(1,1,1.25)
 pair(spinner,metal,'Charter · rounded intake centre cap',-3.9+.57)
 const rear=new THREE.CircleGeometry(.252,32);rear.rotateY(Math.PI)
 pair(rear,inner,'Charter · recessed exhaust backing',-3.9-.88)
 const pylon=new THREE.BoxGeometry(.26,.20,.82)
 pair(pylon,navy,'Charter · grounded-looking wing mount',-4.15,1.055)
}
