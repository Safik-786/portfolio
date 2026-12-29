// Small public roadside visitor amenities, oriented to existing road axes.
// Coordinates reserve stalls and legal parking without closing entrance lanes.
export const TOURISM_SITES=[
 {id:'temple',name:'Jagannath Temple',x:550,z:-32,axis:0,side:-1,park:-28,shops:['Flower & Puja','Garlands','Coconut Water']},
 {id:'temple-east',name:'Jagannath Temple',x:610,z:-32,axis:0,side:-1,park:null,shops:['Marigold Flowers','Puja Supplies','Prasad']},
 {id:'coastal',name:'Puri Golden Beach',x:250,z:60,axis:0,side:-1,park:28,shops:['Coconut Water','Odisha Handicrafts','Sea Beach Tea']},
 {id:'mosque',name:'Pearl Mosque',x:740,z:-350,axis:0,side:-1,park:-28,shops:['Prayer Caps','Tea Stall','Fresh Juice']},
 {id:'innovation',name:'Innovation City',x:450,z:-747,axis:1,side:-1,park:28,shops:['Chai','Snacks','Fresh Juice']},
 {id:'entertainment',name:'Royal Entertainment',x:145,z:-815,axis:1,side:1,park:28,shops:['Street Food','Ice Cream','Handicrafts']},
 {id:'railway',name:'Grand Central Railway',x:-442,z:-815,axis:1,side:-1,park:28,shops:['Tea Stall','Travel Essentials','Snacks']},
 {id:'airport',name:'Executive Airport',x:-690,z:-520,axis:0,side:-1,park:-28,shops:['Tea Stall','Travel Essentials','Fresh Juice']},
]
export const sitePoint=(s,a,b)=>s.axis?{x:s.x+b*s.side,z:s.z+a}:{x:s.x+a,z:s.z+b*s.side}
function bounds(s,a0,a1,b0,b1){const p=sitePoint(s,a0,b0),q=sitePoint(s,a1,b1);return {minX:Math.min(p.x,q.x),maxX:Math.max(p.x,q.x),minZ:Math.min(p.z,q.z),maxZ:Math.max(p.z,q.z)}}
const rectContains=(r,x,z,m=0)=>x>=r.minX-m&&x<=r.maxX+m&&z>=r.minZ-m&&z<=r.maxZ+m
export const TOURISM_MARKETS=TOURISM_SITES.map(s=>({site:s,rect:bounds(s,-11,11,8.2,19.8),stalls:s.shops.map((name,i)=>({...sitePoint(s,(i-1)*7,15),name,kind:s.id.startsWith('temple')&&i<2?'flower':name.toLowerCase().includes('tea')||name.toLowerCase().includes('chai')?'tea':'stall'})),trees:[sitePoint(s,-11,20),sitePoint(s,11,20)]}))
export const TOURISM_PARKING=TOURISM_SITES.filter(s=>s.park!=null).map(s=>{
 const b0=s.id==='coastal'?9.8:8.0,park=s.park
 const bays=Array.from({length:5},(_,i)=>({i,...sitePoint(s,park+(i-2)*3.05,20.2),occupied:i===0||i===3||i===4,rect:bounds(s,park+(i-2)*3.05-1.02,park+(i-2)*3.05+1.02,17.9,22.5)}))
 return {site:s,rect:bounds(s,park-9,park+9,b0,24),bays,head:sitePoint(s,park,9),axis:s.axis}
})
export const PARKED_TOURISM_COLLIDERS=TOURISM_PARKING.flatMap(p=>p.bays.filter(b=>b.occupied).map(b=>b.rect))
export function tourismReserved(x,z,margin=0){
 return TOURISM_MARKETS.some(p=>rectContains(p.rect,x,z,margin+1.5))||TOURISM_PARKING.some(p=>rectContains(p.rect,x,z,margin+1))
}
export function tourismWalkable(x,z,r=0){return TOURISM_MARKETS.some(p=>rectContains(p.rect,x,z,-r))||TOURISM_PARKING.some(p=>rectContains(p.rect,x,z,-r))}
export function tourismRailOpening(x,z,margin=0){return TOURISM_MARKETS.some(m=>rectContains(m.rect,x,z,margin+1.5))||TOURISM_PARKING.some(m=>rectContains(m.rect,x,z,margin+1.5))}
