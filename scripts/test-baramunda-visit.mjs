import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BARAMUNDA_DESTINATION as D,BARAMUNDA_VISIT_STOPS as stops,makeBaramundaScene} from '../src/three-world/regional/baramundaVisit.js'
import {BARAMUNDA_TERMINAL as T,BARAMUNDA_GATE,CAVE_PUBLIC_ACCESS as A,KHANDAGIRI_CAVES as K,UDAYAGIRI_CAVES as U} from '../src/three-world/regional/baramundaRoute.js'
import {BARAMUNDA_BAYS,BARAMUNDA_ENTRANCE,BARAMUNDA_FOYER,BARAMUNDA_PUBLIC_PATH,terminalWalkable} from '../src/three-world/regional/baramundaTerminal.js'
import {CAVE_LAYOUTS,CAVE_TRAILS,caveWalkable,caveWalkHeight,caveTerrainHeight} from '../src/three-world/regional/caveHills.js'
import {OLD_TOWN_DESTINATION} from '../src/three-world/regional/oldTownVisit.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive,stepRegionalDriver,regionalDriverPose} from '../src/three-world/regional/regionalDriving.js'
const near=(a,b,r=.04)=>Math.hypot(a.x-b.x,a.z-b.z)<r
assert(near(D.at(0),OLD_TOWN_DESTINATION.park));assert(near(D.returnAt(D.returnLength),OLD_TOWN_DESTINATION.park))
assert.equal(BARAMUNDA_BAYS.length,50);assert(BARAMUNDA_BAYS.every(p=>!terminalWalkable(p.x,p.z)))
const scene=new THREE.Group(),site=makeBaramundaScene(scene);site.root.updateMatrixWorld(true)
let canopy=null,terminal=null;site.root.traverse(o=>{if(o.name==='Broad curved translucent silver-white forecourt canopy')canopy=o;if(o.name==='Baramunda Babasaheb Bhimrao Ambedkar ISBT')terminal=o});assert(canopy&&terminal);assert.equal(terminal.userData.officialSiteAcres,15.5);assert(terminal.userData.mapPrecinctSquareMeters>60000);assert(canopy.geometry.attributes.position.count>400);const coverage=new THREE.Box3().setFromObject(canopy),size=coverage.getSize(new THREE.Vector3());assert(Math.max(size.x,size.z)>59,'wide sculptural canopy');assert(coverage.min.y>6.9,'high forecourt canopy clearance');
const road=[];site.root.traverse(o=>{if(o.isMesh&&o.name==='Mapped Old Town road surface')road.push(o)})
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const [at,len] of [[D.at,D.length],[D.returnAt,D.returnLength]])for(let d=0;d<len;d+=113){const p=at(d);ray.set(new THREE.Vector3(p.x-T.center.x,2,p.z-T.center.z),down);ray.far=4;assert(ray.intersectObjects(road).length,'public rendered road '+d)}
assert(CAVE_TRAILS.some(s=>s.steps>0));assert(!caveWalkable(A.southBarrier.x,A.southBarrier.z))
let cover=-100
for(const [i,s] of CAVE_TRAILS.entries()){if(i%17)continue;const x=(s.a.x+s.b.x)/2,z=(s.a.z+s.b.z)/2;const y=caveWalkHeight(x,z);cover=Math.max(cover,caveTerrainHeight(x,z)-y)}
console.log('hill terrain max relative to visitor path',cover);assert(cover<.25)
site.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const car=makeCoastalDrive(scene).cars[0],r=createRegionalDrive(scene,car)
r.driver.route='old-town';r.driver.distance=OLD_TOWN_DESTINATION.exit;r.driver.branchDistance=OLD_TOWN_DESTINATION.length;r.driver.stopIndex=OLD_TOWN_DESTINATION.stops.length-1;r.driver.atParking=true;r.driver.speed=0;r.update({},0)
assert(r.nextDistricts.some(d=>d.id===D.id));assert(r.continueDistrict(D.id));assert(near(regionalDriverPose(r.driver),BARAMUNDA_GATE))
function advance(){for(let i=0;i<24000&&!r.canExit&&!r.driver.atMerge;i++)stepRegionalDriver(r.driver,{throttle:1},.1);r.update({},0);assert(r.canExit||r.driver.atMerge)}
function go(t){for(let i=0;i<2200;i++){const q=r.mapPosition(),dx=t.x-q.x,dz=t.z-q.z;if(Math.hypot(dx,dz)<.15)return;r.walk({x:dx*2,z:dz*2},.05)}assert.fail('visitor path blocked '+JSON.stringify({target:t,actual:r.mapPosition()}))}
advance();assert.equal(r.destination.id,'baramunda');assert(r.enterFoot());const townSpawn=r.mapPosition()
go(BARAMUNDA_ENTRANCE);go(BARAMUNDA_FOYER);assert(Math.abs(r.walk({},0).y-.08)<.10);go(BARAMUNDA_ENTRANCE);go(townSpawn);assert(r.board());assert(r.continueDistrict());advance();assert.equal(r.destination.id,'cave-hills');assert(r.enterFoot());const spawn=r.mapPosition()
const step=.4,base=spawn,walk=(x,z)=>stops[1].walkable(x,z,.60),height=(x,z)=>stops[1].walkHeight(x,z),key=(i,j)=>i+','+j
const targets=[{name:'K gate',p:K.gate},{name:'U gate',p:U.gate},...CAVE_LAYOUTS.map((l,i)=>({name:l.id+i,p:l.approach}))]
const seen=new Map([['0,0',null]]),queue=[[0,0]],reached=new Map()
for(let head=0;head<queue.length&&head<160000;head++){
 const [i,j]=queue[head],x=base.x+i*step,z=base.z+j*step,y=height(x,z)
 for(const t of targets)if(!reached.has(t.name)&&near({x,z},t.p,.76))reached.set(t.name,[i,j])
 if(reached.size===targets.length)break
 for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
  const a=i+di,b=j+dj,k=key(a,b);if(seen.has(k))continue
  const X=base.x+a*step,Z=base.z+b*step;if(!walk(X,Z)||Math.abs(height(X,Z)-y)>.25)continue
  const samples=[.25,.5,.75].map(t=>({x:x+(X-x)*t,z:z+(Z-z)*t}))
  if(samples.some(p=>!walk(p.x,p.z)))continue
  seen.set(k,[i,j]);queue.push([a,b])
 }
}
assert.equal(reached.size,targets.length,'all seven mapped entrances and cave approaches reachable '+Array.from(reached.keys()))
function pathTo(target){let p=reached.get(target),a=[];while(p){a.push({x:base.x+p[0]*step,z:base.z+p[1]*step});p=seen.get(key(p[0],p[1]))}return a.reverse()}
for(const t of targets.filter(t=>!t.name.includes('gate'))){
 const path=pathTo(t.name)
 for(const p of path)go(p);const pos=r.mapPosition();assert(near(pos,t.p,1.0));for(const p of path.reverse())go(p);assert(near(r.mapPosition(),spawn,.22))
}
assert(r.board()&&r.returnToHighway());advance();assert(r.driver.atMerge&&r.continueHighway());assert.equal(r.driver.route,'old-town');assert(r.canExit&&r.destination.id==='bhubaneswar-station');r.release()
console.log('Baramunda 50-bay terminal, physical lobby, both cave hills and five rock-cut facades reached and returned on foot, directed return to BBS PASS')
