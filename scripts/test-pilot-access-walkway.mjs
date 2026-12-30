import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {AIRPORT_HOME,AIRPORT_Y,RUNWAY} from '../src/three-world/airportLayout.js'
import {PILOT_ID,PILOT_GATE} from '../src/three-world/puriPassengerFlight.js'
import {PILOT_RAIL_SEGMENTS,PILOT_PROTECTED_PATH,PILOT_APRON_TURN,pilotRailOutsideRunway} from '../src/three-world/pilotAccessLayout.js'
import {pilotStairBottom,pilotThreshold} from '../src/three-world/privateJetBoarding.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const model=makeAirport(new THREE.Group())
model.root.updateMatrixWorld(true)
assert(pilotRailOutsideRunway())
const lane=model.root.getObjectByName('Protected two-sided pilot-only walkway')
assert(lane&&lane.getObjectByName('Batched pilot walkway steel'))
assert(model.root.getObjectByName('PILOT ID  |  CREW SERVICES'))
const railRay=new THREE.Raycaster()
for(const [x,z,X,Z] of PILOT_RAIL_SEGMENTS){
 const mid=[(x+X)/2,(z+Z)/2],horizontal=z===Z
 assert(!model.canWalk(...mid,.25),'rail coincides with physical obstacle')
 const origin=new THREE.Vector3(mid[0]+(horizontal?0:.45),AIRPORT_Y+1.05,mid[1]+(horizontal?.45:0)),dir=new THREE.Vector3(horizontal?0:-1,0,horizontal?-1:0)
 railRay.set(origin,dir);railRay.far=.65
 assert(railRay.intersectObject(lane,true).length,'actual metal rail visible at collision')
 assert(Math.min(x,X) > RUNWAY.x+RUNWAY.halfWidth,'no fixed rail on active runway')
}
assert(model.root.getObjectByName('Pilot scanner locked indicator').visible)
model.pilotAccess.verified=true;model.update(0)
assert(model.root.getObjectByName('Pilot scanner approved indicator').visible)
assert(!model.root.getObjectByName('Physical pilot gate arm').visible)
const player=new THREE.Vector3(),avatar={root:new THREE.Group()},scene=new THREE.Group();let ui,autoRoute
const c=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end,message,via){autoRoute={end,via};return true}})
assert(c.teleportTo('airport'))
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function traverse(points){
 for(const q of points){
  const a=[player.x,player.z],n=Math.max(1,Math.ceil(near(a,q)/.08))
  for(let i=1;i<=n;i++){const x=a[0]+(q[0]-a[0])*i/n,z=a[1]+(q[1]-a[1])*i/n;assert(c.walkableAirportMovement(x,z,.25),`actual step blocked at ${x.toFixed(2)}, ${z.toFixed(2)}`);player.set(x,c.onFootHeight(x,z),z);c.afterWalk()}
 }
}
function to(q){const p=findGroundRoute([player.x,player.z],q,(x,z)=>c.walkable(x,z,.25),.65);assert(p.length,'real route');traverse(p)}
function routeToGuide(id,via){const g=c.airportWayfindingStatus();assert.equal(g.id,id);assert(g.visible);for(const q of via)assert(g.route.some(p=>near(q,p)<.01),'wayfinding contains authored protected leg '+q);traverse(g.route)}
assert(!c.walkable(-824.4,-514,.25),'closed scanner collision')
to(PILOT_ID)
assert(!ui.pilot.card);c.goAirportJet();assert(ui.pilot.card&&!ui.pilot.verified)
c.goAirportJet();assert(autoRoute.via.length>=2,'auto movement honors dedicated guide')
routeToGuide('pilot-scan',PILOT_PROTECTED_PATH.slice(1,3))
c.goAirportJet();assert(ui.pilot.verified)
assert(c.walkable(-824.4,-514,.25),'card opens gate')
for(const style of ['sport','executive']){
 assert(c.selectAirportAircraft(style),'authorized aircraft selection')
 c.goAirportJet();assert(autoRoute.via.some(p=>near(p,PILOT_APRON_TURN)<.01),'auto path through designated open apron turn')
 routeToGuide('pilot-stairs',[PILOT_PROTECTED_PATH.at(-1),PILOT_APRON_TURN])
 c.mountJet();assert.equal(c.zone,'airport','cannot board from ground')
 const home={...AIRPORT_HOME,y:AIRPORT_Y},bottom=pilotStairBottom(home),top=pilotThreshold(home)
 traverse([top]);c.mountJet();assert.equal(c.zone,'jet');assert.equal(c.airportWayfindingStatus(),null)
 c.exitJet();assert.equal(c.zone,'airport')
 traverse([bottom]);to(PILOT_APRON_TURN);to(PILOT_PROTECTED_PATH.at(-1));to(PILOT_GATE)
}
c.release()
console.log('PASS real two-sided pilot rails and scanner contact, staffed ID desk, preserved promenade, authored guide and auto-route via points, actual manual stair entry/exit for both aircraft; fixed rails clear of runway.')
