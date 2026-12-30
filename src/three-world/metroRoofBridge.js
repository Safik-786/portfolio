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
// The outer balustrades are actual movement barriers. Keep only the lower
// ramp ends and the two connected upper landings open.
export function roofBridgeBarrier(x,z,r=.25){
 const near=(a,b,c,d)=>x>=a-r&&x<=b+r&&z>=c-r&&z<=d+r
 for(const q of [ROOF_BRIDGE_PARTS[0],ROOF_BRIDGE_PARTS[2]])for(const a of [q.x0,q.x1])if(near(a-.045,a+.045,q.z0+.06,q.z1-.06))return true
 const b=ROOF_BRIDGE_PARTS[1]
 if(near(b.x0-.045,b.x0+.045,b.z0,b.z1)||near(b.x1-.045,b.x1+.045,b.z0,b.z1))return true
 if(near(b.x0,-28.9,b.z0-.045,b.z0+.045)||near(-34.35,b.x1,b.z1-.045,b.z1+.045))return true
 return false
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
