import * as THREE from 'three'
import {ROOF_RECTS,ROOF_EDGES,HELIPAD} from './roofLayout.js'
import {ROOF_HEIGHT,CALL_MARKER} from './towerJourney.js'
export function makeRoofDeck(parent){
 const root=new THREE.Group();root.name='Panoramic rooftop terrace';root.position.y=ROOF_HEIGHT;parent.add(root)
 const mat=(color,more={})=>new THREE.MeshStandardMaterial({color,roughness:.83,...more})
 const slab=mat(0xbbbbb2),stone=mat(0xc6c7bf),trim=mat(0x777f7a),metal=mat(0x5c5146,{metalness:.94,roughness:.24}),glass=new THREE.MeshPhysicalMaterial({color:0xc4e3ed,transparent:true,opacity:.17,roughness:.10,metalness:.12,depthWrite:false,side:THREE.DoubleSide}),asphalt=mat(0x414b4d),white=new THREE.MeshBasicMaterial({color:0xf9f4e4}),green=new THREE.MeshBasicMaterial({color:0x9df7aa}),amber=new THREE.MeshBasicMaterial({color:0xffd78b})
 const cube=new THREE.BoxGeometry(),box=(m,x,y,z,w,h,d)=>{const o=new THREE.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o}
 for(const r of ROOF_RECTS){const w=r.x1-r.x0,d=r.z1-r.z0,x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2;box(slab,x,-.20,z,w,.40,d);box(stone,x,-.02,z,w,.04,d)
  for(let xx=r.x0+2;xx<r.x1-.15;xx+=2)box(trim,xx,.002,z,.012,.006,d-.05)
  for(let zz=r.z0+2;zz<r.z1-.15;zz+=2)box(trim,x,.003,zz,w-.05,.006,.012)
 }
 for(const [ax,az,bx,bz] of ROOF_EDGES){
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(len/2.10)),alongX=Math.abs(dx)>0
  if(len<.02)continue
  const x=(ax+bx)/2,z=(az+bz)/2
  const curb=box(trim,x,.075,z,alongX?len:.19,.15,alongX?.19:len);curb.name='Roof perimeter kerb'
  const hand=box(metal,x,1.24,z,alongX?len:.105,.093,alongX?.105:len);hand.name='Continuous safety handrail'
  box(metal,x,.21,z,alongX?len:.065,.06,alongX?.065:len)
  for(let i=0;i<=steps;i++){const t=i/steps;box(metal,ax+dx*t,.69,az+dz*t,.071,1.14,.071)}
  for(let i=0;i<steps;i++){const t=(i+.5)/steps,pan=box(glass,ax+dx*t,.72,az+dz*t,alongX?len/steps-.08:.035,.97,alongX?.035:len/steps-.08);pan.name='Clear rooftop balustrade'}
 }
 // Roof lift lobby, existing cabin and three landing doors remain aligned.
 for(const side of [-1,1]){box(metal,side*2.52,1.70,36.01,.20,3.40,.28);box(glass,side*3.2,1.70,35.94,1.16,3.40,.09)}
 box(metal,0,3.42,36.0,5.28,.18,.38)
 const canopy=box(slab,0,3.53,36.8,5.55,.18,2.00);canopy.name='Rooftop lift canopy'
 const signCanvas=document.createElement('canvas');signCanvas.width=768;signCanvas.height=128
 const ctx=signCanvas.getContext('2d');ctx.fillStyle='#122a24';ctx.fillRect(0,0,768,128);ctx.fillStyle='#f2e2c2';ctx.font='bold 47px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 37px Arial';ctx.fillText('ROOFTOP / METRO + HELIPAD',384,64)
 const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.8,.58),new THREE.MeshBasicMaterial({map:signTexture}));sign.position.set(0,3.22,35.65);sign.rotation.y=Math.PI;root.add(sign)
 const marker=new THREE.Mesh(new THREE.RingGeometry(CALL_MARKER.radius*.83,CALL_MARKER.radius,60),new THREE.MeshBasicMaterial({color:0xf6cc85,side:THREE.DoubleSide,transparent:true,opacity:.88}));marker.rotation.x=-Math.PI/2;marker.position.set(CALL_MARKER.x,.022,CALL_MARKER.z);root.add(marker)
 const pad=new THREE.Mesh(new THREE.CylinderGeometry(HELIPAD.radius,HELIPAD.radius,.09,96),asphalt);pad.name='Rooftop landing pad';pad.position.set(HELIPAD.x,.045,HELIPAD.z);root.add(pad)
 const ring=new THREE.Mesh(new THREE.RingGeometry(HELIPAD.radius-.24,HELIPAD.radius-.12,96),white);ring.rotation.x=-Math.PI/2;ring.position.set(HELIPAD.x,.105,HELIPAD.z);root.add(ring)
 for(const sx of [-1,1])box(white,HELIPAD.x+sx*1.28,.112,HELIPAD.z,.42,.018,3.05)
 box(white,HELIPAD.x,.112,HELIPAD.z,2.94,.018,.39)
 for(let i=0;i<16;i++){const a=i*Math.PI/8,x=HELIPAD.x+Math.cos(a)*(HELIPAD.radius-.40),z=HELIPAD.z+Math.sin(a)*(HELIPAD.radius-.40);box(green,x,.107,z,.13,.026,.13)}
 // Marked pedestrian route connects the lift to the landing pad, without barriers.
 for(let z=33;z>17;z-=1.6)for(const side of [-1,1])box(amber,side*.88,.012,z,.045,.010,.76)
 for(let x=1;x<HELIPAD.x-HELIPAD.radius-1;x+=1.6)for(const side of [-1,1])box(amber,x,.013,16+side*.88,.76,.010,.045)
 root.visible=true
 return {root,marker}
}
