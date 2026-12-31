// Fictional game waypoint only. This is a direct visual marker toward the
// playable airport, not an operational flight path or navigation system.
import * as THREE from 'three'
import {REGIONAL_AIRFIELDS,PURI_REGIONAL_CHARTER_HOME} from './regionalFlight.js'
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function gameFlightTarget(state){
 const airport=REGIONAL_AIRFIELDS[state?.to]
 if(!airport||!Number.isFinite(state?.x)||!Number.isFinite(state?.z))return null
 const home=airport.id==='PURI'&&state.mode==='passenger'?PURI_REGIONAL_CHARTER_HOME:airport.home
 const x=home.x,z=home.z,dx=x-state.x,dz=z-state.z,distance=Math.hypot(dx,dz),bearing=Math.atan2(dx,dz),relative=angle(bearing-(state.heading??0))
 return {code:airport.id,name:airport.name,arrivalRunwayId:airport.runways.find(r=>r.id===state.arrivalRunwayId)?.id??null,x,z,y:airport.ground+36,distance:Math.round(distance),relativeDegrees:Math.round(relative*180/Math.PI),arrived:state.stage==='arrived'&&distance<9}
}
// The world uses a floating origin. Clamp only the apparent marker depth
// so it stays visible inside the game's camera draw range; its direction
// remains collinear with the exact real game airport coordinate.
export function gameFlightBeaconPose(state,target,origin={x:0,z:0},maxRange=720){
 if(!target||target.arrived)return null
 const dx=target.x-state.x,dz=target.z-state.z,d=Math.hypot(dx,dz)
 if(d<12)return null
 const range=Math.min(d,maxRange),f=range/d
 return {x:state.x+dx*f-origin.x,z:state.z+dz*f-origin.z,y:state.y+(target.y-state.y)*f,scale:Math.max(2,range*.062)}
}
function beaconTexture(){
 const n=96,rgba=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+0.5-n/2)/(n/2),y=(j+0.5-n/2)/(n/2),d=Math.abs(x)+Math.abs(y),r=Math.hypot(x,y),k=(j*n+i)*4
  let color=[0,0,0,0]
  if(d<=.96){color=d>.88?[240,248,255,255]:d>.74?[36,124,245,255]:d>.62?[139,201,255,248]:[19,97,219,188]}
  if(r<.17)color=[248,251,255,255]
  rgba.set(color,k)
 }
 const t=new THREE.DataTexture(rgba,n,n,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t
}
export function createGameFlightBeacon(parent){
 const texture=beaconTexture(),material=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,fog:false,toneMapped:false}),sprite=new THREE.Sprite(material)
 sprite.name='Blue game destination waypoint';sprite.visible=false;sprite.renderOrder=40;parent.add(sprite)
 let disposed=false
 return {sprite,update(state,origin,enabled=true){if(disposed)return;const pose=enabled?gameFlightBeaconPose(state,gameFlightTarget(state),origin):null;sprite.visible=!!pose;if(pose){sprite.position.set(pose.x,pose.y,pose.z);sprite.scale.setScalar(pose.scale)}},release(){if(disposed)return;disposed=true;sprite.removeFromParent();material.dispose();texture.dispose()}}
}
