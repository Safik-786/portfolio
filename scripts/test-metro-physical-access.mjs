import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {DRIVER_BOARD_POINT} from '../src/three-world/metroDriverBay.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui={},goal=null,time=0
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){goal=end;return true}})
const src=fs.readFileSync(new URL('../src/three-world/ExperienceCanvas.jsx',import.meta.url),'utf8')
const route=Function('walkable','getPosition',src.slice(src.indexOf('const clearWalk='),src.indexOf('const stick={x:0,y:0}'))+';return groundRoute')((x,z)=>t.walkable(x,z,.25),()=>[player.x,player.z])
t.goMetro();t.requestMetroDrive()
assert(goal)
const path=route(goal,.65)
assert(path.length,'real collision-aware path to driver bay from main station '+JSON.stringify({start:player.toArray(),goal}))
let maximumHeight=0
for(const end of path){const start=[player.x,player.z],n=Math.ceil(Math.hypot(end[0]-start[0],end[1]-start[1])/.2);for(let i=1;i<=n;i++){const x=start[0]+(end[0]-start[0])*i/n,z=start[1]+(end[1]-start[1])*i/n;assert(t.walkable(x,z,.25));player.set(x,t.onFootHeight(x,z),z);maximumHeight=Math.max(maximumHeight,player.y);t.afterWalk();}}
assert(maximumHeight>t.onFootHeight(DRIVER_BOARD_POINT.x,DRIVER_BOARD_POINT.z)+5,'crosses running track above it')
for(let i=0;i<8;i++)t.step(.25,{throttle:0,brake:0,steer:0,vertical:0},time+=250)
assert.equal(ui.role,'driver','walk from station into driveable train')
t.release()
console.log('Collision-aware station-to-driver-bay bridge route and boarding PASS')
