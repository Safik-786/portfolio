import {PathHeap} from './pathHeap.js'
export function findGroundRoute(start,end,walkable,step=1.2,probe=.20,maxNodes=14000){
        const clearWalk=(a,end)=>{const n=Math.max(1,Math.ceil(Math.hypot(end[0]-a[0],end[1]-a[1])/Math.max(.04,Math.min(.20,probe))));for(let i=1;i<=n;i++){const t=i/n;if(!walkable(a[0]+(end[0]-a[0])*t,a[1]+(end[1]-a[1])*t))return false}return true};if(clearWalk(start,end))return [end]
        const grid=p=>p.map(n=>Math.round(n/step)),key=(x,z)=>x+','+z
        const near=p=>{const [x,z]=grid(p);for(let r=0;r<=4;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const q=[(x+dx)*step,(z+dz)*step];if(walkable(...q)&&clearWalk(p,q))return [x+dx,z+dz]}return null}
        const a=near(start),b=near(end);if(!a||!b)return []
        const origin=key(...a),goal=key(...b),parents=new Map(),best=new Map([[origin,0]]),open=new PathHeap();open.push({x:a[0],z:a[1],k:origin,cost:0,f:0})
        let found=false
        for(let count=0;open.length&&count<maxNodes;count++){
          const v=open.pop();if(v.cost>best.get(v.k))continue
          if(v.k===goal){found=true;break}
          for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
            if(!dx&&!dz)continue
            const x=v.x+dx,z=v.z+dz,k=key(x,z),cost=v.cost+Math.hypot(dx,dz)
            if(cost>=(best.get(k)??Infinity)||!walkable(x*step,z*step)||!clearWalk([v.x*step,v.z*step],[x*step,z*step]))continue
            best.set(k,cost);parents.set(k,v.k);open.push({x,z,k,cost,f:cost+Math.hypot(x-b[0],z-b[1])})
          }
        }
        if(!found)return []
        const raw=[end];for(let k=goal;k!==origin;k=parents.get(k)){if(!k)return [];raw.push(k.split(',').map(n=>Number(n)*step))}raw.push(a.map(n=>n*step));raw.reverse()
        const result=[];let at=start,i=0
        while(i<raw.length){let j=raw.length-1;while(j>i&&!clearWalk(at,raw[j]))j--;if(!clearWalk(at,raw[j]))return [];result.push(raw[j]);at=raw[j];i=j+1}
        return result
      }
