import {railChainBlocks} from './metroBridgeRailing.js'
// Tower connection crosses above Track 2, not across its running rails.
// The elevated roof itself remains at its original level.
export const ROOF_BRIDGE_RISE=5.65
export const ROOF_BRIDGE_PARTS=[
 {id:'tower-ramp',x0:-28.9,x1:-26.7,z0:9.8,z1:21,y0:0,y1:ROOF_BRIDGE_RISE},
 {id:'crossing',x0:-36.65,x1:-26.7,z0:21,z1:23.1,y0:ROOF_BRIDGE_RISE,y1:ROOF_BRIDGE_RISE},
 {id:'island-ramp',x0:-36.65,x1:-34.35,z0:23.1,z1:32.4,y0:ROOF_BRIDGE_RISE,y1:0},
]
export function roofBridgeHeight(x,z){
 let h=null
 for(const q of ROOF_BRIDGE_PARTS)if(x>=q.x0-1e-6&&x<=q.x1+1e-6&&z>=q.z0-1e-6&&z<=q.z1+1e-6)h=Math.max(h??-Infinity,q.y0+(q.y1-q.y0)*(z-q.z0)/(q.z1-q.z0))
 return h
}
export function roofBridgeEntry(x,z){return x>=-29.2&&x<=-26.4&&z>=8.85&&z<=10.5}
// Actual connected perimeter. Every shared deck edge stays open.
export const ROOF_BRIDGE_RAIL_CHAINS=Object.freeze([
 [[-28.9,0,9.8],[-28.9,ROOF_BRIDGE_RISE,21],[-36.65,ROOF_BRIDGE_RISE,21],[-36.65,ROOF_BRIDGE_RISE,23.1],[-36.65,0,32.4]],
 [[-26.7,0,9.8],[-26.7,ROOF_BRIDGE_RISE,21],[-26.7,ROOF_BRIDGE_RISE,23.1],[-34.35,ROOF_BRIDGE_RISE,23.1],[-34.35,0,32.4]],
])
export function roofBridgeBarrier(x,z,r=.25){
 return railChainBlocks(ROOF_BRIDGE_RAIL_CHAINS,x,z,r)
}
// A paid passenger at island level may walk under the elevated ramp and
// bridge only where its structural slab has sufficient head clearance.
// No at-grade access is added across either rail: the controller also
// requires the existing island walking-floor predicate.
export function roofBridgeGroundClearance(x,z,r=.25){
 let overlap=false;const margin=r+.10 // beam/guard thickness plus swept radius
 for(const q of ROOF_BRIDGE_PARTS){
  if(x<q.x0-margin||x>q.x1+margin||z<q.z0-margin||z>q.z1+margin)continue
  overlap=true
  const yAt=v=>q.y0+(q.y1-q.y0)*(Math.max(q.z0,Math.min(q.z1,v))-q.z0)/(q.z1-q.z0)
  // The rendered slab extends .30 m below its ramp top. Require 2.05 m
  // clear after that slab, including the player's footprint radius.
  if(Math.min(yAt(z-margin),yAt(z+margin))<2.35)return false
 }
 return overlap
}
