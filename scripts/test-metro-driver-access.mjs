import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {newJourney, liftAction, beginLift, ROOF_HEIGHT, CAB_MARKER} from '../src/three-world/towerJourney.js'
const j={...newJourney(),phase:'roof',floor:'H',height:ROOF_HEIGHT}
for(const x of [-3.4,-2.4,0,2.4,3.4])for(const z of [31.3,34.15,35.6])assert.equal(liftAction(j,{x,z}),'call')
assert.equal(liftAction(j,{x:4,z:34.15}),null)
assert.equal(liftAction(j,{x:0,z:28}),null)
assert(beginLift(j,'call',{x:-2.8,z:35.4}))
assert.equal(liftAction(j,{x:-2.8,z:35.4}),null)
j.phase='board';assert.equal(liftAction(j,CAB_MARKER),'choose')
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(0,ROOF_HEIGHT,16),avatar={root:new THREE.Group()}
let ui={},goal=null,time=0
const t=createTransportController({scene,player,avatar,notify(){},stop(){goal=null},restoreWalking(){},onState:v=>ui=v,walkTo(end){assert(t.walkable(...end));goal=end;return true}})
const idle={throttle:0,brake:0,steer:0,vertical:0,handbrake:false}
const step=(input=idle)=>{time+=250;t.step(.25,input,time)}
t.goMetro()
assert.equal(ui.stationId,'tower');assert.equal(ui.driveAvailable,true)
assert.equal(ui.canDrive,false,'Drive action visible before reaching boarding marker')
t.requestMetroDrive();assert.equal(ui.driveRequested,true)
assert(goal,'walk to driver boarding even without ticket')
t.requestMetroDrive();assert.equal(ui.driveRequested,false,'explicit cancel')
t.requestMetroDrive()
player.x=goal[0];player.z=goal[1];step()
assert.equal(ui.role,'driver');assert.equal(t.zone,'train');assert(ui.interiorView)
const cockpit=t.cameraPose(0,0)
assert(cockpit.hideAvatar&&cockpit.position.every(Number.isFinite))
assert(cockpit.target[2]>cockpit.position[2],'actual forward-facing cockpit')
assert.equal(ui.doorsOpen,true)
assert.equal(ui.doorHint,0,'no unsolicited hint')
step({...idle,throttle:1})
const firstHint=ui.doorHint;assert(firstHint>0,'attempt shows close-door hint')
for(let i=0;i<12;i++)step({...idle,throttle:1})
assert.equal(ui.speed,0,'door interlock')
assert.equal(ui.doorHint,0,'hint expires even while throttle held')
step();step({...idle,throttle:1})
assert(ui.doorHint>firstHint,'a fresh throttle press retriggers the one-line hint')
assert.equal(ui.speed,0)

t.metroDoors()
assert.equal(ui.doorHint,0,'closing clears hint immediately')
for(let i=0;i<55;i++)step({...idle,throttle:1})
assert(ui.speed>20,'manual traction accelerates train')
const accelerated=ui.speed
for(let i=0;i<80;i++)step({...idle,brake:1})
assert(ui.speed<accelerated,'manual braking works')
assert.equal(ui.canExit,false,'not at platform')
for(let i=0;i<850;i++){step({...idle,throttle:1});if(ui.canExit)break}
assert(ui.canExit,'driver can reach first platform with smooth stopping')
t.metroExit()
assert.equal(ui.stationId,'coastal')
assert.equal(ui.driveAvailable,false,'driving can only begin at own tower')
t.requestMetroDrive()
assert.equal(t.zone,'platform')
t.release()
console.log('Roof lift proximity, always-visible tower drive action, walk-to-board, cancellation, default cockpit, traction, braking, station exit and tower-only permission PASS')
