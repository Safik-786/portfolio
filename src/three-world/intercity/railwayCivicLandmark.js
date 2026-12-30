import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {INDIA_FLAG} from './railwayCivicLayout.js'

// Artistic geographic silhouette, not a political or navigation map.
const outline=[[-.83,1.72],[-.55,2.06],[-.34,2.22],[-.04,2.10],[.12,1.9],[.03,1.63],[.29,1.36],[.42,1.08],[.73,.76],[1.02,.62],[1.32,.72],[1.62,1.00],[1.86,.87],[1.78,.57],[1.51,.35],[1.57,.12],[1.31,.27],[1.13,.40],[.91,.38],[.76,.10],[.59,-.14],[.46,-.48],[.22,-.88],[.06,-1.27],[-.17,-1.67],[-.45,-1.32],[-.62,-.93],[-.83,-.5],[-.96,-.14],[-1.20,.03],[-1.36,.30],[-1.12,.52],[-1.37,.77],[-1.13,.99],[-1.02,1.23],[-.83,1.46]]
const saffron=[255,153,51],white=[255,255,255],green=[19,136,8],navy=[0,0,128]
let flagAsset=null,flagUsers=0
// Node and browser produce exactly the same 3:2 tricolour with navy Chakra.
// DataTexture starts from the bottom: green, white, saffron on the pole.
export function makeNationalFlagTexture(){
 const width=384,height=256,bytes=new Uint8Array(width*height*4),radius=height/6*.91,outer=radius*.94
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const yn=(y+.5)/height,dx=x+.5-width/2,dy=y+.5-height/2,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx)*INDIA_FLAG.spokes/(2*Math.PI),spokeDistance=Math.abs(Math.sin((a-Math.round(a))*Math.PI*2/INDIA_FLAG.spokes))*r
  const chakra=r<=radius&&(r>outer||r<radius*.09||spokeDistance<.66&&r<outer),color=yn<1/3?green:yn>2/3?saffron:chakra?navy:white,i=(y*width+x)*4
  bytes[i]=color[0];bytes[i+1]=color[1];bytes[i+2]=color[2];bytes[i+3]=255
 }
 const tex=new THREE.DataTexture(bytes,width,height,THREE.RGBAFormat);tex.name='India national tricolour · 24-spoke navy Ashoka Chakra';tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;return tex
}
function acquireFlag(){if(!flagAsset)flagAsset=makeNationalFlagTexture();flagUsers++;return flagAsset}
function releaseFlag(){if(--flagUsers===0){flagAsset.dispose();flagAsset=null}}
// One fabric mesh, animated only when rendered and capped at 20 Hz. No
// per-frame objects or material creation; the hoist edge stays attached.
export function makeNationalFlag({width=INDIA_FLAG.width,height=INDIA_FLAG.height}={}){
 const geo=new THREE.PlaneGeometry(width,height,32,12),position=geo.attributes.position,uv=geo.attributes.uv
 position.setUsage(THREE.DynamicDrawUsage);geo.attributes.normal.setUsage(THREE.DynamicDrawUsage)
 const material=new THREE.MeshStandardMaterial({name:'Woven Indian flag cloth',map:acquireFlag(),side:THREE.DoubleSide,roughness:.96,metalness:0})
 const mesh=new THREE.Mesh(geo,material);mesh.name='Indian national flag · flying tricolour';let last=-Infinity,released=false
 function updateFlag(time){
  for(let i=0;i<position.count;i++){
   const u=uv.getX(i),v=uv.getY(i),ease=u*u*(3-2*u),t=time*1.75
   const ripple=ease*height*(.13*Math.sin(u*8.8-t)+.035*Math.sin(u*16.3-t*1.61+v*2.4)),droop=ease*height*(.065+.025*Math.sin(u*7.1-t*.8))
   position.setXYZ(i,width*u,height*(v-.5)-droop,ripple)
  }
  position.needsUpdate=true;geo.computeVertexNormals()
 }
 updateFlag(0);geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(width/2,-height*.025,0),Math.hypot(width/2,height*.61,height*.19)+.3)
 mesh.onBeforeRender=()=>{const seconds=performance.now()/1000;if(seconds-last<.05)return;updateFlag(seconds);last=seconds}
 return {mesh,updateFlag,release(){if(released)return;released=true;mesh.removeFromParent();mesh.onBeforeRender=()=>{};geo.dispose();material.dispose();releaseFlag()}}
}
// Static foundations, flowers and monument share two vertex-colour meshes;
// the cloth is a third draw call per station. No heavy shaders or lights.
export function makeRailwayCivicLandmark(site){
 const root=new THREE.Group();root.name='Railway national flag plaza and India monument';root.position.set(site.x,0,site.z)
 const solids=[],metal=[]
 function add(group,geometry,color,x,y,z){geometry.translate(x,y,z);const geo=geometry.index?geometry.toNonIndexed():geometry;if(geo!==geometry)geometry.dispose();const c=new THREE.Color(color),values=new Float32Array(geo.attributes.position.count*3);for(let i=0;i<values.length;i+=3){values[i]=c.r;values[i+1]=c.g;values[i+2]=c.b}geo.setAttribute('color',new THREE.BufferAttribute(values,3));geo.deleteAttribute('uv');group.push(geo)}
 const box=(color,x,y,z,w,h,d)=>add(solids,new THREE.BoxGeometry(w,h,d),color,x,y,z)
 const cyl=(color,x,y,z,r1,r2,h,group=solids)=>add(group,new THREE.CylinderGeometry(r1,r2,h,18),color,x,y,z)
 const height=site.poleHeight??INDIA_FLAG.hoistHeight,width=height<35?12:INDIA_FLAG.width,flagHeight=width/1.5
 cyl(0xa7a69d,0,.11,0,1.88,1.90,.22);cyl(0x535950,0,.28,0,1.57,1.69,.24);cyl(0x6e593c,0,.43,0,1.44,1.44,.1)
 cyl(0xd4d5d2,0,.48,0,.43,.62,.40,metal);cyl(0xb5bbc0,0,height/2,0,.125,.235,height,metal);cyl(0xd9dbd6,0,height+.08,0,.21,.21,.16,metal);add(metal,new THREE.SphereGeometry(.215,12,8),0xc5ad71,0,height+.3,0)
 for(let i=0;i<20;i++){const a=i*Math.PI*2/20,x=Math.cos(a)*1.14,z=Math.sin(a)*1.14;add(solids,new THREE.IcosahedronGeometry(.19,0),0x4d7448,x,.61,z);add(solids,new THREE.IcosahedronGeometry(.105,0),i%3===0?0xf5edd8:0xef9c32,x,.78,z)}
 const flag=makeNationalFlag({width,height:flagHeight});flag.mesh.position.set(.145,height-flagHeight/2-.10,0);root.add(flag.mesh)
 // Separate bronze artwork on a solid granite plinth, not on the flag.
 box(0xb2b1a5,5.5,.12,0,4.3,.24,1.8);box(0x46534c,5.5,.60,0,3.95,.74,1.50);box(0xd1b77b,5.5,1.02,.02,3.95,.1,1.49)
 const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)))
 add(metal,new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1,steps:1}),0xc7a66a,5.5,2.77,-.06)
 for(const [x,y] of [[-1.20,-.92],[1.1,-1.48],[1.13,-1.70]])add(metal,new THREE.SphereGeometry(.067,8,6),0xc7a66a,5.5+x,2.77+y,.05)
 for(const [parts,opts,name] of [[solids,{roughness:.86,metalness:.03},'Civic plaza stone, flower bed and India map foundation'],[metal,{roughness:.47,metalness:.55},'Tall flagpole and India silhouette monument']]){
  const geo=mergeGeometries(parts);parts.forEach(p=>p.dispose());const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({...opts,vertexColors:true}));m.name=name;root.add(m)
 }
 let released=false
 return {root,flag,release(){if(released)return;released=true;flag.release();for(const mesh of root.children){mesh.geometry?.dispose();mesh.material?.dispose()}root.removeFromParent()}}
}
