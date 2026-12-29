import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createRegionalDrive} from '../src/three-world/regional/regionalDriving.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {highwayAt,HIGHWAY_CROSS_SECTION as S} from '../src/three-world/regional/regionalRoute.js'
import {FLYOVER_JUNCTIONS,highwayElevation,serviceRoadPoint,SERVICE_OFFSET} from '../src/three-world/regional/highwayFlyovers.js'
import {openRoadClearance,openFootClearance,locateOpenRoad} from '../src/three-world/regional/openRoadLayout.js'
import {makeHighwayTile,createRegionalMaterials} from '../src/three-world/regional/regionalHighwayGeometry.js'
import {odishaToPuri} from '../src/three-world/odishaMapCoordinates.js'
import {SAKHIGOPAL_PARK,SAKHIGOPAL_GATE as G,SAKHIGOPAL_LENGTH,sakhigopalAt,sakhigopalInside} from '../src/three-world/regional/sakhigopalRoute.js'
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const scene=new THREE.Group(),drive=makeCoastalDrive(scene),car=drive.cars[0]
function spawn(p){const local=odishaToPuri(p);Object.assign(car,{x:local.x,z:local.z,heading:p.heading??0,speed:0,steer:0});drive.update();const region=createRegionalDrive(scene,car,{freeDrive:true});region.update({},0);return region}
function walk(region,x,z){for(let i=0;i<3500;i++){const p=region.mapPosition(),dx=x-p.x,dz=z-p.z;if(Math.hypot(dx,dz)<.18)return;region.walk({x:dx,z:dz},.05)}throw Error('stuck '+JSON.stringify(region.mapPosition())+' toward '+x+','+z)}
for(const side of [-1,1]){
 const p=highwayAt(230,side*(S.halfWidth-2.6)),reg=spawn(p)
 assert(reg.enterFoot(),'exit beside highway outer shoulder')
 const q=highwayAt(230,side*(S.halfWidth+2.7));assert(openFootClearance(q.x,q.z)>.28)
 const start=reg.mapPosition(),away={x:start.x+p.tx*5,z:start.z+p.tz*5};walk(reg,away.x,away.z);const sidePath=highwayAt(235,side*(S.halfWidth+2.7));walk(reg,sidePath.x,sidePath.z);const target=highwayAt(270,side*(S.halfWidth+2.7));walk(reg,target.x,target.z);reg.release()
}
// Visitor parking, walk to gate without stepping into the parked car,
// step through the actual opening, turn and walk back.
const p=sakhigopalAt(SAKHIGOPAL_LENGTH),reg=spawn(p)
assert(reg.enterFoot(),'Sakhigopal free driving exit')
walk(reg,SAKHIGOPAL_PARK.x-5,SAKHIGOPAL_PARK.z)
walk(reg,G.x+3,G.z);walk(reg,G.x-3,G.z)
assert(sakhigopalInside(reg.mapPosition().x,reg.mapPosition().z));assert(reg.walk({},0).attire)
walk(reg,G.x+4,G.z);walk(reg,SAKHIGOPAL_PARK.x-4,SAKHIGOPAL_PARK.z)
assert(reg.canBoard&&reg.board());reg.release()
for(const f of FLYOVER_JUNCTIONS){
 const top=highwayAt(f.center,5),cross=highwayAt(f.center,5)
 assert(highwayElevation(f.center)>6)
 assert.equal(locateOpenRoad(top.x,top.z,'highway',6.1)?.id,'highway')
 assert.equal(locateOpenRoad(cross.x,cross.z,'highway-service',0)?.id,'highway-service')
 assert(openRoadClearance(top.x,top.z,6.1)>1);assert(openRoadClearance(cross.x,cross.z,0)>1)
 for(const side of [-1,1])for(let d=f.serviceStart+2;d<f.serviceEnd;d+=6){const q=serviceRoadPoint(f,d,side);assert(openRoadClearance(q.x,q.z,0)>1,'ground service road continuous')}
 // Actual free-drive vehicle climbs and descends in both directions.
 for(const direction of [-1,1]){
  const begin=direction===1?f.start-12:f.end+12, lane=direction===1?-5.45:5.45
  const start=highwayAt(begin,lane),ride=spawn({...start,heading:start.heading+(direction<0?Math.PI:0)})
  let highest=0,completed=false
  for(let i=0;i<2400;i++){const p=ride.mapPosition(),loc=locateOpenRoad(p.x,p.z,'highway',Math.max(0,(p.y??.045)-.045))
   const d=loc?.along??begin
   if((direction===1?d>f.end+5:d<f.start-5)){completed=true;break}
   const n=highwayAt(d+direction*14,lane),delta=Math.atan2(n.x-p.x,n.z-p.z)-p.heading
   const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
   ride.update({throttle:.22,steer:Math.max(-1,Math.min(1,-angle*3.4))},.05)
   highest=Math.max(highest,ride.mapPosition().y??0)
  }
  assert(completed&&highest>5.8,'free car drives over deck rather than beneath '+direction+' '+highest+' '+JSON.stringify(ride.mapPosition()))
  ride.release()
 }
 const tile=makeHighwayTile(Math.floor(f.center/512),createRegionalMaterials())
 assert(tile.getObjectByName('Supported NH316 flyover and parapets'))
 assert(tile.getObjectByName('Local crossroad underneath flyover'))
 assert(tile.getObjectByName('Batched twin-arm highway lighting'))
}
console.log('PASS: six-lane shoulder access on each side, free-drive temple entrance and return, four grade-separated flyovers and continuous service roads')
