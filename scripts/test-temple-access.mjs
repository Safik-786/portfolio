import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {TEMPLE_HALL_SCALE_Z} from '../src/three-world/districtGeometry.js'
import {TEMPLE_SITE,TEMPLE_METRO} from '../src/three-world/templeSiteLayout.js'
import {DISTRICT_PLACEMENTS} from '../src/three-world/districtLayout.js'
import {ROOF_HEIGHT} from '../src/three-world/towerJourney.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(0,ROOF_HEIGHT,16),avatar={root:new THREE.Group()}
let ui={},time=0
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){assert.ok(t.walkable(end[0],end[1]));player.x=end[0];player.z=end[1];return true}})
const idle={throttle:0,brake:0,steer:0,vertical:0,handbrake:false}
const step=(dt=.25)=>{time+=dt*1000;t.step(dt,idle,time)}
t.goMetro();t.goTicketMachine();t.metroTicket('heritage');t.metroGate();t.metroGate();for(let i=0;i<320&&!ui.canBoard;i++)step();assert(ui.canBoard,'public metro reached platform');t.metroBoard('heritage',false);t.afterWalk();assert.equal(t.zone,'train')
for(let i=0;i<2400;i++){step();if(ui.canExit&&Math.hypot(player.x-TEMPLE_METRO.x,player.z-TEMPLE_METRO.z)<32)break}
assert.ok(ui.canExit,'metro arrived');t.metroExit();for(let i=0;i<50&&t.zone==='train';i++){t.movePassengerWalk(0,0,.2,0);step(.2)}assert.equal(ui.stationId,'heritage');t.goStationLift();for(let i=0;i<8;i++)step();t.metroCallLift();for(let i=0;i<120;i++)step()
t.metroEnterLift();for(let i=0;i<4;i++)step();t.metroTravelLift('street');for(let i=0;i<140;i++){step();if(ui.canExitLift)break}
assert.ok(ui.canExitLift);t.metroLeaveLift();for(let i=0;i<4;i++)step();assert.equal(t.zone,'street')
t.goTemple();
const [x,z]=DISTRICT_PLACEMENTS.temple
assert(Math.hypot(player.x-x,player.z-(z+TEMPLE_SITE.depth/2-4))<.15,'Temple shortcut routes to public entrance')
for(let s=TEMPLE_SITE.depth/2-4;s>=-6.9*TEMPLE_HALL_SCALE_Z;s-=.1)assert.ok(t.walkable(x,z+s),'actual player-safe public route '+s)
assert.ok(t.onFootHeight(x,z+10)>t.onFootHeight(x,z+34)+.7,'raised temple floor')
assert.ok(!t.walkable(x,z-7.86*TEMPLE_HALL_SCALE_Z),'actual player collision blocks inner sanctum')
assert.ok(!t.walkable(x+24,z+TEMPLE_SITE.halfDepth),'actual player collision blocks outer wall')
t.release()
console.log('Temple access: real controller metro journey, station lift, continuous public route, raised hall, sanctum barrier and outer wall collisions PASS.')
