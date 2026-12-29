import {REGIONAL_DESTINATIONS,regionalDestination} from './regionalDestinations.js'
import {HIGHWAY_LENGTH,highwayAt,highwayMapSegment} from './regionalRoute.js'
const byId=id=>regionalDestination(id)
const cityGateway=byId('old-town').exit
const branchTarget=(d,id)=>d.stops?.find(s=>s.id===id)?.distance??(d.id===id?d.length:null)
const branchChain=new Map()
for(const d of REGIONAL_DESTINATIONS){
 const chain=[0];for(let i=1;i<d.points.length;i++)chain.push(chain.at(-1)+Math.hypot(d.points[i].x-d.points[i-1].x,d.points[i].z-d.points[i-1].z))
 branchChain.set(d.id,chain)
}
function branchSegment(d,start,end){
 const chain=branchChain.get(d.id),clampedEnd=Math.min(d.length,end)
 return {id:d.id,start,end:clampedEnd,length:Math.max(0,clampedEnd-start),points:[d.at(start),...d.points.filter((_,i)=>chain[i]>start&&chain[i]<clampedEnd),d.at(clampedEnd)]}
}
function highwaySegment(start,end){return {id:'highway',start,end,length:end-start,points:highwayMapSegment(start,end)}}
const successors=d=>[...new Set([...(d.nextDistricts??[]),d.nextDistrict].filter(Boolean))]
function candidates(d,start,target,visited=new Set()){
 if(!d||visited.has(d.id))return []
 const seen=new Set(visited);seen.add(d.id)
 const end=branchTarget(d,target),out=[]
 if(end!=null&&end>=start-.1)out.push([branchSegment(d,start,Math.max(start,end))])
 if(start<=d.length)for(const id of successors(d))for(const tail of candidates(byId(id),0,target,seen))out.push([branchSegment(d,start,d.length),...tail])
 return out
}
// Shortest remaining route among the actual directed, driveable game
// route connections. A passed exit is not an invented U-turn.
export function planRegionalNavigation({routeId='highway',highwayDistance=0,branchDistance=0,returning=false},target){
 if(!target||returning)return null
 let options=[]
 if(routeId==='highway'){
  const start=Math.max(0,Math.min(HIGHWAY_LENGTH,highwayDistance))
  if(target==='bhubaneswar'&&start<=cityGateway)options=[[highwaySegment(start,cityGateway)]]
  else for(const d of REGIONAL_DESTINATIONS)if(!d.connectedOnly&&d.exit>=start-.1)for(const tail of candidates(d,0,target))options.push([highwaySegment(start,Math.max(start,d.exit)),...tail])
 }else options=candidates(byId(routeId),Math.max(0,branchDistance),target)
 const plans=options.map(segments=>({segments,length:segments.reduce((n,s)=>n+s.length,0),firstBranch:segments.find(s=>s.id!=='highway')?.id??null,firstExit:segments[0]?.id==='highway'?segments[0].end:null}))
 return plans.sort((a,b)=>a.length-b.length)[0]??null
}
export const regionalGuidePath=segment=>segment.points.map((p,i)=>(i?'L':'M')+p.x+' '+p.z).join(' ')
