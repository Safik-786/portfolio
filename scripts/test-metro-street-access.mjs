import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalLandscape} from '../src/three-world/coastalLandscape.js'
import {makeGuardrailLayout} from '../src/three-world/guardrails.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {metroAccessRoutes} from '../src/three-world/metroAccess.js'
import {METRO_STATIONS,stationPoint,METRO_LIFT_LATERAL,METRO_LIFT_SHAFT_HALF,METRO_STREET_RAMP_END} from '../src/three-world/metroLayout.js'
import {canExploreBeach} from '../src/three-world/beachNavigation.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const oldLoad=THREE.TextureLoader.prototype.load;THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const scene=new THREE.Group(),land=makeCoastalLandscape(scene),rails=makeGuardrailLayout()
const player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui,now=0
const controller=createTransportController({scene,player,avatar,coastalObstacles:land.coastalObstacles,skylineFootprints:land.skylineFootprints,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(){return false}})
THREE.TextureLoader.prototype.load=oldLoad
const outdoor=(x,z,r=.25)=>!controller.groundContains(x,z,r)&&(canExploreBeach(x,z,land.coastalObstacles,r)||controller.outdoorWalkable(x,z,r))&&!rails.contains(x,z,r)
for(const route of metroAccessRoutes){
 const st=METRO_STATIONS.find(s=>s.id===route.station)
 controller.clearZone()
 const failures=[]
 for(let i=1;i<route.points.length;i++){
  const a=route.points[i-1],b=route.points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.25)
  for(let j=0;j<=n;j++){
   const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n
   const pass=controller.zone?controller.walkable(x,z,.3):outdoor(x,z,.3)
   if(!pass)failures.push([+x.toFixed(2),+z.toFixed(2),rails.contains(x,z,.3),controller.groundContains(x,z,.3)])
   player.set(x,controller.zone?controller.onFootHeight(x,z):controller.groundHeight(x,z),z)
   controller.recognizeStreetLift(true)

  }
 }
 assert.deepEqual(failures,[],st.id+' route blocked')
 assert.equal(ui.stationId,st.id,'walked from street into call range')
 assert(ui.nearLift,'call button at entrance')
 const step=()=>controller.step(.25,{throttle:0,brake:0,steer:0,vertical:0},now+=250)
 const until=(f)=>{for(let i=0;i<300;i++){if(f())return;step()}assert.fail(st.id+' lift timed out')}
 controller.metroCallLift();until(()=>ui.liftCanEnter)
 for(let lat=METRO_STREET_RAMP_END;lat>=METRO_LIFT_LATERAL-.01;lat-=.1){
  const p=stationPoint(st,lat,20)
  assert(controller.walkable(p.x,p.z,.25),st.id+' blocked at '+lat)
  player.set(p.x,controller.onFootHeight(p.x,p.z),p.z);controller.afterWalk();step()
 }
 assert.equal(controller.zone,'lift','walk into open lift')
 controller.metroTravelLift('platform');until(()=>ui.canExitLift)
 for(let lat=METRO_LIFT_LATERAL;lat>=METRO_LIFT_LATERAL-METRO_LIFT_SHAFT_HALF-.45;lat-=.1){
  const p=stationPoint(st,lat,20);assert(controller.walkable(p.x,p.z,.25))
  player.set(p.x,controller.onFootHeight(p.x,p.z),p.z);controller.afterWalk();step()
 }
 assert.equal(controller.zone,'platform')
 console.log(st.id,'street → entrance → lift → station platform PASS')

}
controller.release();land.release()
