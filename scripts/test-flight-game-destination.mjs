import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import * as THREE from 'three'
import {gameFlightMapAirfields,flightMapGoal,flightMapViewBox,interpolateFlightMapPose} from '../src/three-world/flightMapLayout.js'
import {GAME_AIRPORT_TOWERS,gameTowerLocatorPose,createGameTowerLocator} from '../src/three-world/regional/gameAirportTower.js'
import {gameFlightTarget,gameFlightBeaconPose,createGameFlightBeacon} from '../src/three-world/regional/gameFlightDestination.js'
import {createRegionalFlightState,BBI_GAME_AIRFIELD,PURI_GAME_AIRFIELD,PURI_REGIONAL_CHARTER_HOME} from '../src/three-world/regional/regionalFlight.js'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
const from=createRegionalFlightState({from:'PURI'}),target=gameFlightTarget(from)
assert.equal(target.code,'BBS');assert.equal(target.x,BBI_GAME_AIRFIELD.home.x);assert.equal(target.z,BBI_GAME_AIRFIELD.home.z)
assert.equal(target.distance,Math.round(Math.hypot(target.x-from.x,target.z-from.z)))
const origin={x:1024,z:-2048},p=gameFlightBeaconPose(from,target,origin),dx=p.x+origin.x-from.x,dz=p.z+origin.z-from.z
assert(Math.hypot(dx,dz)<=720.001);assert(Math.abs(dx*(target.z-from.z)-dz*(target.x-from.x))<1e-5,'marker direction collinear with actual game coordinate after floating origin rebase')
const parent=new THREE.Group(),marker=createGameFlightBeacon(parent)
assert.equal(parent.children.length,1);marker.update(from,origin);assert(marker.sprite.visible);assert.equal(marker.sprite.position.x,p.x);assert.equal(marker.sprite.position.z,p.z)
marker.update(from,origin,false);assert(!marker.sprite.visible);marker.release();assert.equal(parent.children.length,0)
const flightAtBbs=createRegionalFlightState({from:'BBS'}),reverse=gameFlightTarget(flightAtBbs);assert.equal(reverse.code,'PURI');assert.equal(reverse.x,PURI_GAME_AIRFIELD.home.x);assert.equal(reverse.z,PURI_GAME_AIRFIELD.home.z)
assert.equal(gameFlightBeaconPose({...from,stage:'arrived'}, {...target,arrived:true}),null)
const charterArrival={...PURI_REGIONAL_CHARTER_HOME,y:PURI_GAME_AIRFIELD.ground,to:'PURI',mode:'passenger',stage:'arrived'}
const charterTarget=gameFlightTarget(charterArrival);assert.equal(charterTarget.distance,0);assert(charterTarget.arrived);assert.equal(gameFlightBeaconPose(charterArrival,charterTarget),null,'return charter targets its actual stand and removes marker on arrival')
const stage=new THREE.Group(),ride=createRegionalFlightRide(stage,{scenery:false})
assert.equal(ride.status().airTarget.code,'BBS');assert(ride.root.getObjectByName('Blue game destination waypoint')?.visible)
for(let i=0;i<25000&&!ride.status().airCanExit;i++)ride.update(.15)
assert(ride.status().airCanExit);assert.equal(ride.status().airTarget.arrived,true);assert.equal(ride.root.getObjectByName('Blue game destination waypoint').visible,false);assert(ride.requestExit())
for(let i=0;i<90&&!ride.foot;i++)ride.update(.1)
assert.equal(ride.status().airTarget,null,'outside the cabin the aircraft game marker disappears');assert(!ride.root.getObjectByName('Blue game destination waypoint').visible)
ride.release()
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:CoastalMap}=await vite.ssrLoadModule('/src/three-world/CoastalMap.jsx')
 const {default:Hud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx')
 const position={x:from.x,z:from.z,heading:from.heading}
 const markup=renderToStaticMarkup(createElement(CoastalMap,{location:position,regionalPosition:position,flightTarget:target,travelMode:'air',mobile:true}))
 for(const v of ['regional-flight-minimap','flight-direct-game-route','flight-game-target','live-aircraft-map-icon','Bhubaneswar','Map credits','Expand flight map'])assert(markup.includes(v),v)
 assert(markup.includes('data-world-position="'+target.x+' '+target.z+'"'));assert(markup.includes('data-world-position="'+position.x+' '+position.z+'"'))
 const [left,top,w,h]=markup.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
 const fields=gameFlightMapAirfields(),field=fields.find(a=>a.id==='PURI')
 for(const p of [position,...field.runways.flatMap(r=>[{x:r.x,z:r.minZ},{x:r.x,z:r.maxZ}])])assert(p.x>left&&p.x<left+w&&p.z>top&&p.z<top+h,'compact map frames aircraft and full local runway')
 const view=flightMapGoal(position,target,{localFocus:false}),[ol,ot,ow,oh]=flightMapViewBox(view)
 for(const p of [position,target])assert(p.x>ol&&p.x<ol+ow&&p.z>ot&&p.z<ot+oh,'expanded overview frames both destinations')
 assert(markup.includes('flight-map-runway-end-n')&&markup.includes('flight-map-runway-end-s'))
 const localTarget=gameFlightTarget({...position,to:'PURI',mode:'private'}),localMarkup=renderToStaticMarkup(createElement(CoastalMap,{location:position,regionalPosition:position,flightTarget:localTarget,travelMode:'air',mobile:true}))
 assert(localMarkup.includes('flight-map-runway')&&localMarkup.includes('Puri'))
 const pose=interpolateFlightMapPose({...view,heading:Math.PI-.03},{...view,heading:-Math.PI+.03},.016)
 assert(Math.abs(pose.heading-(Math.PI-.03))<.06,'short rotation across heading wrap')
 const t=GAME_AIRPORT_TOWERS.BBS,beacon=gameTowerLocatorPose(from,'BBS',origin),tx=beacon.x+origin.x-from.x,tz=beacon.z+origin.z-from.z
 assert(Math.abs(tx*(t.z-from.z)-tz*(t.x-from.x))<1e-5)
 const locator=createGameTowerLocator(parent);locator.update(from,'BBS',origin);assert(locator.root.visible);locator.update(null,'BBS',origin);assert(!locator.root.visible);locator.release();assert.equal(parent.children.length,0)
 const hud=renderToStaticMarkup(createElement(Hud,{commands:{current:{}},mobile:true,transport:{zone:'regionalFlight',regionalFlight:true,airRole:'private',airTarget:target,airAutopilot:true,airFrom:'PURI',airTo:'BBS',airStage:'cruise',airSpeed:220,airAltitude:150,airRemaining:14000}}))
 assert(hud.includes('game-flight-destination')&&hud.includes('Bhubaneswar')&&hud.includes((target.distance/1000).toFixed(1)+' km'))
 console.log('PASS exact blue fictional airport marker, reverse direction, bounded sprite/rebase and cleanup, arrival/walking, live flight map and HUD bearing')
}finally{await vite.close()}
