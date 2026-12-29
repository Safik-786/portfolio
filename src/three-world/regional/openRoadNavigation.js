import {FLYOVER_JUNCTIONS,FLYOVER_SERVICE_PATHS} from './highwayFlyovers.js'
import {HIGHWAY_LENGTH,highwayAt} from './regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regionalDestinations.js'
import {REGIONAL_MAP_ENTRIES} from './mapDestinations.js'
import {PathHeap} from '../pathHeap.js'
const nodes=[],edges=[],adj=[],byKey=new Map(),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const key=p=>Math.round(p.x*20)+','+Math.round(p.z*20)
function node(p){const k=key(p);if(byKey.has(k))return byKey.get(k);const i=nodes.length;nodes.push({x:p.x,z:p.z});adj.push([]);byKey.set(k,i);return i}
function link(a,b){if(a===b)return;const length=dist(nodes[a],nodes[b]);if(!length)return;adj[a].push({id:b,length});adj[b].push({id:a,length});edges.push({a,b,length})}
function path(points){const ids=points.map(node);for(let i=1;i<ids.length;i++)link(ids[i-1],ids[i]);return ids}
const chain=[...Array.from({length:Math.ceil(HIGHWAY_LENGTH/20)+1},(_,i)=>Math.min(i*20,HIGHWAY_LENGTH)),...REGIONAL_DESTINATIONS.flatMap(d=>[d.exit,...(d.merge!=null?[d.merge]:[])]),...FLYOVER_JUNCTIONS.flatMap(f=>[f.serviceStart,f.serviceEnd])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.0001)
const highwayIds=path(chain.map(d=>highwayAt(d))),highwayNode=d=>highwayIds[chain.reduce((b,v,i)=>Math.abs(v-d)<Math.abs(chain[b]-d)?i:b,0)]
for(const s of FLYOVER_SERVICE_PATHS){const ids=path(s.points);if(s.id.startsWith('service-')){link(highwayNode(s.f.serviceStart),ids[0]);link(highwayNode(s.f.serviceEnd),ids.at(-1))}}
const routes=new Map()
for(const d of REGIONAL_DESTINATIONS){
 const ids=path(d.points),back=d.returnPoints?.length?path(d.returnPoints):null;routes.set(d.id,{ids,back})
 if(!d.connectedOnly)link(highwayNode(d.exit),ids[0])
 if(d.merge!=null)link(highwayNode(d.merge),back?.at(-1)??ids.at(-1))
 if(back)link(ids.at(-1),back[0])
}
for(const d of REGIONAL_DESTINATIONS){
 const r=routes.get(d.id)
 for(const id of [...(d.nextDistricts??[]),...(d.nextDistrict?[d.nextDistrict]:[])]){const dest=routes.get(id);if(dest)link(r.ids.at(-1),dest.ids[0])}
 if(d.returnTarget){const dest=routes.get(d.returnTarget);if(dest&&r.back)link(r.back.at(-1),dest.ids.at(-1))}
}
// Attach a live car/park marker to the closest *road segment*, not building
// center. Edges are undirected, so missed exits and reverse travel work.
function snap(p){let best=null,d=Infinity
 for(const edge of edges){const a=nodes[edge.a],b=nodes[edge.b],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))),q={x:a.x+dx*t,z:a.z+dz*t},n=dist(p,q);if(n<d){d=n;best={...edge,q,t}}}
 return best
}
export const openRoadTarget=id=>id==='puri-gateway'?highwayAt(0):(()=>{const e=REGIONAL_MAP_ENTRIES.find(d=>d.id===id);return e?.park??e?.center??null})()
export function planOpenRoadGuide(origin,target){
 const targetPoint=typeof target==='string'?openRoadTarget(target):target
 if(!origin||!targetPoint)return null
 const a=snap(origin),b=snap(targetPoint);if(!a||!b)return null
 if(a.a===b.a&&a.b===b.b)return {segments:[{id:'open-road',points:[origin,a.q,b.q,targetPoint]}],length:dist(origin,a.q)+dist(a.q,b.q)+dist(b.q,targetPoint)}
 const end=nodes.length,start=end+1,extra=new Map(),startEdges=[{id:a.a,length:dist(a.q,nodes[a.a])},{id:a.b,length:dist(a.q,nodes[a.b])}]
 for(const id of [b.a,b.b])extra.set(id,[{id:end,length:dist(b.q,nodes[id])}])
 const pq=new PathHeap(),best=new Map([[start,0]]),prev=new Map();pq.push({id:start,cost:0,f:dist(a.q,b.q)})
 while(pq.length){const p=pq.pop();if(p.cost>(best.get(p.id)??Infinity))continue
  if(p.id===end)break
  const links=p.id===start?startEdges:[...(adj[p.id]??[]),...(extra.get(p.id)??[])]
  for(const n of links){const cost=p.cost+n.length;if(cost>=(best.get(n.id)??Infinity))continue;best.set(n.id,cost);prev.set(n.id,p.id);pq.push({id:n.id,cost,f:cost+(n.id===end?0:dist(nodes[n.id],b.q))})}
 }
 if(!best.has(end))return null
 const points=[b.q];for(let i=prev.get(end);i!==start&&i!=null;i=prev.get(i))points.push(nodes[i]);points.push(a.q);points.reverse();points.unshift(origin);points.push(targetPoint)
 const length=points.slice(1).reduce((n,p,i)=>n+dist(points[i],p),0)
 return {segments:[{id:'open-road',points}],length}
}
