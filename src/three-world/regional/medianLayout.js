import {HIGHWAY_LENGTH} from './regionalRoute.js'
export function medianOpenings(signs=[]){
 const centers=[22,HIGHWAY_LENGTH-30,...signs.map(s=>s.exit+12)]
 for(let d=340;d<HIGHWAY_LENGTH-70;d+=620)centers.push(d)
 const intervals=centers.map(d=>[Math.max(0,d-17),Math.min(HIGHWAY_LENGTH,d+17)]).sort((a,b)=>a[0]-b[0])
 const merged=[]
 for(const s of intervals){if(s[1]<=s[0])continue;const q=merged.at(-1);if(q&&s[0]<=q[1]+6)q[1]=Math.max(q[1],s[1]);else merged.push(s)}
 return merged
}
