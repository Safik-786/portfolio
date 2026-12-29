import * as THREE from 'three'

// Exterior public viewing platform and visitor amenities. The OSM marker
// fixes the viewpoint location; the platform dimensions and stair form are
// authored for the simulation, not an architectural survey.
export const VIEW_PLATFORM_HEIGHT=6.8
export const VIEW_PLATFORM_STEPS=43
export function platformLayout(view,angle){
 const sin=Math.sin(angle),cos=Math.cos(angle),toWorld=(x,z)=>({x:view.x+cos*x+sin*z,z:view.z-sin*x+cos*z}),toLocal=(x,z)=>({x:(x-view.x)*cos-(z-view.z)*sin,z:(x-view.x)*sin+(z-view.z)*cos})
 const platform={minX:-6.0,maxX:6.0,minZ:-3.5,maxZ:3.5}
 const stair={minX:-6.0-VIEW_PLATFORM_STEPS*.31,maxX:-6.0,minZ:-1.8,maxZ:1.8}
 const landing={minX:stair.minX-3,maxX:stair.minX+.16,minZ:stair.minZ-1,maxZ:stair.maxZ+1}
 const height=(x,z)=>{const p=toLocal(x,z);if(p.x>=platform.minX&&p.x<=platform.maxX&&Math.abs(p.z)<=platform.maxZ)return VIEW_PLATFORM_HEIGHT+.08
  if(p.x>=stair.minX&&p.x<stair.maxX&&Math.abs(p.z)<=stair.maxZ)return Math.floor((p.x-stair.minX)/(.31)+1e-7)*VIEW_PLATFORM_HEIGHT/VIEW_PLATFORM_STEPS+.08
  return .08}
 const rect=(p,r,b)=>p.x>=b.minX+r&&p.x<=b.maxX-r&&p.z>=b.minZ+r&&p.z<=b.maxZ-r
 const walkable=(x,z,r=.25)=>{const p=toLocal(x,z);return rect(p,r,platform)||rect(p,r,landing)||p.x>=stair.minX-r&&p.x<=platform.minX+r&&Math.abs(p.z)<stair.maxZ-r||p.x>=stair.minX-.5&&p.x<=stair.minX+r&&Math.abs(p.z)<=landing.maxZ-r}
 return {view,angle,toWorld,toLocal,platform,stair,landing,height,walkable,bottom:toWorld(stair.minX-1.5,0)}
}
export function buildLingarajPublicPlatform(parent,layout,origin){
 const root=new THREE.Group();root.name='Public exterior Lingaraj viewing platform';root.position.set(layout.view.x-origin.x,0,layout.view.z-origin.z);root.rotation.y=layout.angle;parent.add(root)
 const stone=new THREE.MeshStandardMaterial({color:0xb7a38a,roughness:.85}),cream=new THREE.MeshStandardMaterial({color:0xd0c1aa,roughness:.86}),rail=new THREE.MeshStandardMaterial({color:0x8e9490,metalness:.5,roughness:.45}),dark=new THREE.MeshStandardMaterial({color:0x4c4a42,roughness:.85})
 const cube=new THREE.BoxGeometry()
 const box=(m,x,y,z,w,h,d,name)=>{const mesh=new THREE.Mesh(cube,m);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(w,h,d);root.add(mesh);return mesh}
 const {platform:p,stair:s,landing:l}=layout,h=VIEW_PLATFORM_HEIGHT
 box(stone,0,h/2,-.1,p.maxX-p.minX,h,p.maxZ-p.minZ,'Solid raised viewpoint base')
 box(cream,0,h+.04,0,p.maxX-p.minX,.08,p.maxZ-p.minZ,'Stone viewpoint surface')
 box(cream,(l.minX+l.maxX)/2,.04,0,l.maxX-l.minX,.08,l.maxZ-l.minZ,'Stair base landing')
 for(let i=0;i<VIEW_PLATFORM_STEPS;i++){
  const hh=i*h/VIEW_PLATFORM_STEPS+.08;box(stone,s.minX+(i+.5)*.31,hh/2,0,.313,hh,s.maxZ-s.minZ,'Walkable staircase stone tread')
 }
 function edge(x1,z1,x2,z2,y1,y2){
  const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),delta=b.clone().sub(a),o=box(rail,0,0,0,.075,delta.length(),.075,'Connected steel safety railing')
  o.position.copy(a.add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize())
 }
 for(const side of [-1,1]){
  for(let i=0;i<=VIEW_PLATFORM_STEPS;i+=4){const x=s.minX+i*.31,y=i*h/VIEW_PLATFORM_STEPS+.08;box(rail,x,y+.48,side*1.86,.09,.96,.09,'Anchored stair rail post')}
  edge(s.minX,side*1.86,s.maxX,side*1.86,1,h+1)
  for(let x=p.minX;x<=p.maxX;x+=2)box(rail,x,h+.53,side*3.43,.11,1.06,.11,'Anchored viewpoint rail post')
  edge(p.minX,side*3.43,p.maxX,side*3.43,h+1,h+1)
  edge(p.minX,side*3.43,p.maxX,side*3.43,h+.50,h+.50)
 }
 for(const z of [-2.5,0,2.5])box(rail,p.maxX-.05,h+.53,z,.11,1.06,.11,'Viewing platform end rail post')
 edge(p.maxX-.05,p.minZ,p.maxX-.05,p.maxZ,h+1,h+1)
 edge(p.maxX-.05,p.minZ,p.maxX-.05,p.maxZ,h+.5,h+.5)
 for(const side of [-1,1])edge(p.minX,side*1.86,p.minX,side*3.43,h+1,h+1)
 box(dark,2,h+.45,-2.55,2.0,.13,.48,'Public visitor bench seat')
 for(const x of [1.3,2.7])box(rail,x,h+.22,-2.55,.12,.44,.37,'Bench pedestal')
 return {root,release(){root.removeFromParent();cube.dispose();[stone,cream,rail,dark].forEach(m=>m.dispose())}}
}
