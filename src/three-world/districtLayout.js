// Reserved authored city lots; no procedural skyline buildings may collide
// with a plaza, heritage landmark or its station-access promenade.
export const DISTRICT_DEFINITIONS=[
 {id:'coastal',title:'Seaside Promenade',span:[54,21],station:'coastal'},
 {id:'temple',title:'Jagannath Heritage Temple',span:[100,124],station:'heritage'},
 {id:'mosque',title:'Pearl Mosque',span:[108,124],station:'mosque'},
 {id:'innovation',title:'Innovation City',span:[144,145],station:'innovation'},
 {id:'royal',title:'Royal Entertainment',span:[126,122],station:'entertainment'},
 {id:'central',title:'Grand Central Railway',span:[124,88],station:'railway'},
]
export const DISTRICT_PLACEMENTS={coastal:[250,84,0],temple:[580,-113.5,0],mosque:[851.5,-330,-Math.PI/2],innovation:[470,-866.5,0],royal:[70,-776.5,Math.PI],central:[-360,-796.5,Math.PI]}
export function districtReserved(x,z,margin=0){
 return DISTRICT_DEFINITIONS.some(d=>{
  const [a,b,h]=DISTRICT_PLACEMENTS[d.id],dx=x-a,dz=z-b,c=Math.cos(h),s=Math.sin(h),lx=dx*c-dz*s,lz=dx*s+dz*c
  return Math.abs(lx)<d.span[0]/2+margin+6&&Math.abs(lz)<d.span[1]/2+margin+9
 })
}
