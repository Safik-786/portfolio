import {TEMPLE_SITE} from './templeSiteLayout.js'
import {INTERCITY_YARD} from './intercity/intercityStationLayout.js'
// Reserved authored city lots; no procedural skyline buildings may collide
// with a plaza, heritage landmark or its station-access promenade.
export const DISTRICT_DEFINITIONS=[
 {id:'coastal',title:'Puri Golden Beach',span:[54,21],station:'coastal'},
 {id:'temple',title:'Jagannath Heritage Temple',span:[TEMPLE_SITE.width,TEMPLE_SITE.depth],station:'heritage'},
 {id:'mosque',title:'Pearl Mosque',span:[108,124],station:'mosque'},
 {id:'innovation',title:'Innovation City',span:[144,145],station:'innovation'},
 {id:'royal',title:'Royal Entertainment',span:[126,122],station:'entertainment'},
 {id:'central',title:'Grand Central Railway',span:[124,88],station:'railway'},
]
export const DISTRICT_PLACEMENTS={coastal:[250,84,0],temple:[TEMPLE_SITE.x,TEMPLE_SITE.z,TEMPLE_SITE.yaw],mosque:[851.5,-330,-Math.PI/2],innovation:[470,-866.5,0],royal:[70,-776.5,Math.PI],central:[-360,-796.5,Math.PI]}
export function railwayYardLocal(x,z){const [cx,cz,yaw]=DISTRICT_PLACEMENTS.central,dx=x-cx,dz=z-cz;return {x:dx*Math.cos(yaw)-dz*Math.sin(yaw),z:dx*Math.sin(yaw)+dz*Math.cos(yaw)}}
export function railwayYardReserved(x,z,margin=0){const p=railwayYardLocal(x,z);return Math.abs(p.x)<INTERCITY_YARD.halfLength+margin&&p.z>=INTERCITY_YARD.back-margin&&p.z<=INTERCITY_YARD.front+margin}
export function districtReserved(x,z,margin=0){
 if(railwayYardReserved(x,z,margin+6))return true
 return DISTRICT_DEFINITIONS.some(d=>{
  const [a,b,h]=DISTRICT_PLACEMENTS[d.id],dx=x-a,dz=z-b,c=Math.cos(h),s=Math.sin(h),lx=dx*c-dz*s,lz=dx*s+dz*c
  return Math.abs(lx)<d.span[0]/2+margin+6&&Math.abs(lz)<d.span[1]/2+margin+9
 })
}


// The physical Meghanada Prachira bounds match the authored outer wall.
export const TEMPLE_COMPOUND={halfWidth:TEMPLE_SITE.halfWidth,halfDepth:TEMPLE_SITE.halfDepth}
export function insideTempleCompound(x,z,wasInside=false){
 const [cx,cz,yaw]=DISTRICT_PLACEMENTS.temple,dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw)
 const tolerance=wasInside ? .18 : 0
 return Math.abs(dx*c-dz*s)<=TEMPLE_COMPOUND.halfWidth+tolerance&&Math.abs(dx*s+dz*c)<=TEMPLE_COMPOUND.halfDepth+tolerance
}


// Travel above the temple, or being aboard a vehicle, is not temple entry.
export function templeAttireAt(x,z,{onFoot=false,street=false,wasInside=false}={}){
 return onFoot&&street&&insideTempleCompound(x,z,wasInside)
}

// Mosque entrance opens onto a raised marble precinct. Change into prayer
// clothes on pedestrian arrival, never while riding a vehicle or elevated rail.
export const MOSQUE_COMPOUND={halfWidth:45,front:48,back:-56}
export function insideMosqueCompound(x,z,wasInside=false){
 const [cx,cz,yaw]=DISTRICT_PLACEMENTS.mosque,dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw)
 const lx=dx*c-dz*s,lz=dx*s+dz*c,tolerance=wasInside?.18:0
 return Math.abs(lx)<=MOSQUE_COMPOUND.halfWidth+tolerance&&lz>=MOSQUE_COMPOUND.back-tolerance&&lz<=MOSQUE_COMPOUND.front+tolerance
}
export function religiousAttireAt(x,z,{onFoot=false,street=false,previous=null}={}){
 if(!onFoot||!street)return null
 if(insideTempleCompound(x,z,previous==='temple'))return 'temple'
 if(insideMosqueCompound(x,z,previous==='mosque'))return 'mosque'
 return null
}

// Preserve the temple's skyline prominence with stepped low-rise zoning
// around the heritage precinct; the rest of the city retains its towers.
export function templeSkylineHeight(x,z,height){
 const [cx,cz]=DISTRICT_PLACEMENTS.temple,d=Math.hypot(x-cx,z-cz)
 const t=Math.max(0,Math.min(1,(d-160)/180)),blend=t*t*(3-2*t)
 return Math.min(height,16+Math.max(0,height-16)*blend)
}
