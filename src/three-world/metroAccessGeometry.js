import * as THREE from 'three'
import {pedestrianAccessRoutes} from './metroAccess.js'
import {roadClearance} from './roadLayout.js'

export function makeMetroAccessPaths(parent,heightAt){
 const root=new THREE.Group();root.name='Open station pedestrian access paths';parent.add(root)
 const stone=new THREE.MeshStandardMaterial({color:0xdad1b8,roughness:.93,side:THREE.DoubleSide})
 // Low-profile paved ribbon follows existing terrain and plaza surfaces;
 // the bare road and its existing sidewalk are not resurfaced.
 for(const route of pedestrianAccessRoutes){
  const pos=[],indices=[]
  for(let i=1;i<route.points.length;i++){
   const a=route.points[i-1],b=route.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   if(len<.01)continue
   const n=Math.ceil(len/.85),nx=dz/len,nz=-dx/len
   for(let j=0;j<n;j++){
    const t=(j+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t
    if(roadClearance(x,z)>-.15)continue
    const k=pos.length/3
    for(const u of [j/n,(j+1)/n])for(const side of [-1,1]){
     const px=a[0]+dx*u+nx*side*1.25,pz=a[1]+dz*u+nz*side*1.25
     pos.push(px,heightAt(px,pz)+.034,pz)
    }
    indices.push(k,k+1,k+2,k+1,k+3,k+2)
   }
  }
  if(!indices.length)continue
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals()
  const mesh=new THREE.Mesh(g,stone);mesh.name=route.station+' station paved approach';mesh.receiveShadow=true;root.add(mesh)
 }
 return root
}
