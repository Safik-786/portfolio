import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMetro} from '../src/three-world/metroGeometry.js'
import {METRO_STATIONS,METRO_LIFT_LATERAL,METRO_LIFT_SHAFT_HALF,stationPoint,metroStreetRampHeight} from '../src/three-world/metroLayout.js'
const root=new THREE.Group(),heightAt=(x,z)=>Math.sin(x*.009)*.5+Math.cos(z*.006)*.5,metro=makeMetro(root,{terrainHeight:heightAt})
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const station of METRO_STATIONS){
 const st=metro.stations[station.index]
 assert(st.group.getObjectByName('Panoramic station lift shaft'))
 assert(st.liftCabin.getObjectByName('Saffix luxury lift ceiling ring'))
 const shaft=st.group.getObjectByName('Panoramic station lift shaft');assert(shaft.scale.x>=1.4&&shaft.scale.z>=1.6)
 const floor=(lateral,along,y)=>{const p=stationPoint(station,lateral,along);ray.set(new THREE.Vector3(p.x,y+.10,p.z),down);ray.far=.20;const hits=ray.intersectObject(st.group,true);assert(hits.length,station.name+' continuous floor at '+lateral+','+along);assert(Math.abs(hits[0].point.y-y)<.085,station.name+' no floor step '+hits[0].point.y+' vs '+y)}
 for(const [frac,y,side] of [[0,st.streetHeight,1],[1,station.y,-1]]){
  metro.setLift(station.index,frac,1);root.updateMatrixWorld(true)
  for(const door of [...st.landingDoors,...st.cabinDoors])assert(Math.abs(door.panel.position.z-door.z-(door.side===side?door.sign*.56:0))<.001)
  const end=side===1?10.1:2.35
  for(let lat=METRO_LIFT_LATERAL;side*(end-lat)>0;lat+=side*.045)floor(lat,20,y)
  for(const x of [-1.30,0,1.30])for(const z of [-1.62,0,1.62])floor(METRO_LIFT_LATERAL+x,20+z,y)
  // Real open-door passage at standing torso and head height; no hidden glass.
  for(const height of [.85,1.55,2.1])for(const along of [19.55,20,20.45]){
   const start=stationPoint(station,side===1?8.5:3.0,along),end=stationPoint(station,METRO_LIFT_LATERAL,along),v=new THREE.Vector3(start.x,y+height,start.z),d=new THREE.Vector3(end.x-start.x,0,end.z-start.z)
   ray.set(v,d.clone().normalize());ray.far=d.length()-.03;const hits=ray.intersectObject(st.group,true);assert(!hits.length,station.name+' door passage obstructed '+hits.map(h=>h.object.name).slice(0,3))
  }
 }
 metro.setLift(station.index,0,1);root.updateMatrixWorld(true)
 for(let x=10.2;x<12.99;x+=.20)floor(x,20,metroStreetRampHeight(station,x,20,st.streetHeight,heightAt))
 console.log(station.name,'solid cabin and threshold floor; open doors and ramp geometry verified')
}
