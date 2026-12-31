import {airportApproach} from './airportLayout.js'
import * as THREE from 'three'
import {pedestrianAccessRoutes,metroAccessRoutes} from './metroAccess.js'
import {roadClearance} from './roadLayout.js'

export function makeMetroAccessPaths(parent,heightAt,stream){
 const root=new THREE.Group();root.name='Open station pedestrian access paths';parent.add(root)
 const stone=new THREE.MeshStandardMaterial({color:0xdad1b8,roughness:.93,side:THREE.DoubleSide})
 const foundation=new THREE.MeshStandardMaterial({color:0x686d70,roughness:.82,side:THREE.DoubleSide})
 const satin=new THREE.MeshStandardMaterial({name:'Satin metallic non-slip access tiles',color:0xb4bcc0,metalness:.42,roughness:.59,side:THREE.DoubleSide})
 const satinAlt=new THREE.MeshStandardMaterial({name:'Alternative satin metallic access tiles',color:0xa4adb1,metalness:.39,roughness:.65,side:THREE.DoubleSide})
 const stationIds=new Set(metroAccessRoutes.map(r=>r.station))
 const make=(buffer,mat,name)=>{if(!buffer.indices.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(buffer.pos,3));geo.setIndex(buffer.indices);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.receiveShadow=true;root.add(mesh)}
 const buffer=()=>({pos:[],indices:[]})
 const quad=(buf,pts)=>{const k=buf.pos.length/3;buf.pos.push(...pts.flat());buf.indices.push(k,k+1,k+2,k+1,k+3,k+2)}
 // The station approach is a broad continuous terrain-conforming slab with
 // real thin metallic tile geometry and visible side faces. Roads stay clear.
 for(const route of pedestrianAccessRoutes){
  if(!stream){buildRoute(route);continue}
  const bounds=new THREE.Box3()
  for(const [x,z] of route.points)bounds.expandByPoint(new THREE.Vector3(x,0,z))
  bounds.expandByVector(new THREE.Vector3(4,100,4))
  stream.defer(bounds,()=>buildRoute(route))
 }
 function buildRoute(route){
  const isStation=stationIds.has(route.station),base=buffer(),tileA=buffer(),tileB=buffer()
  for(let i=1;i<route.points.length;i++){
   const a=route.points[i-1],b=route.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   if(len<.01)continue
   const n=Math.ceil(len/(isStation?.72:.85)),nx=dz/len,nz=-dx/len,half=isStation?2.7:1.25,cols=isStation?8:1
   const point=(u,v,h)=>{const x=a[0]+dx*u+nx*v,z=a[1]+dz*u+nz*v;return [x,heightAt(x,z)+h,z]}
   for(let j=0;j<n;j++){
    const u0=j/n,u1=(j+1)/n,t=(u0+u1)/2,x=a[0]+dx*t,z=a[1]+dz*t
    if(roadClearance(x,z)>-.15||route.station.startsWith('airport')&&airportApproach(x,z,.04))continue
    if(!isStation){quad(base,[point(u0,-half,.034),point(u0,half,.034),point(u1,-half,.034),point(u1,half,.034)]);continue}
    for(let c=0;c<cols;c++){
     const v0=-half+2*half*c/cols,v1=-half+2*half*(c+1)/cols
     const pts=[point(u0,v0,.03),point(u0,v1,.03),point(u1,v0,.03),point(u1,v1,.03)]
     // Never pave across the drivable road, even when a wide pad meets a curb.
     if(pts.some(p=>roadClearance(p[0],p[2])>-.03))continue
     quad(base,pts)
     const gap=.008/len,vgap=.009
     quad((j+c)%2?tileA:tileB,[point(u0+gap,v0+vgap,.036),point(u0+gap,v1-vgap,.036),point(u1-gap,v0+vgap,.036),point(u1-gap,v1-vgap,.036)])
     for(const v of [v0,v1])if(c===0&&v===v0||c===cols-1&&v===v1)quad(base,[point(u0,v,.03),point(u0,v,-.14),point(u1,v,.03),point(u1,v,-.14)])
    }
   }
  }
  make(base,isStation?foundation:stone,route.station+' solid pedestrian approach foundation')
  if(isStation){make(tileA,satin,route.station+' brushed metal approach tiles');make(tileB,satinAlt,route.station+' alternate metal approach tiles')}
 }
 return root
}
