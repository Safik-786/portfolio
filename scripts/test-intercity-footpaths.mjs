import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState(){},walkTo(end){assert(t.walkable(...end),'route endpoint walkable');player.x=end[0];player.z=end[1];player.y=t.onFootHeight(player.x,player.z);return true}})
assert(t.teleportTo('landmark:central'))
const walk=(x,z)=>t.walkable(x,z,.25)
const world=(x,z)=>[-360-x,-796.5-z]
const clear=(a,b)=>{let n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.20));for(let i=0;i<=n;i++){const f=i/n;if(!walk(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f))return false}return true}
function accessible(start,end,sp=1.2){
 const grid=p=>p.map(n=>Math.round(n/sp)),key=(a,b)=>a+','+b
 const near=p=>{const [x,z]=grid(p);for(let r=0;r<=4;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){let q=[(x+dx)*sp,(z+dz)*sp];if(walk(...q)&&clear(p,q))return [x+dx,z+dz]}return null}
 const a=near(start),b=near(end);assert(a&&b,'walkable exact endpoints '+start+' '+end)
 const queue=[a],visited=new Set([key(...a)]);for(let i=0;i<queue.length&&i<40000;i++){const [x,z]=queue[i];if(x===b[0]&&z===b[1])return true;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const xx=x+dx,zz=z+dz,k=key(xx,zz);if(visited.has(k)||!clear([x*sp,z*sp],[xx*sp,zz*sp]))continue;visited.add(k);queue.push([xx,zz])}}
 return false
}
const start=[player.x,player.z],ticket=world(15,-25.9)
assert(accessible(start,ticket),'street to ticket counter')
for(const z of [-42.5,-54.5,-66.5,-77])assert(!walk(...world(-8.2,z)),'no unpaid access to any platform')
t.goIntercityTickets();t.buyIntercityTicket('platform');t.goIntercityGate();assert(t.scanIntercityTicket());for(let k=0;k<12;k++){t.step(.05,{throttle:0,brake:0,steer:0},50+k);t.afterWalk()}
const paidStart=[player.x,player.z];for(const [i,z] of [-42.5,-54.5,-66.5,-77].entries())assert(accessible(paidStart,world(-8.2,z)),'verified platform ticket → usable platform '+(i+1))
t.release();console.log('Real station walkable route from street entrance to ticket desk and every platform PASS')
