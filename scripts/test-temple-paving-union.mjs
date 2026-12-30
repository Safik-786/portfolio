import assert from 'node:assert/strict'
import * as THREE from 'three'
import {templePathRects,templeBypassRects,unionTemplePathRects} from '../src/three-world/templePavingLayout.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {TEMPLE_MAPPED_LANDMARKS} from '../src/three-world/templePrecinctReference.js'
import {TEMPLE_SITE} from '../src/three-world/templeSiteLayout.js'
const raw=templePathRects(TEMPLE_SITE.halfWidth,TEMPLE_SITE.halfDepth),safe=unionTemplePathRects(raw),overlap=(a,b)=>Math.min(a.x1,b.x1)>Math.max(a.x0,b.x0)&&Math.min(a.z1,b.z1)>Math.max(a.z0,b.z0)
assert(raw.some((a,i)=>raw.slice(i+1).some(b=>overlap(a,b))),'preexisting coplanar crossings')
assert(safe.every((a,i)=>safe.slice(i+1).every(b=>!overlap(a,b))),'no coplanar positive area intersections')
const xs=[...new Set(raw.flatMap(q=>[q.x0,q.x1]))].sort((a,b)=>a-b),zs=[...new Set(raw.flatMap(q=>[q.z0,q.z1]))].sort((a,b)=>a-b),inRect=(q,x,z)=>x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1
for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const x=(xs[i]+xs[i-1])/2,z=(zs[j]+zs[j-1])/2;assert.equal(safe.some(q=>inRect(q,x,z)),raw.some(q=>inRect(q,x,z)),'exact original footprint')}
const root=new THREE.Group(),model=makeDistrictGeometry(root,METRO_STATIONS.filter(s=>s.id==='heritage')),site=model.districts[0],m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3()
const rawBypass=templeBypassRects(TEMPLE_MAPPED_LANDMARKS.snanBedi),safeBypass=unionTemplePathRects(rawBypass)
assert(rawBypass.some((a,i)=>rawBypass.slice(i+1).some(b=>overlap(a,b))));assert(safeBypass.every((a,i)=>safeBypass.slice(i+1).every(b=>!overlap(a,b))))
const actual=[],actualBypass=[]
model.districtRoot.traverse(o=>{if(!o.isInstancedMesh||o.material.color.getHex()!==0xa69279) return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.decompose(p,q,scale);const group=Math.abs(p.y-site.y-.062)<1e-4?actual:Math.abs(p.y-site.y-.079)<1e-4?actualBypass:null;if(group&&Math.abs(scale.y-.025)<1e-4)group.push({x0:p.x-site.x-scale.x/2,x1:p.x-site.x+scale.x/2,z0:p.z-site.z-scale.z/2,z1:p.z-site.z+scale.z/2})}})
assert.equal(actual.length,safe.length);for(const a of safe)assert(actual.some(b=>Object.keys(a).every(k=>Math.abs(a[k]-b[k])<1e-4)))
assert.equal(actualBypass.length,safeBypass.length);for(const a of safeBypass)assert(actualBypass.some(b=>Object.keys(a).every(k=>Math.abs(a[k]-b[k])<1e-4)))
root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(new THREE.Vector3(site.x,site.y+1,site.z+73),new THREE.Vector3(0,-1,0))
assert(ray.intersectObject(model.districtRoot,true).some(h=>Math.abs(h.point.y-site.y-.0745)<.002),'visible raised stripe at intersection')
model.release()
console.log('PASS exact original paving union, no overlapping top faces, actual scene instance geometry and stable walk surface:',raw.length,'original strips →',safe.length,'non-overlapping rectangles in same draw batch')
