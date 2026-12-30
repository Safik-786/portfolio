import data from './regional/data/puri-temple-precinct.json' with {type:'json'}
import {TEMPLE_SITE} from './templeSiteLayout.js'
// Map-derived local axes. The protected Puri game lot is intentionally
// smaller than the actual complex; fit the measured reference axes into
// that lot without rotating/relocating the existing roads and metro.
const points=data.features.outerWall.points,[NW,NE,SE,SW]=points
const E=[SE[0]-SW[0],SE[1]-SW[1]],N=[NW[0]-SW[0],NW[1]-SW[1]],det=E[0]*N[1]-E[1]*N[0]
const distance=(a,b)=>Math.hypot((a[0]-b[0])*111195*Math.cos(Math.PI*19.8047/180),(a[1]-b[1])*111195)
export const TEMPLE_PRECINCT_REFERENCE=Object.freeze({
 attribution:data.attribution,outerWayId:data.features.outerWall.wayId,
 eastWestMeters:(distance(NW,NE)+distance(SW,SE))/2,northSouthMeters:(distance(NW,SW)+distance(NE,SE))/2,
 realSpireMeters:65,outerWallDocumentedFeet:[665,640],gameOuterMeters:[2*TEMPLE_SITE.halfWidth,2*TEMPLE_SITE.halfDepth]
})
export function templeMapPoint([lon,lat]){
 const x=lon-SW[0],y=lat-SW[1],e=(x*N[1]-y*N[0])/det,n=(E[0]*y-E[1]*x)/det
 return {x:TEMPLE_SITE.halfWidth*(1-2*n),z:TEMPLE_SITE.halfDepth*(2*e-1)}
}
export const TEMPLE_MAPPED_LANDMARKS=Object.freeze(Object.fromEntries(Object.entries(data.features).filter(([id])=>id!=='outerWall').map(([id,f])=>{
 const ring=f.points.slice(0,-1),centroid=[ring.reduce((s,p)=>s+p[0],0)/ring.length,ring.reduce((s,p)=>s+p[1],0)/ring.length]
 return [id,Object.freeze({...templeMapPoint(centroid),wayId:f.wayId})]
})))
