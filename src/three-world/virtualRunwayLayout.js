// Shared fictional, game-scale runway and rounded taxiway definition.
// No actual airport airside charts or operational flight information.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const p=(x,z)=>Object.freeze({x,z})
export function virtualRunway(id,airportId,x,minZ,maxZ,halfWidth,ground){
 return Object.freeze({id,airportId,x,runwayX:x,minZ,maxZ,halfWidth,width:2*halfWidth,length:maxZ-minZ,y:ground,ground})
}
export function runwayContains(r,x,z,margin=0){
 return Math.abs(x-r.x)<=r.halfWidth+margin&&z>=r.minZ-margin&&z<=r.maxZ+margin
}
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})
// Smooth quadratic joins at polyline corners; all coordinates belong to
// the authored game ground. The same sampled path drives mesh and collision.
export function roundedTaxiPath(id,anchors,{radius=26,halfWidth=11.5}={}){
 const points=[p(anchors[0].x,anchors[0].z)]
 for(let i=1;i<anchors.length-1;i++){
  const a=anchors[i-1],b=anchors[i],c=anchors[i+1],r=Math.min(radius,distance(a,b)*.42,distance(b,c)*.42)
  const from=lerp(b,a,r/(distance(a,b)||1)),to=lerp(b,c,r/(distance(b,c)||1))
  const n=Math.max(4,Math.ceil(2*r/2.2))
  points.push(p(from.x,from.z))
  for(let j=1;j<=n;j++){const t=j/n,u=1-t;points.push(p(u*u*from.x+2*u*t*b.x+t*t*to.x,u*u*from.z+2*u*t*b.z+t*t*to.z))}
 }
 const last=anchors.at(-1);points.push(p(last.x,last.z))
 const clean=points.filter((v,i)=>i===0||distance(v,points[i-1])>1e-5)
 return Object.freeze({id,points:Object.freeze(clean),halfWidth,minX:Math.min(...clean.map(v=>v.x)),maxX:Math.max(...clean.map(v=>v.x)),minZ:Math.min(...clean.map(v=>v.z)),maxZ:Math.max(...clean.map(v=>v.z))})
}
export function taxiRunwayJoin(id,a,b,z,direction,options={}){
 // Travel off the threshold, around rounded corners, onto the adjacent
 // strip. Connections can join a longer runway at an interior datum.
 const inset=options.inset??70
 return roundedTaxiPath(id,[p(a.x,z-direction*inset),p(a.x,z),p(b.x,z),p(b.x,z-direction*inset)],options)
}
function segmentDistance(x,z,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
 return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)
}
export function taxiPathContains(path,x,z,margin=0){
 const w=path.halfWidth+margin
 if(w<0||x<path.minX-w||x>path.maxX+w||z<path.minZ-w||z>path.maxZ+w)return false
 for(let i=1;i<path.points.length;i++)if(segmentDistance(x,z,path.points[i-1],path.points[i])<=w)return true
 return false
}
// A footprint shared by solid ground and gameplay. Rectangular pavement
// is exact; the connected union does not create phantom internal seams.
export function connectedPavementContains(rects,paths,x,z,margin=0){
 const rect=(b,m)=>x>=b.minX-m&&x<=b.maxX+m&&z>=b.minZ-m&&z<=b.maxZ+m
 const inside=(a,b,m=0)=>rects.some(r=>a>=r.minX-m&&a<=r.maxX+m&&b>=r.minZ-m&&b<=r.maxZ+m)||paths.some(r=>taxiPathContains(r,a,b,m))
 if(margin>=0)return inside(x,z,margin)
 if(rects.some(b=>rect(b,margin))||paths.some(r=>taxiPathContains(r,x,z,margin)))return true
 const r=-margin;if(!inside(x,z))return false
 for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!inside(x+Math.cos(a)*r,z+Math.sin(a)*r))return false}
 return true
}
export const runwayRectangle=r=>Object.freeze({id:r.id,minX:r.x-r.halfWidth,maxX:r.x+r.halfWidth,minZ:r.minZ,maxZ:r.maxZ})

// Game-only ground graph for returning a parked private jet to its stand.
// Traversal follows the actual rounded paved links and runway centerlines;
// it never invents a diagonal shortcut across grass.
export function runwayTaxiRoute(runways,turns,start,goal){
 const nodes=[],edges=[],byRunway=new Map()
 const node=(point,r=null)=>{const i=nodes.length;nodes.push(point);edges.push([]);if(r){const q=byRunway.get(r.id)??[];q.push(i);byRunway.set(r.id,q)}return i}
 const connect=(a,b,pts)=>{let cost=0,last=nodes[a];for(const p of pts){cost+=distance(last,p);last=p}edges[a].push({b,pts,cost});edges[b].push({b:a,pts:[...pts.slice(0,-1).reverse(),nodes[a]],cost})}
 const match=p=>runways.find(r=>Math.abs(p.x-r.x)<.01&&p.z>=r.minZ-1&&p.z<=r.maxZ+1)
 const turnEnds=[]
 for(const t of turns){const a=t.points[0],b=t.points.at(-1),ra=match(a),rb=match(b);if(!ra||!rb)continue
  const ia=node(a,ra),ib=node(b,rb);connect(ia,ib,t.points.slice(1));turnEnds.push({t,ia,ib})
 }
 const target=runways.find(r=>runwayContains(r,goal.x,goal.z))
 if(!target)return null
 const finish=node({x:target.x,z:goal.z},target)
 let begin=null
 const strip=runways.find(r=>runwayContains(r,start.x,start.z,2))
 if(strip)begin=node({x:strip.x,z:clamp(start.z,strip.minZ,strip.maxZ)},strip)
 else{
  let nearest=null
  for(const e of turnEnds){const ps=e.t.points
   if(!taxiPathContains(e.t,start.x,start.z,2))continue
   for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((start.x-a.x)*dx+(start.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),point={x:a.x+t*dx,z:a.z+t*dz},d=distance(start,point)
    if(!nearest||d<nearest.d)nearest={e,i,point,d}
   }
  }
  if(nearest){const {e,i,point}=nearest;begin=node(point);connect(begin,e.ia,e.t.points.slice(0,i).reverse());connect(begin,e.ib,e.t.points.slice(i))}
 }
 if(begin===null)return null
 for(const list of byRunway.values()){list.sort((a,b)=>nodes[a].z-nodes[b].z);for(let i=1;i<list.length;i++)connect(list[i-1],list[i],[nodes[list[i]]])}
 const d=Array(nodes.length).fill(Infinity),prev=Array(nodes.length),visited=new Set();d[begin]=0
 while(true){let a=-1;for(let i=0;i<d.length;i++)if(!visited.has(i)&&Number.isFinite(d[i])&&(a<0||d[i]<d[a]))a=i
  if(a<0||a===finish)break;visited.add(a)
  for(const e of edges[a])if(d[a]+e.cost<d[e.b]){d[e.b]=d[a]+e.cost;prev[e.b]={a,pts:e.pts}}
 }
 if(!Number.isFinite(d[finish]))return null
 const parts=[];let n=finish;while(n!==begin){parts.push(prev[n].pts);n=prev[n].a}
 const points=[nodes[begin],...parts.reverse().flat(),goal]
 return points.filter((p,i)=>i===0||distance(p,points[i-1])>.05)
}
