import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_STATION_CONNECTOR_POINTS as pts,bbsStationRoadHalf,bbsStationFootHalf,bbsStationConnectorAt,bbsPublicConnectorGround,bbsNorthBridgeBusRise,makeBbsStationRoad} from '../src/three-world/intercity/bbsStationRoad.js'
import {openRoadClearance} from '../src/three-world/regional/openRoadLayout.js'
import {OLD_TOWN_BBS} from '../src/three-world/regional/oldTownRoute.js'
const chain=[0];for(let i=1;i<pts.length;i++)chain.push(chain.at(-1)+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z))
function at(d,off=0){let i=1;while(chain[i]<d&&i<pts.length-1)i++;const a=pts[i-1],b=pts[i],l=chain[i]-chain[i-1],u=(d-chain[i-1])/l,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;return {x:a.x+(b.x-a.x)*u-dz*off,z:a.z+(b.z-a.z)*u+dx*off}}
assert.equal(bbsStationRoadHalf(25),4,'keep bus bay/counter forecourt approach unchanged')
assert.equal(bbsStationRoadHalf(65),6,'12m broad two-way station boulevard')
assert.equal(bbsStationRoadHalf(150),4,'preserve original bridge width')
assert.deepEqual(pts.at(-1),OLD_TOWN_BBS.publicApproach)
const scene=new THREE.Group(),r=makeBbsStationRoad(scene,{northExtension:true,connectorOnly:true});r.setOrigin({x:0,z:0});scene.updateMatrixWorld(true)
const asphalt=r.root.getObjectByName('continuous connected public road'),walk=r.root.getObjectByName('pedestrian pavement · Connected broad public promenade and flush pavements'),mark=r.root.getObjectByName('BBS painted road edge lines, dashed lane guidance and public zebra crossing')
assert(asphalt&&walk&&mark)
function ray(o,p,y){return new THREE.Raycaster(new THREE.Vector3(p.x,20,p.z),new THREE.Vector3(0,-1,0)).intersectObject(o,true).some(h=>Math.abs(h.point.y-y)<.10)}
let last=null
for(let d=12;d<chain.at(-1)-2;d+=1.5){
 const a=at(d),state=bbsStationConnectorAt(a.x,a.z),road=bbsStationRoadHalf(d),foot=bbsStationFootHalf(d)
 if(last)assert(Math.abs(state.y-last.y)<.25,'smooth original approach and bridge grade')
 last=state
 for(const f of [-1,0,1]){const p=at(d,f*(road-.42)),y=bbsStationConnectorAt(p.x,p.z)?.surfaceY;assert(y!==undefined&&openRoadClearance(p.x,p.z,y-.085)>.15&&ray(asphalt,p,y),'real supported asphalt at '+d+'/'+f)}
 for(const f of [-1,1]){const p=at(d,f*(foot-.35)),y=bbsPublicConnectorGround(p.x,p.z,.18,true);assert(y!==null&&ray(walk,p,y),'real supported pedestrian pavement at '+d+'/'+f)}
}
for(const d of [25,65,150,220,340,450]){
 const a=at(d);assert.equal(bbsStationConnectorAt(a.x,a.z).surfaceY,.24+bbsNorthBridgeBusRise(a.x,a.z))
}
assert(mark.geometry.attributes.position.count>1000)
r.release();console.log('PASS widened BBS approach, connected asphalt and pavement edges, fixed bridge grade, real raycast and exact driving clearance.')
