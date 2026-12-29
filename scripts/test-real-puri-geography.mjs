import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {PURI_ROADS,PURI_TEMPLE,PURI_BEACH_SHORE,PURI_ANCHORS,PURI_PARKING,PURI_WATER,PURI_BUILDINGS,SAFFIX_PROPOSED,SAFFIX_DRIVEWAY,routeBetween,GEOGRAPHY_ROUTES,buildGeographyRoute,poseOnPath,trafficRoutes,REGIONAL_HIGHWAY_POINTS,compactOdishaPoint} from '../src/three-world/geography/realPuriNetwork.js'
import {createGeographyScene} from '../src/three-world/geography/geographyScene.js'
assert(PURI_ROADS.length>250)
assert(PURI_BUILDINGS.length>500&&PURI_BUILDINGS.length<=1100)
assert(PURI_BUILDINGS.every(b=>b.height>=3&&b.height<=30))
assert(PURI_TEMPLE.x<PURI_BEACH_SHORE.x&&PURI_TEMPLE.z<PURI_BEACH_SHORE.z,'temple is geographically northwest of beach')
assert(PURI_PARKING.length>=2&&PURI_PARKING.every(p=>p.access.distance<20),'mapped parking within road-access distance')
assert(PURI_WATER.find(w=>w.name==='Dhaudia River'),'mapped Mangala river')
assert(SAFFIX_PROPOSED.z<PURI_WATER.filter(w=>w.kind==='coast').flatMap(w=>w.points).find(p=>Math.abs(p.x-SAFFIX_PROPOSED.x)<300)?.z,'tower inland from coast')
assert(SAFFIX_DRIVEWAY.distance>20,'fictional tower massing does not occupy main road')
assert(routeBetween('west','gateway')&&routeBetween('gateway','west'),'Ring Road both ways')
assert(routeBetween('east','bypass')&&routeBetween('bypass','east'),'east coastal access both ways')
assert(routeBetween('bypass','highway')&&routeBetween('highway','bypass'),'bypass connects to northbound NH316 via mapped public road')
assert.deepEqual(REGIONAL_HIGHWAY_POINTS[0],PURI_ANCHORS.highway)
assert.equal(compactOdishaPoint({x:100,z:-1000}).z,-1000,'Puri scale unchanged')
assert(compactOdishaPoint({x:100,z:-54000}).z>-35000,'rural intervals removed')
for(const r of GEOGRAPHY_ROUTES){const route=buildGeographyRoute(r.id);assert(route?.length>0,r.id);for(const frac of [0,.24,.5,.91,1]){const p=poseOnPath(route,route.length*frac);assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.heading),r.id)}}
assert(buildGeographyRoute('bhubaneswar').length<35000,'compact highway significantly shorter')
for(const path of trafficRoutes())assert(Math.hypot(path.points[0].x-path.points.at(-1).x,path.points[0].z-path.points.at(-1).z)<.01,'traffic forms closed directed loops')
const scene=new THREE.Scene(),model=createGeographyScene(scene),route=buildGeographyRoute('east')
assert.equal(model.trafficCount,24)
for(let i=0;i<20;i++)model.update(.033,poseOnPath(route,i*20))
let instanced=0,triangles=0;model.root.traverse(o=>{if(o.isMesh){assert(Number.isFinite(o.geometry.attributes.position.array[0]));if(o.isInstancedMesh)instanced++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}})
assert(instanced>=3);assert(triangles<400000,'bounded geometry')
model.release();assert.equal(scene.children.length,0)
console.log('Real Puri OSM network, both NH316 access routes, beach/temple parking, river, tower placement, compressed highway, 24 batched traffic cars and cleanup PASS',triangles,'triangles')

const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{const {default:Preview}=await vite.ssrLoadModule('/src/three-world/geography/PuriGeographyPreview.jsx');const html=renderToStaticMarkup(createElement(Preview));for(const r of GEOGRAPHY_ROUTES)assert(html.includes('value="'+r.id+'"'),r.id);assert(html.includes('Real Puri · geography preview'));assert(html.includes('24 traffic vehicles'));assert(html.includes('Expand geographic map'));console.log('Geography preview entry UI PASS')}finally{await vite.close()}
