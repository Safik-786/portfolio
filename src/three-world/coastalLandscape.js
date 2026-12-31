import {airportReserved,airportTerrainExtension} from './airportLayout.js'
import * as THREE from 'three'
import {MATURE_TREE_ROOT_DIAMETER} from './matureVegetation.js'
import {BEACH_ROAD_Z,ROAD_HALF,SIDEWALK,CROSS_X,boardwalkX,roadReserved} from './roadLayout.js'
import {METRO_STATIONS,metroReserved} from './metroLayout.js'
import {fuelStopReserved} from './fuelStationLayout.js'
import {districtReserved,templeSkylineHeight} from './districtLayout.js'
import {metroAccessContains} from './metroAccess.js'
import {tourismReserved} from './tourismLayout.js'

// A resort landscape built for the moving lift's elevated perspective.
// The land, buildings, foliage and ocean are geometry; the sky and sand
// use CC0 photographic assets from Poly Haven.
export const shore=x=>113+8*Math.sin(x*.022)+2.5*Math.sin(x*.067)+1.3*Math.sin(x*.16)
const smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b)
export const heightAt=(x,z)=>{
 const inland=shore(x)-z
 const rise=smooth(2,30,inland)*(.7+.55*Math.sin(x*.04+z*.066)+.35*Math.cos(x*.08-z*.09))
 const base=-.18+rise + .18*Math.sin(x*.12)*smooth(4,15,inland)
 const foundation=Math.exp(-((x/12)**2+((z-30)/13)**2))
 return THREE.MathUtils.lerp(-.22+smooth(-2,8,inland)*.34,base,smooth(3,22,inland))*(1-foundation)-.20*foundation
}
// Nearby road, terrain and collision probes repeatedly sample the same
// triangles. Keep a bounded cache of their exact double-precision corners.
function cellSampler(width,dx,dz,sample){
 const keys=new Int32Array(1024).fill(-1),corners=new Float64Array(4096)
 return (ix,iz,x0,z0,fx,fz)=>{
  const key=iz*width+ix,slot=key&1023,i=slot*4
  if(keys[slot]!==key){
   corners[i]=sample(x0,z0)
   corners[i+1]=sample(x0,z0+dz)
   corners[i+2]=sample(x0+dx,z0+dz)
   corners[i+3]=sample(x0+dx,z0)
   keys[slot]=key
  }
  const a=corners[i],b=corners[i+1],c=corners[i+2],d=corners[i+3]
  return fx+fz<=1?a+(d-a)*fx+(b-a)*fz:c+(b-c)*(1-fx)+(d-c)*(1-fz)
 }
}
const nearSample=cellSampler(260,1400/260,1000/250,heightAt)
// Exact triangular interpolation of the near terrain mesh: the avatar
// follows the rendered sand rather than the unsampled height function.
export function sampledCoastalHeight(x,z){
 const dx=1400/260,dz=1000/250,gx=THREE.MathUtils.clamp((x+700)/dx,0,260),gz=THREE.MathUtils.clamp((z+817)/dz,0,250)
 const ix=Math.min(259,Math.floor(gx)),iz=Math.min(249,Math.floor(gz)),fx=gx-ix,fz=gz-iz
 const x0=-700+ix*dx,z0=-817+iz*dz
 return nearSample(ix,iz,x0,z0,fx,fz)
}
// Exact sampling on the expanded far terrain for station streets, support
// columns and the airport approach; never clamp distant players to the
// nearest edge of the original detailed beach surface.
const farTerrainY=(x,z)=>heightAt(x,z)-THREE.MathUtils.lerp(.75,.04,smooth(0,40,Math.max(Math.abs(x)-700,-817-z)))
const farSample=cellSampler(132,2640/132,1510/76,farTerrainY)
export function worldGroundHeight(x,z){
 if(x>=-700&&x<=700&&z>=-817&&z<=183)return sampledCoastalHeight(x,z)
 if((x<-1320||z<-1345)&&airportTerrainExtension(x,z))return farTerrainY(x,z)
 const dx=2640/132,dz=1510/76,gx=THREE.MathUtils.clamp((x+1320)/dx,0,132),gz=THREE.MathUtils.clamp((z+1345)/dz,0,76)
 const ix=Math.min(131,Math.floor(gx)),iz=Math.min(75,Math.floor(gz)),fx=gx-ix,fz=gz-iz
 const x0=-1320+ix*dx,z0=-1345+iz*dz
 return farSample(ix,iz,x0,z0,fx,fz)
}
const transportReserved=(x,z,margin=0)=>tourismReserved(x,z,margin)||metroAccessContains(x,z,margin)||fuelStopReserved(x,z,margin)||districtReserved(x,z,margin)||metroReserved(x,z,margin+3.5)||METRO_STATIONS.some(s=>s.id!=='tower'&&Math.hypot(x-s.x,z-s.z)<margin+70)||airportReserved(x,z,margin)||(x>-910-margin&&x<-735+margin&&z>-1100-margin&&z<-470+margin)
export function makeCoastalLandscape(root,vegetation=null){
 const coastalObstacles=[],coastalSurfaces=[]
 // Explicit compact collision volumes for furnishings and tree trunks,
 // with walkable floor surfaces kept separate from solid objects.
 const obstacle=(x,z,w,d)=>coastalObstacles.push([x-w/2,x+w/2,z-d/2,z+d/2])
 const surface=(x,z,w,d,y)=>coastalSurfaces.push({x,z,w,d,y})
 const localRect=(g,x,z,w,d)=>{const a=g.rotation.y,cos=Math.cos(a),sin=Math.sin(a),sx=g.scale.x,sz=g.scale.z;return [g.position.x+x*sx*cos+z*sz*sin,g.position.z-x*sx*sin+z*sz*cos,Math.abs(w*sx*cos)+Math.abs(d*sz*sin),Math.abs(w*sx*sin)+Math.abs(d*sz*cos)]}
 const localObstacle=(g,x,z,w,d)=>obstacle(...localRect(g,x,z,w,d))
 const localSurface=(g,x,z,w,d,y)=>surface(...localRect(g,x,z,w,d),g.position.y+y*g.scale.y)
 let released=false
 const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...extra})
 const cube=new THREE.BoxGeometry()
 const box=(g,m,x,y,z,w,h,d)=>{const mesh=new THREE.Mesh(cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);g.add(mesh);return mesh}
 const loader=new THREE.TextureLoader()
 function texture(material,key,url,repeat,space){
  loader.load(url,t=>{if(released){t.dispose();return}t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.colorSpace=space;t.anisotropy=4;material[key]=t;material.needsUpdate=true},undefined,()=>{})
 }
 const terrainMat=mat(0xffffff,{vertexColors:true,roughness:.96})
 texture(terrainMat,'map',new URL('./assets/beach-diff.jpg',import.meta.url).href,[22,12],THREE.SRGBColorSpace)
 texture(terrainMat,'normalMap',new URL('./assets/beach-normal.jpg',import.meta.url).href,[22,12],THREE.NoColorSpace)
 texture(terrainMat,'roughnessMap',new URL('./assets/beach-rough.jpg',import.meta.url).href,[22,12],THREE.NoColorSpace)
 terrainMat.normalScale.set(.32,.32)
 const terrainGeometry=new THREE.PlaneGeometry(1400,1000,260,250);terrainGeometry.rotateX(-Math.PI/2)
 const position=terrainGeometry.attributes.position,colors=[]
 const wet=new THREE.Color('#a4977d'),sand=new THREE.Color('#f5e3bd'),dune=new THREE.Color('#d0c39b'),grass=new THREE.Color('#8aab76')
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i)-317,dist=shore(x)-z
  position.setXYZ(i,x,heightAt(x,z),z)
  const c=wet.clone().lerp(sand,smooth(-1,8,dist)).lerp(dune,smooth(15,32,dist)).lerp(grass,smooth(32,56,dist))
  c.multiplyScalar(.94+.06*Math.sin(x*.31+z*.17));colors.push(c.r,c.g,c.b)
 }
 position.needsUpdate=true;terrainGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrainGeometry.computeVertexNormals();const terrainMesh=new THREE.Mesh(terrainGeometry,terrainMat);terrainMesh.userData.sectionedGround=true;root.add(terrainMesh)
 // Far terrain underlays the detailed beach mesh, extending the land without
 // changing its existing shoreline, villas or restaurant. The two meshes
 // overlap below the original surface to avoid a visible seam.
 const farTerrainMaterial=mat(0xffffff,{vertexColors:true,roughness:.98})
 const farTerrainGeometry=new THREE.PlaneGeometry(2640,1510,132,76);farTerrainGeometry.rotateX(-Math.PI/2)
 const farPos=farTerrainGeometry.attributes.position,farColors=[]
 for(let i=0;i<farPos.count;i++){
  const x=farPos.getX(i),z=farPos.getZ(i)-590,dist=shore(x)-z
  const edge=Math.max(Math.abs(x)-700,-817-z),underlay=THREE.MathUtils.lerp(.75,.04,smooth(0,40,edge))
  farPos.setXYZ(i,x,heightAt(x,z)-underlay,z)
  const c=wet.clone().lerp(sand,smooth(-1,8,dist)).lerp(dune,smooth(15,32,dist)).lerp(grass,smooth(32,56,dist))
  c.multiplyScalar(.92+.08*Math.sin(x*.014+z*.011));farColors.push(c.r,c.g,c.b)
 }
 farPos.needsUpdate=true;farTerrainGeometry.setAttribute('color',new THREE.Float32BufferAttribute(farColors,3));farTerrainGeometry.computeVertexNormals()
 const farTerrain=new THREE.Mesh(farTerrainGeometry,farTerrainMaterial);farTerrain.name='Continuous distant coastal terrain';root.add(farTerrain)
 const timber=mat(0xc5a27e),wood=mat(0x906d4b),cream=mat(0xe6dbc7),dark=mat(0x3b433e,{roughness:.64}),windows=mat(0x34585e,{metalness:.26,roughness:.23,envMapIntensity:1.3}),roof=mat(0x59615b,{roughness:.76})
 texture(timber,'map',new URL('./assets/oak-diff.jpg',import.meta.url).href,[1,1],THREE.SRGBColorSpace)
 texture(timber,'normalMap',new URL('./assets/oak-normal.jpg',import.meta.url).href,[1,1],THREE.NoColorSpace);timber.normalScale.set(.23,.23)
 // Carefully staggered villas, with raised decks and sea-facing glazing.
 function villa(x,z,rotation,i){
  const a=new THREE.Group();a.position.set(x,heightAt(x,z),z);a.rotation.y=rotation;root.add(a)
  const w=5.8+(i%3)*.7,d=4.15,y=.42
  localObstacle(a,0,0,w+.15,d+.15);localSurface(a,0,0,w+.8,d+1.9,.37)
  box(a,wood,0,.19,0,w+.8,.36,d+1.9)
  for(const xx of [-1,1])for(const zz of [-1,1])box(a,dark,xx*w*.40,.13,zz*d*.40,.22,.27,.22)
  box(a,cream,0,y+1.35,0,w,2.65,d)
  box(a,timber,0,y+1.35,-d/2-.025,w,2.65,.055)
  for(let k=0;k<11;k++)box(a,timber,-w/2+.26+k*(w-.52)/10,y+1.35,d/2+.022,.048,2.6,.08)
  box(a,windows,0,y+1.4,d/2+.045,w*.76,2.08,.08)
  for(const k of [-1,0,1])box(a,dark,k*w*.255,y+1.4,d/2+.105,.05,2.10,.08)
  box(a,dark,0,y+.39,d/2+.11,w*.78,.055,.08);box(a,dark,0,y+2.46,d/2+.11,w*.78,.06,.08)
  // Hipped/gabled roof overhang, understated standing seam lines.
  for(const side of [-1,1]){
   const o=box(a,roof,side*w*.255,y+3.08,0,w*.57,.17,d+.85);o.rotation.z=-side*.29
   for(let k=0;k<7;k++){
    const seam=box(a,dark,side*w*.256,y+3.17,-(d+.6)/2+k*(d+.6)/6,w*.57,.024,.026);seam.rotation.z=-side*.29
   }
  }
  box(a,wood,0,y+.035,d/2+.48,w+.52,.085,1.15)
  for(let k=0;k<12;k++)box(a,timber,-w*.5+k*w/11,y+.088,d/2+.49,.035,.016,1.15)
  for(const xx of [-1,1]){
   box(a,timber,xx*w*.41,y+1.52,d/2+.84,.10,2.94,.10)
   box(a,wood,xx*w*.41,y+.68,d/2+.85,.08,.66,.08)
  }
  box(a,wood,0,y+2.94,d/2+.72,w*.9,.12,.16)
  box(a,wood,0,y+.66,d/2+1.02,w*.83,.055,.06)
  // Small terrace furniture, clean and restrained.
  box(a,cream,-w*.24,y+.18,d/2+.57,.77,.34,.67)
  box(a,cream,w*.24,y+.18,d/2+.57,.77,.34,.67)
  box(a,wood,0,y+.27,d/2+.60,.61,.53,.52)
  for(let k=0;k<3;k++)box(a,wood,0,.10+k*.095,d/2+1.23+k*.25,1.47,.16,.29)
 }
 const villas=[[-35,40,-.12],[-15,44,.10],[27,35,-.16],[39,76,.22],[-57,76,.12],[60,41,-.19],[-82,43,.32],[83,77,-.24]]
 villas.forEach(([x,z,r],i)=>{if(roadReserved(x,z,5.5))z+=16;if(!roadReserved(x,z,4.5))villa(x,z,r,i)})
 // Continuous timber pedestrian connection. It starts beside the exit,
 // crosses the coastal boulevard via a marked crosswalk and ends flush
 // with the jet-ski pier's front edge and deck elevation.
 const boardwalk=new THREE.Group();boardwalk.name='Connected beach-to-pier walkway';root.add(boardwalk)
 const dockStart=shore(CROSS_X)-8,dockHeight=.58
 for(let z=33.15;z<=dockStart+.08;z+=.34){
  if(Math.abs(z-BEACH_ROAD_Z)<ROAD_HALF+SIDEWALK+.17)continue
  const x=boardwalkX(z,dockStart),dx=(boardwalkX(z+.1,dockStart)-boardwalkX(z-.1,dockStart))/.2
  const natural=sampledCoastalHeight(x,z)+.12
  const y=THREE.MathUtils.lerp(natural,dockHeight,smooth(dockStart-8,dockStart,z))
  const plank=box(boardwalk,timber,x,y-.055,z,2.35,.11,.36);plank.rotation.y=Math.atan(dx);surface(x,z,2.42,.46,y)
 }
 // Full-width, flat landing at the final joint (no isolated extra deck).
 box(boardwalk,timber,CROSS_X,dockHeight-.065,dockStart-.22,2.8,.13,.65)
 surface(CROSS_X,dockStart-.22,2.8,.65,dockHeight)
 // Hardwood reclining loungers, generous canvas umbrellas and an open
 // beachfront restaurant with a distinct al-fresco dining terrace.
 const canvas=mat(0xf0e0c8,{side:THREE.DoubleSide,roughness:.95})
 const loungerWood=mat(0xb07643,{roughness:.72}),trimWood=mat(0x7b5838),linen=mat(0xf4e9d5)
 const umbrellaTop=mat(0xf2ddbb,{side:THREE.DoubleSide,roughness:.91})
 const cylinders=new THREE.CylinderGeometry(1,1,1,20)
 function cyl(g,m,x,y,z,r,h){const o=new THREE.Mesh(cylinders,m);o.position.set(x,y,z);o.scale.set(r,h,r);g.add(o);return o}
 function parasol(g,x,z,r=1.35,height=2.55){
  cyl(g,trimWood,x,height/2,z,.045,height)
  const hood=new THREE.Mesh(new THREE.ConeGeometry(r,.38,16,1,true),umbrellaTop);hood.position.set(x,height-.07,z);g.add(hood)
  cyl(g,trimWood,x,height+.16,z,.045,.08)
  for(let k=0;k<8;k++){
   const angle=k*Math.PI/4,spoke=box(g,trimWood,x+Math.cos(angle)*r*.50,height-.11,z+Math.sin(angle)*r*.50,r,.021,.019)
   spoke.rotation.y=-angle;spoke.rotation.z=-.12
  }
 }
 function sunLounger(g,x,z){
  for(const sx of [-1,1]){
   for(const sz of [-1,1])box(g,trimWood,x+sx*.36,.19,z+sz*.63,.085,.38,.09)
   box(g,loungerWood,x+sx*.36,.36,z,.10,.12,1.79)
  }
  for(let k=0;k<9;k++)box(g,loungerWood,x,.43,z-.02+k*.13,.70,.055,.10)
  const back=new THREE.Group();back.position.set(x,.66,z-.54);back.rotation.x=.60;g.add(back)
  for(const s of [-1,1])box(back,loungerWood,s*.36,0,0,.095,.07,.94)
  for(let k=0;k<8;k++)box(back,loungerWood,0,.02,-.42+k*.12,.69,.055,.09)
  box(g,canvas,x,.477,z+.18,.56,.055,.36)
 }
 function loungePair(x,z,rotation,i){
  if(roadReserved(x,z,3.2))return
  const g=new THREE.Group();g.name='Beach lounge pair '+i;g.position.set(x,heightAt(x,z),z);g.rotation.y=rotation;root.add(g)
  parasol(g,0,-.10,1.36,2.5)
  sunLounger(g,-.90,.53);sunLounger(g,.90,.53)
  box(g,loungerWood,0,.35,1.32,.48,.07,.46);box(g,trimWood,0,.17,1.32,.12,.34,.12)
  for(const side of [-1,1])localObstacle(g,side*.90,.53,.85,1.98)
  localObstacle(g,0,1.32,.48,.46);localObstacle(g,0,-.10,.12,.12)
 }
 const pairs=[[-47,shore(-47)-9,.17],[-37,shore(-37)-11,-.12],[-28,shore(-28)-8,.08],[-3,shore(-3)-8,-.1],[8,shore(8)-10,.08],[22,shore(22)-8,-.15],[34,shore(34)-11,.16],[46,shore(46)-8,-.08],[58,shore(58)-13,.19],[70,shore(70)-9,-.11]]
 pairs.forEach(([x,z,r],i)=>loungePair(x,z,r,i))
 // Open-air timber restaurant. Its restaurant pavilion sits behind the
 // terrace, so the outdoor tables and chairs have uninterrupted sea views.
 function diningChair(g,x,z,theta){
  const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=theta;g.add(a)
  for(const sx of [-1,1])for(const sz of [-1,1])box(a,trimWood,sx*.23,.23,sz*.22,.064,.46,.064)
  box(a,loungerWood,0,.47,0,.62,.10,.58)
  box(a,linen,0,.54,0,.56,.08,.52)
  box(a,trimWood,0,.97,.27,.64,.075,.075)
  for(const sx of [-1,1])box(a,loungerWood,sx*.28,.74,.27,.055,.49,.066)
  for(let k=0;k<5;k++)box(a,loungerWood,-.22+k*.11,.74,.274,.04,.44,.055)
 }
 function dining(g,x,z,i){
  const table=new THREE.Group();table.name='Al fresco dining table '+i;table.position.set(x,0,z);g.add(table)
  cyl(table,trimWood,0,.40,0,.085,.78);cyl(table,trimWood,0,.07,0,.43,.10)
  cyl(table,linen,0,.85,0,.70,.11)
  vegetation?.add(table,'small',0,.905,0,.25,i,true)
  for(let k=0;k<4;k++){const ang=k*Math.PI/2,xx=Math.sin(ang)*1.23,zz=Math.cos(ang)*1.23;diningChair(table,xx,zz,ang)}
  if(i%2===0)parasol(table,0,0,1.56,2.85)
 }
 const restaurantX=-13.5,restaurantZ=84.5,restaurantY=heightAt(restaurantX,restaurantZ)+.34
 const restaurant=new THREE.Group();restaurant.name='Wooden beachfront restaurant and terrace';restaurant.position.set(restaurantX,restaurantY,restaurantZ);root.add(restaurant)
 localObstacle(restaurant,0,-.65,19.6,7.6);localSurface(restaurant,0,4,22.4,17.4,.078)
 for(const x of [-7.8,-2.6,2.6,7.8])for(const z of [5,9.6])localObstacle(restaurant,x,z,3.05,3.05)
 // Broad timber deck with subtle plank seams and a graceful low staircase.
 box(restaurant,trimWood,0,-.17,4.0,22.6,.34,17.6)
 box(restaurant,timber,0,.032,4.0,22.4,.09,17.4)
 for(let i=0;i<40;i++)box(restaurant,loungerWood,-11.05+i*.57,.083,4,.018,.012,17.4)
 for(let n=0;n<3;n++)box(restaurant,loungerWood,0,-.03-n*.105,12.0+n*.28,5.0,.14,.30)
 // Hardwood pavilion, dark pitched canopy and an open front.
 box(restaurant,timber,0,2.07,-4.36,19.9,4.0,.18)
 for(const x of [-8,-3,3,8])box(restaurant,windows,x,2.18,-4.245,3.0,2.65,.075)
 for(const x of [-9.6,-4.8,0,4.8,9.6]){
  box(restaurant,trimWood,x,2.12,-3.93,.19,4.05,.19)
  box(restaurant,trimWood,x,2.12,2.93,.19,4.05,.19)
 }
 for(const side of [-1,1]){
  const canopy=box(restaurant,roof,0,4.62,-.5+side*2.0,21.2,.18,4.68);canopy.rotation.x=side*.19
  box(restaurant,loungerWood,0,4.10,side*4.23-.50,21.2,.16,.17)
  for(let k=0;k<12;k++)box(restaurant,timber,-10.1+k*1.83,3.96,side*3.91-.5,.07,.12,.3)
 }
 box(restaurant,timber,0,1.17,-2.8,8.6,1.94,1.35)
 box(restaurant,linen,0,2.21,-2.8,8.85,.18,1.52)
 // Eight generous dining settings on the outdoor deck.
 let tableIndex=0
 for(const x of [-7.8,-2.6,2.6,7.8])for(const z of [5.0,9.6])dining(restaurant,x,z,tableIndex++)
 for(const side of [-1,1]){
  for(const z of [3.2,8.0,11.5]){vegetation?.add(restaurant,'kentia',side*10.8,0,z,1.38,z,true)}
  box(restaurant,trimWood,side*11.1,.50,7.6,.065,.09,8.2)
 }

 // Extend the beach amenities to the east and west; only low wooden
 // architecture, beach sports, shaded seating and plants occupy the coast.
 const resortPavilions=[[-106,-.06],[108,.08]]
 for(const [x,r] of resortPavilions){
  const z=shore(x)-28,deck=restaurant.clone(true)
  deck.name='Coastal wooden restaurant '+(x<0?'west':'east')
  deck.position.set(x,heightAt(x,z)+.34,z);deck.rotation.y=r;deck.scale.setScalar(.88);root.add(deck)
  localObstacle(deck,0,-.65,19.6,7.6);localSurface(deck,0,4,22.4,17.4,.078)
  for(const dx of [-7.8,-2.6,2.6,7.8])for(const dz of [5,9.6])localObstacle(deck,dx,dz,3.05,3.05)
  for(const sx of [-1,1])for(const zz of [3,8])vegetation?.add(deck,'kentia',sx*10.8,0,zz,1.38,zz,true)
 }
 for(const x of [-178,-163,-145,-122,-91,-80,82,92,125,144,161,178]){
  loungePair(x,shore(x)-8-(Math.abs(x)%3),Math.sin(x*.03)*.12,100+Math.abs(x))
 }
 const courtSand=mat(0xe7cfa1,{roughness:1}),lineMat=mat(0xfff8e6,{roughness:.92}),netMat=mat(0x555b55,{roughness:.94}),postMat=mat(0x397b81,{roughness:.65})
 function volleyballCourt(x,z,index){
  if(roadReserved(x,z,9))z=Math.min(shore(x)-15,BEACH_ROAD_Z+ROAD_HALF+10)
  const court=new THREE.Group();court.name='Beach volleyball court '+index;court.position.set(x,heightAt(x,z)+.10,z);root.add(court)
  // Level raked-sand court, visible painted boundary and centre net.
  box(court,courtSand,0,-.12,0,18.6,.26,10.5);localSurface(court,0,0,18.6,10.5,.01)
  localObstacle(court,0,0,.22,9.55)
  for(const sign of [-1,1]){
   box(court,lineMat,sign*8,.02,0,.085,.025,8)
   box(court,lineMat,0,.02,sign*4,16,.025,.085)
   cyl(court,postMat,0,1.27,sign*4.7,.075,2.54)
   cyl(court,trimWood,0,.055,sign*4.7,.18,.11)
  }
  // 2.43m high net, visible woven grid and bright fabric top tape.
  for(let k=0;k<=10;k++)box(court,netMat,0,1.46+k*.096,0,.013,.015,9.35)
  for(let k=0;k<=48;k++)box(court,netMat,0,1.94,-4.63+k*.193,.016,.97,.012)
  box(court,lineMat,0,2.435,0,.045,.072,9.37)
  box(court,lineMat,0,1.46,0,.035,.045,9.37)
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.115,12,8),mat(0xf8ecdb));ball.position.set(3,.125,1.5);court.add(ball)
  // Small shaded spectator benches along the land-facing side.
  for(const side of [-1,1]){
   const bx=side*4.2,bz=-6.75;localObstacle(court,bx,bz,2.8,.80)
   box(court,loungerWood,bx,.46,bz,2.8,.13,.62)
   box(court,loungerWood,bx,.85,bz-.23,2.8,.45,.10)
   for(const dx of [-1.1,1.1])box(court,trimWood,bx+dx,.21,bz,.12,.42,.48)
  }
  parasol(court,0,-6.8,1.55,2.7);localObstacle(court,0,-6.8,.12,.12)
 }
 for(const [x,i] of [[-58,1],[58,2],[-151,3],[151,4]]){
  volleyballCourt(x,shore(x)-23,i)
 }
 // A few timber beach cabanas supply shade and keep the resort visually
 // open. Their low roofline never blocks the ocean or lift panorama.
 for(const x of [-194,-72,76,193]){
  const z=shore(x)-17;if(roadReserved(x,z,5))continue;const g=new THREE.Group();g.name='Wooden beach cabana';g.position.set(x,heightAt(x,z),z);root.add(g)
  box(g,timber,0,.14,0,5.2,.28,3.9);localSurface(g,0,0,5.2,3.9,.28)
  for(const side of [-1,1]){localObstacle(g,side*1.23,.20,.85,2.0);for(const end of [-1,1])localObstacle(g,side*2.35,end*1.65,.16,.16)}
  for(const sx of [-1,1])for(const sz of [-1,1])box(g,trimWood,sx*2.35,1.61,sz*1.65,.15,2.95,.15)
  for(const side of [-1,1]){const cap=box(g,roof,side*1.22,3.08,0,2.95,.16,4.4);cap.rotation.z=-side*.17}
  for(const sx of [-1,1])sunLounger(g,sx*1.23,.20)
 }
 // Licensed textured palm meshes, shared and batched by vegetation manager.
 function palm(x,z,h,seed){if(tourismReserved(x,z,1.5)||metroAccessContains(x,z,.6)||roadReserved(x,z,1.4)||z>33&&z<dockStart+1&&Math.abs(x-boardwalkX(z,dockStart))<2.2)return;vegetation?.add(root,'palm',x,heightAt(x,z),z,h,seed*1.71,true);obstacle(x,z,.50,.50)}
 const clusters=[[-40,50],[-22,65],[25,48],[47,61],[-62,63],[70,66],[-10,45],[10,69],[-87,66],[84,54],[-108,62],[108,62],[-141,68],[141,68],[-182,72],[182,72],[-216,68],[216,68]]
 for(let i=0;i<clusters.length;i++){
  const [x,z]=clusters[i]
  for(let j=0;j<3;j++)palm(x+Math.sin(i*3+j*2.3)*(2.5+j),z+Math.cos(i*2+j*1.7)*(2.5+j),6.8+((i*7+j*3)%5)*.77,i*3+j)
 }
 // Curated flowering shade trees outside the Saffix reception, away
 // from the exit ramp, road, parking and lift. Palms remain everywhere else.
 const botanicalSpots=[[-17,28,6.8,'ornamental'],[-23,18,7.4,'blossom'],[17,18,6.5,'ornamental'],[-18,42,6.6,'blossom'],[20,29,6.2,'ornamental'],[-30,26,7.8,'mature']]
 for(const [x,z,h,kind] of botanicalSpots){
  const w=h*MATURE_TREE_ROOT_DIAMETER,r=w*.5+.6
  if(transportReserved(x,z,r)||roadReserved(x,z,r)||coastalObstacles.some(([a,b,c,d])=>x+r>a&&x-r<b&&z+r>c&&z-r<d))continue
  vegetation?.add(root,kind,x,worldGroundHeight(x,z),z,h,(x+z)*.19,true);obstacle(x,z,w,w)
 }
 // Real hedge assets placed in small curated coastal groups instead of spheres.
 for(let i=0;i<26;i++){
  const x=-106+(i*37%212),z=shore(x)-26-(i*13%23)
  if(roadReserved(x,z,1.5)||z>33&&z<dockStart+1&&Math.abs(x-boardwalkX(z,dockStart))<2.3)continue
  vegetation?.add(root,'hedge',x,heightAt(x,z),z,.58+(i%3)*.15,i*.42,true);obstacle(x,z,.92,.75)
 }
 // Animated sea: oblique directional waves, layered Fresnel sky reflection,
 // turquoise shallows and irregular moving foam along the real coast.
 const waterGeometry=new THREE.PlaneGeometry(2640,1700,112,100);waterGeometry.rotateX(-Math.PI/2)
 const water=new THREE.ShaderMaterial({
  uniforms:{time:{value:0}},
  vertexShader:`
   uniform float time;varying vec3 vWorld;
   void main(){
    vec4 wp=modelMatrix*vec4(position,1.0);
    wp.y+=sin(wp.z*.20+wp.x*.07-time*1.3)*.10+sin(wp.x*.17-wp.z*.30+time*.9)*.055+sin(wp.z*.47+wp.x*.13-time*1.9)*.028;
    vWorld=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;
   }
  `,
  fragmentShader:`
   uniform float time;varying vec3 vWorld;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float coastNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   void main(){
    float shoreline=113.0+8.0*sin(vWorld.x*.022)+2.5*sin(vWorld.x*.067)+1.3*sin(vWorld.x*.16);
    float depth=vWorld.z-shoreline;if(depth<-.75)discard;
    float d=max(0.0,depth);
    vec2 p=vWorld.xz;
    float a=p.y*.20+p.x*.07-time*1.3,b=p.x*.17-p.y*.30+time*.9,c=p.y*.47+p.x*.13-time*1.9;
    vec2 gradient=vec2(.007*cos(a)+.010*cos(b)+.008*cos(c),.020*cos(a)-.017*cos(b)+.014*cos(c));
    gradient+=vec2(cos(p.x*1.1+p.y*.36+time*.8),sin(p.y*.93-p.x*.45-time*.9))*.035;
    vec3 N=normalize(vec3(-gradient.x,1.0,-gradient.y)),V=normalize(cameraPosition-vWorld);
    float fresnel=pow(1.0-clamp(dot(N,V),0.0,1.0),4.5);
    vec3 shallow=vec3(.075,.46,.41),deep=vec3(.018,.115,.23),sand=vec3(.63,.56,.38);
    vec3 col=mix(sand,shallow,smoothstep(-.6,7.0,depth));col=mix(col,deep,smoothstep(19.0,185.0,d));
    float organic=coastNoise(p*.13+vec2(time*.03,-time*.04));
    float breakers=pow(.5+.5*sin(d*.68+organic*5.0-time*1.75),14.0);
    float wetEdge=exp(-abs(depth-1.0-sin(time*.9+p.x*.036)*1.35)*1.6);
    float foam=clamp(wetEdge*.85+breakers*(1.0-smoothstep(5.0,34.0,depth))*(.28+.44*organic),0.0,.86);
    col=mix(col,vec3(.75,.89,.84),foam);
    col=mix(col,vec3(.24,.51,.61),fresnel*.56);
    float glint=pow(max(dot(reflect(-normalize(vec3(-.42,.78,.35)),N),V),0.0),90.0);
    col+=vec3(.28,.27,.23)*glint*(.5+.5*organic);
    float haze=smoothstep(240.0,1450.0,length(cameraPosition-vWorld));col=mix(col,vec3(.44,.63,.73),haze*.67);
    gl_FragColor=vec4(col,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 })
 const ocean=new THREE.Mesh(waterGeometry,water);ocean.position.set(0,.18,900);root.add(ocean)
 // The observation floor looks down over a contemporary low-density
 // coastal district: a few taller landmarks, mid-rise blocks, villas,
 // tiered roof gardens and a tree-lined boulevard. West/east skyline
 // remains distinct from the open sea to the north.
 const paving=mat(0xd1cbbd,{roughness:.9})
 const facade=[mat(0xd9d9ce),mat(0xc5c8c1),mat(0xe0d4c1),mat(0xa9b1ad)]
 const facadeGlass=[mat(0x456b78,{roughness:.23,metalness:.24,envMapIntensity:1.3}),mat(0x547b7d,{roughness:.19,metalness:.32,envMapIntensity:1.4}),mat(0x677f8b,{roughness:.22,metalness:.26})]
 const metalFrame=mat(0x5a6668,{metalness:.48,roughness:.42})
 const terraceGreen=mat(0x597b57,{roughness:.95})
 const concrete=mat(0xaaa69a,{roughness:.75})
 const cityY=1.65
 // All modern buildings and roads belong to the inland city, well behind
 // the wooden resort and coastal vegetation.
 const cityRoot=new THREE.Group();cityRoot.name='Inland city district';cityRoot.position.z=-84;root.add(cityRoot)
 // Ground each plinth on the lowest nearby terrain sample and keep its
 // footprint inside its building lot instead of a district-wide slab.
 function foundationBottom(x,z,w,d,top){
  let bottom=top-.32
  for(let ix=0;ix<=4;ix++)for(let iz=0;iz<=4;iz++)bottom=Math.min(bottom,worldGroundHeight(x+(ix/4-.5)*w,z+(iz/4-.5)*d)-.08)
  return bottom
 }
 function cityPedestal(x,z,w,d,top=cityY){
  const bottom=foundationBottom(x,z-84,w,d,top)
  box(cityRoot,paving,x,(top+bottom)/2,z,w,top-bottom,d)
 }
 // The drivable network is rendered exclusively by makeCoastalDrive.
 // Former skyline-only roads and lawns were fixed-height slabs: they cut
 // through live vehicles where they crossed the terrain-following road.
 // Keep the street trees, grounded and clear of the real road reservation.
 for(const side of [-1,1])for(let k=0;k<18;k+=2){
  const x=side*116-58+k*6.8,z=9.4
  if(!roadReserved(x,z-84,3)){const kind=k===4?'ornamental':k===10?'mature':k===14?'blossom':'street',h=kind==='street'?4.9+(k%3)*.32:6.8;vegetation?.add(cityRoot,kind,x,sampledCoastalHeight(x,z-84),z,h,k*.72,true);if(kind!=='street')obstacle(x,z-84,h*MATURE_TREE_ROOT_DIAMETER,h*MATURE_TREE_ROOT_DIAMETER)}
 }
 function modernBuilding(x,z,w,d,h,i){
  h=templeSkylineHeight(x,z-84,h)
  const group=new THREE.Group();group.name='Coastal skyline building '+i;group.position.set(x,cityY,z);cityRoot.add(group)
  const shell=facade[i%facade.length],glazing=facadeGlass[i%3],floors=Math.max(3,Math.floor(h/3.15)),fh=h/floors
  cityPedestal(x,z,w+4,d+4)
  // Base lobby with glass corner entrance and contrasting podium.
  box(group,concrete,0,.28,0,w+.8,.56,d+.8)
  box(group,shell,0,h/2,0,w,h,d)
  box(group,glazing,0,1.8,d/2+.055,w*.78,2.8,.10)
  box(group,metalFrame,0,3.25,d/2+.15,w+.40,.12,.70)
  box(group,metalFrame,0,3.4,0,w+.50,.14,d+.50)
  for(let floor=1;floor<floors;floor++){
   const y=floor*fh+fh*.47
   for(const side of [-1,1]){
    // Individual uninterrupted window bands with consistent slab edges.
    box(group,glazing,0,y,side*(d/2+.043),w-.93,fh*.70,.075)
    box(group,glazing,side*(w/2+.043),y,0,.075,fh*.70,d-.93)
    const slab=i%3===0?concrete:shell
    box(group,slab,0,y-fh*.43,side*(d/2+.075),w+.20,.13,.12)
    box(group,slab,side*(w/2+.075),y-fh*.43,0,.12,.13,d+.20)
    // Recessed corner balconies on mid-rise buildings.
    if(h<35&&floor%2===0){
     box(group,shell,side*w*.24,y-fh*.35,d/2+.56,w*.36,.16,1.08)
     box(group,metalFrame,side*w*.24,y-fh*.35+.48,d/2+1.04,w*.35,.075,.06)
    }
   }
  }
  // Architectural vertical mullions split the glass bands into believable bays.
  const bays=Math.max(3,Math.round(w/2.7)),baysZ=Math.max(3,Math.round(d/2.7))
  for(const side of [-1,1]){
   for(let k=1;k<bays;k++)box(group,i%3===1?shell:metalFrame,-w/2+k*w/bays,h/2+1.45,side*(d/2+.105),i%3===1?.19:.072,h-3,.13)
   for(let k=1;k<baysZ;k++)box(group,i%3===1?shell:metalFrame,side*(w/2+.105),h/2+1.45,-d/2+k*d/baysZ,.13,h-3,i%3===1?.19:.072)
  }
  box(group,shell,0,h+.33,0,w+.38,.66,d+.38)
  box(group,concrete,0,h+.70,0,w-.8,.08,d-.8)
  // Green roof and a compact penthouse volume create varied silhouettes.
  if(i%3===0){
   box(group,terraceGreen,-w*.27,h+.76,0,w*.36,.12,d*.74)
   box(group,terraceGreen,w*.27,h+.76,0,w*.36,.12,d*.74)
   box(group,shell,0,h+1.35,-d*.19,w*.25,1.28,d*.33)
   for(const s of [-1,1])box(group,metalFrame,s*(w/2-.25),h+.99,0,.09,.54,d-.48)
  }else if(i%3===1){
   box(group,shell,0,h+1.78,0,w*.58,3.1,d*.58)
   box(group,glazing,0,h+1.94,d*.29+.055,w*.50,1.85,.08)
   box(group,metalFrame,0,h+3.38,0,w*.63,.17,d*.63)
  }else{
   for(let k=0;k<4;k++)box(group,glazing,-w*.29+k*w*.18,h+.95,-d*.11,w*.14,.13,d*.54)
  }
 }
 const blocks=[
  [-63,-15,13,16,44],[-89,-19,16,15,27],[-119,-17,15,16,55],[-151,-17,18,17,37],
  [-65,-45,14,17,59],[-96,-48,13,16,38],[-129,-46,18,19,72],[-160,-44,15,16,48],
  [-71,22,14,12,22],[-109,21,12,13,31],[-142,21,14,12,18],
  [-88,38,12,12,55],[-117,39,15,13,69],[-149,39,15,13,48],[-180,49,13,12,66],[-112,55,10,10,34],
  [66,-16,15,17,42],[92,-18,14,16,60],[123,-18,18,16,34],[156,-17,13,17,52],
  [70,-45,16,14,29],[100,-46,15,18,49],[131,-46,18,17,76],[163,-43,15,15,45],
  [72,22,12,12,18],[112,21,14,13,28],[146,22,12,14,22],
 ]
 blocks.forEach((b,i)=>{if(!roadReserved(b[0],b[1]-84,Math.hypot(b[2]+4,b[3]+4)*.5+.75)&&!transportReserved(b[0],b[1]-84,Math.hypot(b[2]+4,b[3]+4)*.5))modernBuilding(...b,i)})
 // Low-rise contemporary houses with roof terraces, timber privacy screens
 // and landscaped courtyards transition the city toward the beachfront.
 function smallHouse(x,z,rot,i){
  const g=new THREE.Group();g.position.set(x,Math.max(cityY,heightAt(x,z-84)),z);g.rotation.y=rot;cityRoot.add(g)
  const w=6.8,d=5.25,h=i%3===0?5.75:3.25
  cityPedestal(x,z,w+2.8,d+2.4,g.position.y)
  box(g,facade[i%4],0,h/2,0,w,h,d)
  box(g,facadeGlass[i%3],-w*.20,1.45,d/2+.06,w*.46,2.25,.11)
  box(g,timber,w*.28,1.32,d/2+.075,w*.25,2.42,.12)
  box(g,dark,w*.21,1.25,d/2+.16,.82,2.35,.09)
  if(h>4){box(g,facadeGlass[i%3],0,4.22,d/2+.065,w*.76,1.78,.11);box(g,cream,0,3.19,d/2+.55,w+.15,.20,1.15)}
  box(g,cream,0,h+.20,0,w+.52,.4,d+.52)
  box(g,terraceGreen,-w*.30,h+.47,0,w*.28,.12,d*.70)
  box(g,timber,w*.23,h+.53,-d*.18,w*.38,.18,d*.44)
  box(g,paving,0,.09,d/2+.67,w+.10,.18,1.33)
 }
 for(const side of [-1,1])for(let i=0;i<8;i++){
  const x=side*(59+i*13.1),z=36+(i%2)*5.5
  if(blocks.some(b=>Math.abs(x-b[0])<b[2]/2+5&&Math.abs(z-b[1])<b[3]/2+5))continue
  if(!roadReserved(x,z-84,7)&&!transportReserved(x,z-84,7))smallHouse(x,z,side*(i%3-1)*.11,i+(side===1?8:0))
 }

 // Mid-distance and far skyline fill the lateral view past the existing
 // district. Each block is deliberately simplified and will share the
 // same few instance batches as the original architecture for mobile.
 const distanceFacades=[mat(0xc4c6bf),mat(0xa3b5b8),mat(0xd2c5b4),mat(0x9aabb5)]
 const distanceGlazing=[mat(0x527783,{roughness:.43,metalness:.12}),mat(0x66848c,{roughness:.50}),mat(0x7d969e,{roughness:.49})]
 const distantBuildings=new THREE.Group();distantBuildings.name='Extended coastal city skyline';root.add(distantBuildings)
 let seed=7193
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const skylineFootprints=[]
 function skylineBlock(x,z,w,d,h,i){
  h=templeSkylineHeight(x,z,h)
  if(roadReserved(x,z,Math.hypot(w+5,d+5)*.5+.75)||transportReserved(x,z,Math.hypot(w+5,d+5)*.5))return
  const y=worldGroundHeight(x,z)+.12,shell=distanceFacades[i%4],glass=distanceGlazing[i%3]
  const g=new THREE.Group();g.name='Distant district building '+i;g.position.set(x,y,z);distantBuildings.add(g)
  skylineFootprints.push({x,z,w,d,h})
  const bottom=foundationBottom(x,z,w+5,d+5,y+.11)-y
  box(g,paving,0,(.11+bottom)/2,0,w+5,.11-bottom,d+5)
  box(g,shell,0,h*.5,0,w,h,d)
  const bands=Math.min(12,Math.max(3,Math.floor(h/6)))
  // Continuous horizontal glazing strips, recessed behind limestone caps.
  for(let j=0;j<bands;j++){
   const level=(j+.55)*h/bands,band=h/bands*.65
   for(const side of [-1,1]){
    box(g,glass,0,level,side*(d*.5+.04),w*.88,band,.08)
    box(g,glass,side*(w*.5+.04),level,0,.08,band,d*.88)
   }
  }
  box(g,shell,0,h+.4,0,w+.65,.8,d+.65)
  if(i%4===0){
   box(g,shell,0,h+2.25,0,w*.60,3.7,d*.63)
   box(g,glass,0,h+3.6,0,w*.49,.7,d*.52)
  }else if(i%4===1){box(g,terraceGreen,0,h+.88,0,w*.62,.2,d*.60)}
  // Full-height vertical corner spines create a premium rhythm from afar.
  if(i%3===0)for(const side of [-1,1])box(g,shell,side*w*.31,h*.50,d*.50+.09,.42,h,.22)
 }
 // Nearest additions flank the existing districts; the irregular heights
 // and staggered setbacks retain a visible coast and an open ocean-facing
 // vista. The city continues inland behind them rather than ending at a
 // conspicuous rectangular terrain boundary.
 let skylineIndex=0
 for(const side of [-1,1]){
  for(let col=0;col<13;col++)for(let row=0;row<7;row++){
   const x=side*(208+col*46+(random()-.5)*9),z=-25-row*49+(random()-.5)*12
   if(row===0&&col%3===1)continue
   const w=17+random()*13,d=14+random()*14
   let h=20+random()*62
   if((col+row*3)%7===0)h+=38
   skylineBlock(x,z,w,d,h,skylineIndex++)
  }
  for(let col=0;col<5;col++)for(let row=0;row<11;row++){
   const x=side*(52+col*34+(random()-.5)*8),z=-158-row*53+(random()-.5)*10
   const h=20+random()*61+((col+row)%6===0?40:0)
   skylineBlock(x,z,14+random()*11,16+random()*13,h,skylineIndex++)
  }
 }
 // Extend the inhabited skyline well beyond the original driving loop.
 // Reserved station/district parcels remain clear for their designed buildings.
 for(const side of [-1,1])for(let col=0;col<4;col++)for(let row=0;row<15;row++){
  const x=side*(825+col*61+(random()-.5)*14),z=-75-row*76+(random()-.5)*15
  const w=20+random()*16,d=16+random()*17,h=12+random()*52
  skylineBlock(x,z,w,d,h,skylineIndex++)
 }
 for(let col=0;col<16;col++)for(let row=0;row<3;row++){
  const x=-660+col*87+(random()-.5)*16,z=-910-row*83+(random()-.5)*14
  skylineBlock(x,z,21+random()*15,19+random()*14,14+random()*44,skylineIndex++)
 }
 // No duplicate elevated skyline road mesh. The real city grid supplies
 // the continuous avenues, markings and sidewalks at the driving height.
 // Instance-batched architecture keeps the distant
 // expansion inexpensive without overloading the original scenery.
 // Batch identical architectural solids by material. The villas and
 // boardwalk keep their detail without hundreds of individual draw calls.
 root.updateMatrixWorld(true)
 // Preserve each instance's exact original world transform and material.
 // Splitting opaque materials into world-space cells gives the renderer
 // meaningful frustum bounds instead of submitting the entire skyline
 // whenever any one building is in view. Transparent batches retain their
 // prior blending behaviour. No meshes, textures or city detail are removed.
 const groups=new Map(),inverse=root.matrixWorld.clone().invert(),scratch=new THREE.Vector3(),tileSize=600
 root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry===cube){const batch=groups.get(o.material)||[];batch.push(o);groups.set(o.material,batch)}})
 const transform=new THREE.Matrix4()
 for(const [material,objects] of groups){
  if(objects.length<2)continue
  const tiles=new Map()
  // Only large opaque batches benefit enough to pay for extra draw calls.
  // Keep all smaller groups and transparent materials exactly as before.
  if(objects.length<2200||material.transparent)tiles.set('global',objects)
  else for(const obj of objects){scratch.setFromMatrixPosition(obj.matrixWorld).applyMatrix4(inverse);const key=Math.floor(scratch.x/tileSize)+':'+Math.floor(scratch.z/tileSize),a=tiles.get(key)||[];a.push(obj);tiles.set(key,a)}
  for(const [key,tile] of tiles){if(tile.length<2)continue;const batch=new THREE.InstancedMesh(cube,material,tile.length);batch.name='Coastal static tile '+key
   for(let i=0;i<tile.length;i++){const obj=tile[i];batch.setMatrixAt(i,transform.multiplyMatrices(inverse,obj.matrixWorld));obj.removeFromParent()}
   batch.computeBoundingBox();batch.computeBoundingSphere();root.add(batch)
  }
 }
 root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}})
 return {skylineFootprints,coastalObstacles,coastalSurfaces,update(time){water.uniforms.time.value=time*.001},release(){released=true}}
}
