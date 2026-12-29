import * as THREE from 'three'
import {METRO_LENGTH,metroPoint,wrapMetroDistance,METRO_STATIONS} from './metroLayout.js'
export const DRIVER_BAY_OFFSET=-10.8
const tower=METRO_STATIONS[0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const DRIVER_BOARD_POINT=Object.freeze({x:tower.x+DRIVER_BAY_OFFSET+2.24,z:tower.z-6,y:tower.y})
export const DRIVER_BAY_PARTS=Object.freeze([
 {id:'island-extension',x0:-36.65,x1:-34.35,z0:45.5,z1:47.6,y0:0,y1:0},
 {id:'island-ramp',x0:-36.65,x1:-34.35,z0:47.6,z1:59.2,y0:0,y1:5.65},
 {id:'crossing',x0:-47.0,x1:-34.35,z0:59.2,z1:61.5,y0:5.65,y1:5.65},
 {id:'bay-ramp',x0:-47.0,x1:-44.7,z0:47.6,z1:59.2,y0:0,y1:5.65},
 {id:'bay-platform',x0:-49.24,x1:-44.7,z0:-16,z1:47.6,y0:0,y1:0},
])
export function driverBayHeight(x,z){
 let h=null;for(const q of DRIVER_BAY_PARTS)if(x>=q.x0-1e-6&&x<=q.x1+1e-6&&z>=q.z0-1e-6&&z<=q.z1+1e-6)h=Math.max(h??-Infinity,q.y0+(q.y1-q.y0)*(z-q.z0)/(q.z1-q.z0));return h
}
export function driverBayBarrier(x,z,r=.25){
 // A connected footprint test provides the physical edge barrier; no
 // walkable route is ever added at grade across either running track.
 if(driverBayHeight(x,z)==null)return false
 for(let i=0;i<12;i++){const a=i*Math.PI/6,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(driverBayHeight(xx,zz)==null&&!(xx>=-38.44&&xx<=-32.52&&zz>=-16&&zz<=48))return true}
 return false
}
export function driverBayOffset(distance){
 const d=wrapMetroDistance(distance),a=Math.min(d,METRO_LENGTH-d),u=clamp((a-37)/78,0,1);return DRIVER_BAY_OFFSET*(1-u*u*(3-2*u))
}
export function metroDriverPoint(distance){
 const p=metroPoint(distance,driverBayOffset(distance)),a=metroPoint(distance-.5,driverBayOffset(distance-.5)),b=metroPoint(distance+.5,driverBayOffset(distance+.5))
 return {...p,heading:Math.atan2(b.x-a.x,b.z-a.z),pitch:Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))}
}
export function makeDriverBay(parent,heightAt){
 const root=new THREE.Group();root.name='Saffix Tower dedicated driver train siding and grade-separated pedestrian bridge';parent.add(root)
 const mat=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...opts}),stone=mat(0xd2d0c8),steel=mat(0xa6b3b9,{metalness:.7}),dark=mat(0x48575e),concrete=mat(0xb1b4ac),gold=mat(0xd4b680),cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,24)
 const box=(m,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(cube,m);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o}
 function beam(m,a,b,w,h,name){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),o=box(m,0,0,0,w,h,v.length(),name);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v.normalize());return o}
 for(let d=-115;d<115;d+=2){
  const a=metroDriverPoint(d),b=metroDriverPoint(d+2);if(Math.abs(driverBayOffset(d))<2.2)continue
  beam(concrete,[a.x,a.y-.43,a.z],[b.x,b.y-.43,b.z],3.3,.53,'Grounded driver bay viaduct')
  for(const s of [-1,1])beam(steel,[a.x+Math.cos(a.heading)*s*.95,a.y+.03,a.z-Math.sin(a.heading)*s*.95],[b.x+Math.cos(b.heading)*s*.95,b.y+.03,b.z-Math.sin(b.heading)*s*.95],.075,.11,'Siding steel rail')
 }
 for(const d of [-74,-32,28,76]){const p=metroDriverPoint(d),g=heightAt(p.x,p.z),h=Math.max(1,p.y-.65-g),o=new THREE.Mesh(cyl,concrete);o.name='Rounded thick driver siding support';o.position.set(p.x,g+h/2,p.z);o.scale.set(1.15,h,1.15);root.add(o)}
 for(const q of DRIVER_BAY_PARTS){const x=(q.x0+q.x1)/2;beam(stone,[x,tower.y+q.y0-.16,q.z0],[x,tower.y+q.y1-.16,q.z1],q.x1-q.x0,.32,'Continuous drive bay pedestrian ramp')
  // Rail outside edges, leaving connected ends open and platform entry
  // to the designated parked driver train clear.
  for(const xx of [q.x0,q.x1]){if(q.id==='bay-platform'&&xx===q.x0)continue;if(q.id==='crossing')continue
   for(const h of [.3,1.05])beam(steel,[xx,tower.y+q.y0+h,q.z0],[xx,tower.y+q.y1+h,q.z1],.09,.08,'Anchored bridge safety railing')
   for(let i=0;i<=Math.ceil((q.z1-q.z0)/2);i++){const u=i/Math.ceil((q.z1-q.z0)/2);box(steel,xx,tower.y+q.y0+(q.y1-q.y0)*u+.53,q.z0+(q.z1-q.z0)*u,.10,1.06,.10,'Bridge rail post')}
  }
 }
 beam(steel,[-44.7,tower.y+6.70,59.2],[-36.65,tower.y+6.70,59.2],.09,.09,'Cross-track inner rail with ramp openings');beam(steel,[-47,tower.y+6.70,61.5],[-34.35,tower.y+6.70,61.5],.09,.09,'Cross-track outer landing rail')
 box(gold,-49.08,tower.y+.015,16,.18,.03,64,'Driver bay tactile edge');for(const [a,b] of [[-16,8.9],[11.1,47.6]]){box(steel,-49.18,tower.y+.56,(a+b)/2,.09,1.12,b-a,'Private bay safety barrier with door gap')}
 // Roof over stationary bay, with grounded continuous support columns.
 box(dark,-47.0,tower.y+4.65,16,5.5,.20,64,'Driver bay steel canopy')
 for(const z of [-13,-1,11,23,35,46])box(steel,-44.85,tower.y+2.3,z,.18,4.6,.20,'Connected driver bay canopy post')
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=600;c.height=120;const ctx=c.getContext('2d');ctx.fillStyle='#15392e';ctx.fillRect(0,0,600,120);ctx.fillStyle='#f8e7c9';ctx.font='bold 40px Arial';ctx.textAlign='center';ctx.fillText('DRIVE METRO · SAFFIX TOWER',300,70,590);const tex=new THREE.CanvasTexture(c),sign=new THREE.Mesh(new THREE.PlaneGeometry(5.8,1.0),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));sign.position.set(-47,tower.y+3.8,43);root.add(sign)}
 return {root}
}
