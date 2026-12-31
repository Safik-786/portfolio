// Stylised visual beacons for the fictional game only. These red vertical
// indicators are not lasers, real aircraft signals or navigational equipment.
import * as THREE from 'three'
import {puriToOdisha} from '../odishaMapCoordinates.js'
import {AIRPORT_Y} from '../airportLayout.js'

export const PURI_TOWER_LOCAL=Object.freeze({x:-788,z:-655,ground:AIRPORT_Y,y:AIRPORT_Y+25.78*1.35})
const puri=puriToOdisha(PURI_TOWER_LOCAL)
export const GAME_AIRPORT_TOWERS=Object.freeze({
 PURI:Object.freeze({...puri,code:'PURI',name:'Puri tower'}),
 BBS:Object.freeze({x:-3800,z:-12330,ground:.16,y:39.16,code:'BBS',name:'Bhubaneswar tower'})
})
const HEIGHT=96
function light(parent,name){
 const root=new THREE.Group();root.name=name;parent.add(root)
 const coreGeo=new THREE.CylinderGeometry(.4,.4,1,8,1,true),glowGeo=new THREE.CylinderGeometry(1.55,1.55,1,8,1,true)
 const core=new THREE.MeshBasicMaterial({color:0xff343a,transparent:true,opacity:.95,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide})
 const glow=new THREE.MeshBasicMaterial({color:0xff2536,transparent:true,opacity:.19,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})
 const a=new THREE.Mesh(coreGeo,core),b=new THREE.Mesh(glowGeo,glow);a.position.y=b.position.y=.5;root.add(a,b)
 return {root,set(x,y,z,height=HEIGHT,width=1){root.position.set(x,y,z);root.scale.set(width,height,width)},release(){root.removeFromParent();coreGeo.dispose();glowGeo.dispose();core.dispose();glow.dispose()}}
}
export function makeAirportRedBeacon(parent,point){
 const b=light(parent,'Red vertical game tower marker');b.set(point.x,point.y,point.z);return b
}
// A separate original observation tower for the fictional BBI airfield.
// Uses a small number of static meshes; the red light is a game marker only.
export function makeBbiAirportTower(parent,origin){
 const p=GAME_AIRPORT_TOWERS.BBS,root=new THREE.Group();root.name='Bhubaneswar game observation tower';root.position.set(p.x-origin.x,p.ground,p.z-origin.z);parent.add(root)
 const concrete=new THREE.MeshStandardMaterial({color:0xc3c1b5,roughness:.78}),steel=new THREE.MeshStandardMaterial({color:0x343e48,roughness:.45,metalness:.5}),glass=new THREE.MeshStandardMaterial({color:0x598391,roughness:.23,metalness:.18}),red=new THREE.MeshBasicMaterial({color:0xff343a,toneMapped:false,fog:false})
 const meshes=[]
 function cone(mat,y,h,top,bottom){const g=new THREE.CylinderGeometry(top,bottom,h,12),o=new THREE.Mesh(g,mat);o.position.y=y;root.add(o);meshes.push(o);return o}
 cone(steel,.4,.8,5,5.3);cone(concrete,14,26.4,2.5,4.1);cone(concrete,28.4,2.6,5.5,2.5);cone(steel,30,.7,5.9,5.9);cone(glass,32.2,3.8,6.2,5.5);cone(concrete,34.6,1,6.7,6.7);cone(steel,36.65,3.1,.11,.2);cone(red,38.7,.6,.25,.25)
 const beacon=makeAirportRedBeacon(root,{x:0,y:p.y-p.ground,z:0})
 return {root,release(){beacon.release();root.removeFromParent();meshes.forEach(o=>o.geometry.dispose());[concrete,steel,glass,red].forEach(m=>m.dispose())}}
}
// At longer game distances, project a clearly stylised red marker in the
// same horizontal direction as the tower, within the virtual camera range.
// The physical short-distance marker stays anchored to its tower.
export function gameTowerLocatorPose(state,code,origin={x:0,z:0},range=850){
 const t=GAME_AIRPORT_TOWERS[code];if(!t||!Number.isFinite(state?.x)||!Number.isFinite(state?.z))return null
 const dx=t.x-state.x,dz=t.z-state.z,d=Math.hypot(dx,dz)
 if(d<=range)return null
 const f=range/d
 return {x:state.x+dx*f-origin.x,y:(state.y??0)+(t.y-(state.y??0))*f,z:state.z+dz*f-origin.z,height:Math.max(15,HEIGHT*f),width:Math.max(.7,3.6*f)}
}
export function createGameTowerLocator(parent){
 const b=light(parent,'Distant red game tower direction marker');b.root.visible=false
 return {root:b.root,update(state,code,origin,range=850){const p=gameTowerLocatorPose(state,code,origin,range);b.root.visible=!!p;if(p)b.set(p.x,p.y,p.z,p.height,p.width)},release:b.release}
}
