// Fictional one-kilometre river crossings in the compressed game world.
// Chainages are shared across the rail models and audio, in both directions.
export const RAIL_BRIDGES=Object.freeze([
 Object.freeze({id:'coastal-river',start:3200,end:4200,waterY:-3.2}),
 Object.freeze({id:'northern-river',start:9900,end:10900,waterY:-3.2})
])
export const railBridgeAt=d=>RAIL_BRIDGES.find(b=>d>=b.start&&d<=b.end)??null
export function railBridgeMix(d){
 const b=railBridgeAt(d)
 return b?Math.max(0,Math.min(1,(d-b.start)/12,(b.end-d)/12)):0
}
// Split scenery runs at exactly the same chainages as the decks. This
// prevents terrain and crops from protruding through a river span.
export function railBridgeSegments(start,end){
 const cuts=[start,...RAIL_BRIDGES.flatMap(b=>[b.start,b.end]).filter(d=>d>start&&d<end),end].sort((a,b)=>a-b)
 return cuts.slice(1).map((b,i)=>({start:cuts[i],end:b,bridge:railBridgeAt((cuts[i]+b)/2)}))
}
