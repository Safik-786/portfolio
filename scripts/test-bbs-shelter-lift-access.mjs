import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {BBS_BUS_STOPS,BBS_METRO_STATIONS,bbsTransitWalkable} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {bbsStationAccessPath} from '../src/three-world/regional/bbsMetroStation.js'
import {createBbsBusGround} from '../src/three-world/regional/bbsBusGround.js'
import {openRoadClearance} from '../src/three-world/regional/openRoadLayout.js'
import {fleetReserved} from '../src/three-world/regional/fleetHubLayout.js'
const scene=new THREE.Group(),t=createBbsCityTransit(scene),ground=createBbsBusGround()
const world=(b,l,a)=>({x:b.center.x+Math.cos(b.heading)*l+Math.sin(b.heading)*a,z:b.center.z-Math.sin(b.heading)*l+Math.cos(b.heading)*a})
let tested=0
for(const station of BBS_METRO_STATIONS){
 const p=bbsStationAccessPath(station)
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),n=Math.ceil(len/.2)
  for(let j=0;j<=n;j++)for(const side of [-1.95,0,1.95]){const x=a.x+dx*j/n-dz/len*side,z=a.z+dz*j/n+dx/len*side;assert(!t.blocksFoot(x,z,.25),station.id+' complete solid lift corridor');tested++}}
}
for(const [id,expected] of [['kalpana',{x:-3.5,z:0}],['bhubaneswar-station',{x:0,z:2.2}]]){
 const stop=BBS_BUS_STOPS.find(s=>s.id===id),bay=stop.bays[0];assert.deepEqual(bay.shelterShift,expected)
 assert(!t.blocksFoot(bay.waiting.x,bay.waiting.z,.25),'physical waiting spot clear')
 assert(bbsTransitWalkable(bay.waiting.x,bay.waiting.z,.25),'existing boarding path preserved')
 for(let x=-6.08;x<=-3.68;x+=.4)for(let z=-5.2;z<=5.2;z+=.4){
  const p=world(bay,x+expected.x,z+expected.z);assert(openRoadClearance(p.x,p.z,0)<0,'relocated roof/column envelope outside road '+id);assert(!fleetReserved(p.x,p.z,.2),'relocated shelter away from parking')
 }
 // The actual shifted front column blocks pedestrians. Its old footprint
 // remains open exactly where it used to intersect the lift path.
 const col=world(bay,-3.9+expected.x,-4.7+expected.z);assert(t.blocksFoot(col.x,col.z,.25),'moved column remains collidable')
 const former=id==='kalpana'?world(bay,-5.25,0):world(bay,-3.9,-4.7)
 assert(!t.blocksFoot(former.x,former.z,.25),'old obstructing furniture footprint removed')
 // Instantiate the same geometry and inspect its actual local transform.
 t.update(0,bay.center,{...bay.waiting,y:.16});scene.updateMatrixWorld(true)
 const groups=[];scene.traverse(o=>{if(o.name==='Grounded bus shelter superstructure')groups.push(o)})
 const g=groups.find(o=>o.parent.parent.name.startsWith(stop.name)&&Math.abs(o.position.x-expected.x)<1e-5&&Math.abs(o.position.z-expected.z)<1e-5);assert(g,'visible shelter geometry shares collision shift')
 if(bay.pavementExtension){
  const ext=bay.pavementExtension,p=world(bay,(ext.minX+ext.maxX)/2,0);assert(ground.baySurface(p.x,p.z,.25)!==null,'expanded walking deck supports feet')
  let meshes=[];g.parent.traverse(o=>{if(o.isMesh&&o.name.includes('Solid connected relocated shelter pavement extension'))meshes.push(o)})
  const ray=new THREE.Raycaster(new THREE.Vector3(p.x-bay.center.x,3,p.z-bay.center.z),new THREE.Vector3(0,-1,0))
  const hit=ray.intersectObjects(meshes)[0];assert(hit,'actual extended pavement geometry');assert(Math.abs(hit.point.y-ground.baySurface(p.x,p.z,.25))<.025,'rendered extension and walking height match')
 }
}
t.release();assert.equal(scene.children.length,0)
console.log('PASS all fifteen full-width lift approaches, physically relocated Kalpana/BBS shelters, waiting areas, road clearance and actual linked pavement', {tested})
