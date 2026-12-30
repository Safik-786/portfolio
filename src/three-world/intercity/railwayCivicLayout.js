// Civic foundations stay away from doors, tracks, platforms and roads.
export const INDIA_FLAG={width:15,height:10,hoistHeight:37,spokes:24}
export const GRAND_CENTRAL_CIVIC=Object.freeze({x:29,z:34,poleHeight:37})
export const TERMINAL_CIVIC=Object.freeze({x:21,z:9,poleHeight:37})
export const SAKHI_CIVIC=Object.freeze({x:35,z:39,poleHeight:32})
const foundations=Object.freeze([{x:0,z:0,w:3.8,d:3.8},{x:5.5,z:0,w:4.3,d:1.8}])
export const civicFootprints=site=>foundations.map(o=>({...o,x:o.x+site.x,z:o.z+site.z}))
export const withinCivicFootprint=(site,x,z,r=.25)=>foundations.some(o=>Math.abs(x-site.x-o.x)<o.w/2+r&&Math.abs(z-site.z-o.z)<o.d/2+r)
