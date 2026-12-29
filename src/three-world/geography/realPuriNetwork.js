import roadData from './puriRoads.json' with {type:'json'}
import nodesA from './puriNodesA.json' with {type:'json'}
import nodesB from './puriNodesB.json' with {type:'json'}
import buildings from './puriBuildings.json' with {type:'json'}
import {toRegionalMeters,highwayAt,highwayMapSegment,nearestHighway,HIGHWAY_LENGTH} from '../regional/regionalRoute.js'
import {planRegionalNavigation} from '../regional/regionalNavigation.js'
import {REGIONAL_DESTINATIONS} from '../regional/regionalDestinations.js'
import {REGIONAL_MAP_ENTRIES} from '../regional/mapDestinations.js'
import {REGIONAL_RAIL_CENTERLINE} from '../regional/regionalRailwayRoute.js'
import {PathHeap} from '../pathHeap.js'
const source={...roadData,nodes:{...nodesA,...nodesB},buildings}
export const PURI_ROAD_SOURCE=source.sourceUrl
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Only open countryside is compressed; Puri, temple/market districts and
// Bhubaneswar local streets retain metre-scale geometry. Shared by all modes.
const gaps=[[5300,14000],[15500,23200],[24800,33300],[34500,41200],[55000,62200]]
export function compactOdishaPoint(p){
 const n=Math.max(0,-p.z)
 const removed=gaps.reduce((sum,[a,b])=>sum+Math.max(0,Math.min(n,b)-a)*.94,0)
 return {...p,z:p.z+removed}
}
// The sparse corridor keeps only entry/exit control points through each
// shortened gap. This removes empty bends instead of packing kilometres
// of winding rural road into a tiny strip.
export function compactCorridorPoints(points){
 const kept=points.filter((p,i)=>i===0||i===points.length-1||!gaps.some(([a,b])=>-p.z>a&&-p.z<b))
 return kept.map(compactOdishaPoint)
}
const geo=p=>compactOdishaPoint(toRegionalMeters(...p))
const nodes=new Map(Object.entries(source.nodes).map(([id,p])=>[id,geo(p)]))
const links=new Map()
const add=(a,b,road)=>{if(!links.has(a))links.set(a,[]);links.get(a).push({to:b,road,length:distance(nodes.get(a),nodes.get(b))})}
export const PURI_ROADS=source.roads.map(r=>{
 for(let i=1;i<r.nodes.length;i++){const a=r.nodes[i-1],b=r.nodes[i];if(a===b)continue;if(r.direction>=0)add(a,b,r.id);if(r.direction<=0)add(b,a,r.id)}
 return {...r,points:r.nodes.map(n=>nodes.get(n)),width:r.class==='trunk'?(r.direction?7.5:12):r.class==='primary'?(r.direction?6:9):r.class.endsWith('_link')?5.5:r.class==='secondary'?7:5.5}
})
export const PURI_ANCHORS=Object.fromEntries(Object.entries(source.anchors).map(([id,a])=>[id,{...a,...nodes.get(a.node)}]))
const polygon=source.templeFootprint.slice(0,-1).map(geo)
export const PURI_TEMPLE={x:polygon.reduce((n,p)=>n+p.x,0)/polygon.length,z:polygon.reduce((n,p)=>n+p.z,0)/polygon.length,polygon}
function nearestSegment(p,roads){
 let best={distance:Infinity,point:null}
 for(const road of roads)for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))),q={x:a.x+dx*t,z:a.z+dz*t},d=distance(p,q)
  if(d<best.distance)best={distance:d,point:q,roadId:road.id,from:road.nodes?.[i-1],to:road.nodes?.[i]}
 }
 return best
}
export const PURI_PARKING=source.parking.map(w=>{const points=w.points.map(geo);const access=points.map(p=>({...nearestSegment(p,PURI_ROADS),parkingPoint:p})).sort((a,b)=>a.distance-b.distance)[0];return {...w,points,access}})

export const PURI_BUILDINGS=source.buildings.map(b=>({...b,points:b.points.map(geo)}))
export const PURI_WATER=source.water.map(w=>({...w,points:w.points.map(geo)}))
export const PURI_BEACH_SHORE=nearestSegment(PURI_ANCHORS.beach,PURI_WATER.filter(w=>w.kind==='coast')).point
export const SWARGADWAR=geo([19.7944637,85.8177586])
// Fictional tower proposal, offset inland from the public Swargadwar marker,
// deliberately not represented as a real building or real land title.
export const SAFFIX_PROPOSED={x:SWARGADWAR.x-115,z:SWARGADWAR.z-180}
const driveway=nearestSegment(SAFFIX_PROPOSED,PURI_ROADS)
const drivewayRoad=PURI_ROADS.find(r=>r.id===driveway.roadId),drivewayLength=driveway.distance
const drivewayStop={x:SAFFIX_PROPOSED.x+(driveway.point.x-SAFFIX_PROPOSED.x)*19/drivewayLength,z:SAFFIX_PROPOSED.z+(driveway.point.z-SAFFIX_PROPOSED.z)*19/drivewayLength}
export const SAFFIX_DRIVEWAY={...driveway,stop:drivewayStop}
const gate=PURI_ANCHORS.highway,originalGate=toRegionalMeters(...source.nodes[gate.node])
export const REGIONAL_JOIN_DISTANCE=nearestHighway(originalGate.x,originalGate.z).distance
export const REGIONAL_HIGHWAY_POINTS=[gate,...compactCorridorPoints(highwayMapSegment(REGIONAL_JOIN_DISTANCE,HIGHWAY_LENGTH))]
export const GEOGRAPHY_BRANCH_ROADS=REGIONAL_DESTINATIONS.filter(d=>!d.mapHidden).map(d=>({...d,points:d.points.map(compactOdishaPoint),returnPoints:d.returnPoints?.map(compactOdishaPoint)}))
export const GEOGRAPHY_RAIL=compactCorridorPoints(REGIONAL_RAIL_CENTERLINE)
export const GEOGRAPHY_PLACES=REGIONAL_MAP_ENTRIES.map(d=>({...d,center:compactOdishaPoint(d.center)}))
export function routeBetween(from,to){
 const a=PURI_ANCHORS[from]?.node??from,b=PURI_ANCHORS[to]?.node??to
 if(!nodes.has(a)||!nodes.has(b))return null
 if(a===b)return {ids:[a],points:[nodes.get(a)],length:0}
 const q=new PathHeap(),best=new Map([[a,0]]),parents=new Map()
 q.push({k:a,cost:0,f:0})
 while(q.length){const cur=q.pop();if(cur.cost!==best.get(cur.k))continue
  if(cur.k===b){let k=b;const ids=[k];while(k!==a){k=parents.get(k);ids.push(k)}ids.reverse();return{ids,points:ids.map(n=>nodes.get(n)),length:cur.cost}}
  for(const e of links.get(cur.k)??[]){const cost=cur.cost+e.length;if(cost>=(best.get(e.to)??Infinity))continue;best.set(e.to,cost);parents.set(e.to,cur.k);q.push({k:e.to,cost,f:cost})}
 }
 return null
}
export function routeThrough(ids){let points=[],length=0;for(let i=1;i<ids.length;i++){const part=routeBetween(ids[i-1],ids[i]);if(!part)return null;points.push(...(i===1?part.points:part.points.slice(1)));length+=part.length}return {points,length}}
export const GEOGRAPHY_ROUTES=[
 {id:'tower',name:'Saffix Tower · proposed Swargadwar site',stops:['beach'],tower:true},
 {id:'temple',name:'Jagannath Temple',stops:['beach','temple-road']},
 {id:'west',name:'Western Ring Road → NH316',stops:['beach','west','gateway','highway']},
 {id:'east',name:'Eastern Marine Drive → NH316',stops:['beach','east','bypass','highway']},
 {id:'town',name:'VIP Road → NH316',stops:['beach','grand','highway']},
 {id:'setu',name:'Shree Setu / temple parking',stops:['beach','setu']},
 ...['bhubaneswar','sakhigopal','dasia','pipili','dhauli','bhubaneswar-station','esplanade'].map(id=>({id,name:GEOGRAPHY_PLACES.find(d=>d.id===id)?.name??id,stops:['beach','grand','highway'],region:id}))
]
export function buildGeographyRoute(id){
 const option=GEOGRAPHY_ROUTES.find(r=>r.id===id);if(!option)return null
 let points
 if(option.tower){
  // Approach the projected driveway only from a legally directed edge.
  const ends=[...(drivewayRoad.direction>=0?[driveway.from]:[]),...(drivewayRoad.direction<=0?[driveway.to]:[])]
  const candidates=ends.map(n=>routeBetween('beach',n)).filter(Boolean).map(p=>({...p,length:p.length+distance(p.points.at(-1),driveway.point)})).sort((a,b)=>a.length-b.length)
  if(!candidates.length)return null
  points=[...candidates[0].points,driveway.point,drivewayStop]
 }else{const local=routeThrough(option.stops);if(!local)return null;points=local.points}

 if(option.region){
  const guide=planRegionalNavigation({highwayDistance:REGIONAL_JOIN_DISTANCE},option.region)
  if(!guide)return null
  points=[...points,...guide.segments.flatMap(s=>s.id==='highway'?compactCorridorPoints(s.points):s.points.map(compactOdishaPoint))]
 }
 return {...option,...makePath(points)}
}
export function makePath(points){
 const path=[];for(const p of points)if(!path.length||distance(p,path.at(-1))>.01)path.push(p)
 const chain=[0];for(let i=1;i<path.length;i++)chain.push(chain[i-1]+distance(path[i-1],path[i]))
 return {points:path,chain,length:chain.at(-1)}
}
export function poseOnPath(path,d,lateral=0){
 if(!path||path.points.length<2)return null
 const s=Math.min(path.length,Math.max(0,d));let lo=0,hi=path.chain.length-1;while(hi-lo>1){const m=(hi+lo)>>1;if(path.chain[m]<=s)lo=m;else hi=m}
 const a=path.points[lo],b=path.points[hi],t=(s-path.chain[lo])/(path.chain[hi]-path.chain[lo]||1),heading=Math.atan2(b.x-a.x,b.z-a.z)
 return {x:a.x+(b.x-a.x)*t-Math.cos(heading)*lateral,z:a.z+(b.z-a.z)*t+Math.sin(heading)*lateral,heading}
}
export function trafficRoutes(){return [['west','gateway','highway','west'],['highway','grand','beach','west','highway'],['east','bypass','highway','east'],['highway','bypass','east','beach','highway'],['beach','temple-road','grand','beach']].map(ids=>routeThrough(ids)).filter(Boolean).map(p=>makePath(p.points))}
