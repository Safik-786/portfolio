import {INTERCITY_BRIDGE as B,INTERCITY_PLATFORMS} from './intercityStationLayout.js'

// BBS finish kit. All balusters and deck edging sit on the existing
// physical collision perimeter; zero new obstructions in protected aisles.
export function addBbsBridgeFinish({box,beam,pole,sign}){
 const dy=B.height-INTERCITY_PLATFORMS[0].height,dx=B.stairEnd-B.stairStart
 const level=p=>p.height
 for(const p of INTERCITY_PLATFORMS){
  for(const side of [-1,1]){
   const z=p.z+side*B.stairHalf
   for(let i=1;i<38;i++){
    const t=i/38,x=B.stairStart+t*dx,y=level(p)+Math.ceil(t*34)/34*dy,top=level(p)+t*dy+1.08
    // Intermediate infill connects the original two handrails.
    pole('lightSteel',x,(y+top)/2,z,.018,top-y,'BBS bridge · stair baluster infill')
   }
   beam('roofTrim',[B.stairStart,level(p)+1.08,z],[B.stairEnd,B.height+1.08,z],.085,.078,'BBS bridge · continuous finished stair handrail')
  }
  // Flush grip strips on each actual step surface and contrasting edge.
  for(let i=0;i<34;i++){
   const x=B.stairStart+(i+.5)*dx/34,y=level(p)+(i+1)*dy/34
   box('loungeInlay',x-.058,y+.002,p.z,.075,.004,2.55,'BBS bridge · non-slip stair grip inlay')
  }
  // Low-profile warning field and deck stair landing inlay do not alter
  // the existing floor datum or shorten the protected approach.
  for(const x of [B.stairStart-.42,B.stairStart-.24])
   box('tactile',x,level(p)+.002,p.z,.085,.004,2.5,'BBS bridge · tactile stair landing inlay')
  for(const x of [B.stairEnd+.18,B.stairEnd+.32])
   box('tactile',x,B.height+.002,p.z,.065,.004,2.5,'BBS bridge · tactile upper landing inlay')
  const signZ=p.z+3.35
  for(const x of [B.x-.60,B.x+.60])box('steel',x,B.height+2.94,signZ,.07,.42,.07,'BBS bridge · portal-mounted direction board hanger')
  sign('PLATFORM '+p.number,B.x,B.height+2.74,signZ,2.48,.31,0,.04)
  sign('PLATFORM '+p.number,B.x,B.height+2.74,signZ-.075,2.48,.31,Math.PI,.04)
 }
 // Deck rail infills are open at all four stair landings on the west.
 for(const side of [-1,1]){
  const x=B.x+side*B.halfWidth
  for(let z=B.back+.22;z<B.front-.14;z+=.24){
   if(side<0&&INTERCITY_PLATFORMS.some(p=>Math.abs(z-p.z)<B.stairHalf+.075))continue
   pole('lightSteel',x,B.height+.56,z,.019,1.05,'BBS bridge · deck baluster infill')
  }
 }
 for(const z of [B.back,B.front])
  for(let x=B.x-B.halfWidth+.22;x<B.x+B.halfWidth-.14;x+=.24)
   pole('lightSteel',x,B.height+.56,z,.019,1.05,'BBS bridge · end baluster infill')
 // Continuous non-slip walkway with flush longitudinal guide stripes.
 for(const side of [-1,1])box('loungeInlay',B.x+side*(B.halfWidth-.35),B.height+.002,(B.front+B.back)/2,.065,.004,B.front-B.back-.08,'BBS bridge · flush deck edge guide')
}
