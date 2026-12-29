import { rooms, corridor } from './worldData.js'
import {PathHeap} from './pathHeap.js'

const bounds = [...rooms, corridor].map(r => [
  r.position[0] - r.size[0] / 2, r.position[0] + r.size[0] / 2,
  r.position[1] - r.size[1] / 2, r.position[1] + r.size[1] / 2,
])

export function canWalk(x, z, colliders, radius = .25) {
  return bounds.some(b => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3])
    && !colliders.some(b => x > b[0] - radius && x < b[1] + radius && z > b[2] - radius && z < b[3] + radius)
}

export function clearSegment(a, b, colliders) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1]) / .18))
  for (let i = 1; i <= n; i++) {
    const t = i/n
    if (!canWalk(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, colliders)) return false
  }
  return true
}

// Spatial buckets are conservative: insert each expanded rectangle in
// every overlapped cell, then retain the original exact strict test.
export function makeColliderProbe(colliders,radius=.25,cell=3){
 const grid=new Map(),key=(x,z)=>x+','+z
 for(const b of colliders)for(let x=Math.floor((b[0]-radius)/cell);x<=Math.floor((b[1]+radius)/cell);x++)for(let z=Math.floor((b[2]-radius)/cell);z<=Math.floor((b[3]+radius)/cell);z++){const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b)}
 return (x,z)=>bounds.some(b=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3])&&!(grid.get(key(Math.floor(x/cell),Math.floor(z/cell)))??[]).some(b=>x>b[0]-radius&&x<b[1]+radius&&z>b[2]-radius&&z<b[3]+radius)
}
function clearSegmentWithProbe(a,b,walk){const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.18));for(let i=1;i<=n;i++){const t=i/n;if(!walk(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false}return true}

// Collision-aware A* on a reusable floor-plane grid; diagonal corners
// must pass the same collision check as free movement.
export function findPath(start, end, colliders) {
  // Build a local spatial index from the current collider array; opening
  // or closing a door remains immediately visible to the next route.
  const walk=makeColliderProbe(colliders),clear=(a,b)=>clearSegmentWithProbe(a,b,walk)
  if (!walk(...end)) return []
  if (clear(start,end)) return [end]
  const step=.45, key=(x,z)=>x+','+z, toGrid=v=>Math.round(v/step)
  const nearest=(x,z,p)=>{
    for(let r=0;r<=3;r++) for(let dx=-r;dx<=r;dx++) for(let dz=-r;dz<=r;dz++){
      if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue
      const q=[(x+dx)*step,(z+dz)*step]
      if(walk(...q)&&clear(p,q))return [x+dx,z+dz]
    }
    return null
  }
  const a=nearest(toGrid(start[0]),toGrid(start[1]),start),b=nearest(toGrid(end[0]),toGrid(end[1]),end)
  if(!a||!b)return []
  const startKey=key(...a),goal=key(...b)
  const open=new PathHeap(),best=new Map([[startKey,0]]),parent=new Map();open.push({x:a[0],z:a[1],cost:0,f:0,k:startKey})
  const moves=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
  let found=false
  while(open.length){
    const v=open.pop()
    if(v.cost>best.get(v.k))continue
    if(v.k===goal){found=true;break}
    for(const [dx,dz] of moves){
      const x=v.x+dx,z=v.z+dz,k=key(x,z),cost=v.cost+Math.hypot(dx,dz)
      if(cost>=(best.get(k)??Infinity))continue
      if(!walk(x*step,z*step)||!clear([v.x*step,v.z*step],[x*step,z*step]))continue
      best.set(k,cost);parent.set(k,v.k);open.push({x,z,k,cost,f:cost+Math.hypot(x-b[0],z-b[1])})
    }
  }
  if(!found)return []
  const raw=[end]
  for(let k=goal;k!==startKey;k=parent.get(k)){
    if(!k)return []
    const [x,z]=k.split(',').map(Number);raw.push([x*step,z*step])
  }
  raw.push([a[0]*step,a[1]*step]);raw.reverse()
  const smooth=[];let at=start,i=0
  while(i<raw.length){
    let j=raw.length-1
    while(j>i&&!clear(at,raw[j]))j--
    if(!clear(at,raw[j]))return []
    smooth.push(raw[j]);at=raw[j];i=j+1
  }
  return smooth
}

// If a planned room spawn intersects furniture, locate a nearby safe floor
// point without changing the architecture or teleporting through obstacles.
export function safePoint(point, colliders, maxRadius = 2.4) {
  if (canWalk(...point,colliders)) return point
  for(let r=.3;r<=maxRadius;r+=.3) for(let i=0;i<24;i++){
    const a=i*Math.PI/12, q=[point[0]+Math.cos(a)*r,point[1]+Math.sin(a)*r]
    if(canWalk(...q,colliders))return q
  }
  return null
}

