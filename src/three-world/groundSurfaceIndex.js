// Station approaches and raised platforms are static. Keep only candidates
// for the queried tile, then apply the same exact inclusive edge test.
export function indexSurfaces(surfaces){
 const tiles=new Map(),tile=32
 for(const f of surfaces){
  const left=Math.floor((f.x-f.w/2-1e-8)/tile),right=Math.floor((f.x+f.w/2+1e-8)/tile)
  const low=Math.floor((f.z-f.d/2-1e-8)/tile),high=Math.floor((f.z+f.d/2+1e-8)/tile)
  for(let ix=left;ix<=right;ix++){
   if(!tiles.has(ix))tiles.set(ix,new Map())
   const column=tiles.get(ix)
   for(let iz=low;iz<=high;iz++){
    if(!column.has(iz))column.set(iz,[])
    column.get(iz).push(f)
   }
  }
 }
 return (x,z,h)=>{
  const candidates=tiles.get(Math.floor(x/tile))?.get(Math.floor(z/tile))
  if(candidates)for(const f of candidates){
   if(Math.abs(x-f.x)<=f.w/2&&Math.abs(z-f.z)<=f.d/2)h=Math.max(h,f.y)
  }
  return h
 }
}
