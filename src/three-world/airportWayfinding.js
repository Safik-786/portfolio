import * as THREE from 'three'
import {findGroundRoute} from './groundPath.js'
import {AIRPORT_Y} from './airportLayout.js'
import {GATE,CLAIM,STAIR_BOTTOM,BOARD_POINT,SHUTTLE_PICKUP,PILOT_GATE} from './puriPassengerFlight.js'
import {pilotStairBottom,pilotThreshold,pilotStairSurface} from './privateJetBoarding.js'
import {pilotGuideVia} from './pilotAccessLayout.js'
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const point=p=>[p.x,p.z]
export function airportWaypoint({zone,intent,charter,shuttle,pilot,flight,player}){
 if(zone!=='airport'||!intent)return null
 if(intent==='pilot'&&pilot.card){
  if(!pilot.verified)return {id:'pilot-scan',point:PILOT_GATE,label:'Pilot ID scanner',radius:1.6,via:pilotGuideVia(player,false,flight)}
  const bottom=pilotStairBottom(flight),top=pilotThreshold(flight)
  const stairs=pilotStairSurface(flight,player.x,player.z)
  return stairs!==null||distance(point(player),bottom)<1.3?{id:'pilot-board',point:top,label:'Private jet door',radius:.36}:{id:'pilot-stairs',point:bottom,label:'Private jet stairs',radius:.65,via:pilotGuideVia(player,true,flight)}
 }
 if(intent==='passenger'&&charter.ticket){
  if(charter.phase==='claim')return player.y>AIRPORT_Y+.24?{id:'passenger-exit-stairs',point:STAIR_BOTTOM,label:'Descend aircraft stairs',radius:.4}:{id:'claim',point:CLAIM,label:'Baggage claim',radius:1.6}
  if(!charter.scanned)return {id:'passenger-scan',point:GATE,label:'Gate A ticket scanner',radius:1.6}
  if(shuttle.phase==='waiting')return {id:'shuttle',point:SHUTTLE_PICKUP,label:'Airport transfer shuttle',radius:1.6}
  if(charter.phase==='waiting')return distance(point(player),STAIR_BOTTOM)<1.4||player.y>AIRPORT_Y+.2?{id:'passenger-board',point:BOARD_POINT,label:'Aircraft door',radius:.5}:{id:'passenger-stairs',point:STAIR_BOTTOM,label:'Aircraft stairs',radius:.65}
 }
 return null
}
function arrowShape(scale=1){
 const shape=new THREE.Shape()
 for(const [i,[x,z]] of [[-.27,-.63],[-.27,.12],[-.59,.12],[0,.83],[.59,.12],[.27,.12],[.27,-.63]].entries()){if(i===0)shape.moveTo(x*scale,z*scale);else shape.lineTo(x*scale,z*scale)}
 shape.closePath();return new THREE.ShapeGeometry(shape)
}
const segmentDistance=(p,a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],f=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return distance(p,[a[0]+x*f,a[1]+z*f])}
// A single world-space arrow plus a destination ring. Calculate only when
// the next step changes, or the visitor actually leaves the planned path.
export function createAirportWayfinding(scene,walkable,heightAt,{routeStep=.8,probe=.20}={}){
 const root=new THREE.Group();root.name='Airport live wayfinding';scene.add(root);root.visible=false
 const white=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,depthWrite:false}),blue=new THREE.MeshBasicMaterial({color:0x2677ea,side:THREE.DoubleSide,depthWrite:false})
 const outline=new THREE.Mesh(arrowShape(1.16),white),arrow=new THREE.Mesh(arrowShape(),blue)
 const pointer=new THREE.Group();pointer.name='Collision-aware airport direction arrow';root.add(pointer)
 for(const o of [outline,arrow]){o.rotation.x=Math.PI/2;o.renderOrder=5;pointer.add(o)}arrow.position.y=.008
 const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,40),blue);ring.rotation.x=-Math.PI/2;ring.name='Airport step destination marker';ring.renderOrder=6;root.add(ring)
 let stage=null,points=[],from=null,lastPlan=-Infinity,clock=0,heading=null,revision=0
 function clear(){stage=null;points=[];from=null;heading=null;root.visible=false}
 function update(target,player,dt=0){
  clock+=Math.max(0,dt)
  if(!target){clear();return}
  const p=point(player),changed=stage?.id!==target.id||!stage||distance(stage.point,target.point)>.25
  const drift=from&&points.length?segmentDistance(p,from,points[0]):Infinity
  if(changed||clock-lastPlan>.75&&(drift>1.8||!points.length&&distance(p,target.point)>target.radius)){
   stage=target;from=p;lastPlan=clock;revision++
   points=[]
   let at=p
   for(const q of [...(target.via??[]),target.point]){
    if(distance(at,q)<.05)continue
    const segment=findGroundRoute(at,q,(x,z)=>walkable(x,z,.25),routeStep,probe)
    if(!segment.length){points=[];break}
    points.push(...segment);at=q
   }
   // Deliberately hide the arrow if terrain is blocked instead of guiding
   // through walls or through an unverified ticket gate.
  }
  while(points.length>1&&distance(p,points[0])<.8){from=points.shift()}
  stage=target;root.visible=points.length>0||distance(p,target.point)<=target.radius
  if(!root.visible)return
  const goal=points[0]??target.point,d=distance(p,goal),atGoal=distance(p,target.point)<=target.radius
  pointer.visible=!atGoal&&d>.1
  if(pointer.visible){
   const desired=Math.atan2(goal[0]-p[0],goal[1]-p[1]);heading=heading===null?desired:heading+Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading))*Math.min(1,dt*12+.2)
   pointer.rotation.y=heading
   const look=Math.min(1.6,d*.8),x=p[0]+(goal[0]-p[0])*look/d,z=p[1]+(goal[1]-p[1])*look/d
   pointer.position.set(x,Math.max(heightAt(x,z),player.y)+.12,z)
  }
  ring.visible=distance(p,target.point)<8
  ring.position.set(target.point[0],heightAt(...target.point)+.04,target.point[1])
 }
 return {root,update,clear,status:()=>stage?{id:stage.id,label:stage.label,target:[...stage.point],next:points[0]?[...points[0]]:null,route:points.map(p=>[...p]),revision,visible:root.visible}:null,release(){root.removeFromParent();outline.geometry.dispose();arrow.geometry.dispose();ring.geometry.dispose();white.dispose();blue.dispose()}}
}
