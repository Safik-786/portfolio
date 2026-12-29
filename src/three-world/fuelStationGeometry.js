import * as THREE from 'three'
import {heightAt as terrainHeight} from './coastalLandscape.js'

// Fictional, virtual filling station. The apron is part of the actual road
// mesh (coastalDrive); do not duplicate it here or vehicle tyres will clip.
import {FUEL_STOP} from './fuelStationLayout.js'
export {FUEL_STOP}
export function makeFuelStationGeometry(root,{heightAt=terrainHeight}={}){
 const g=new THREE.Group();g.name='Coastal Energy virtual fuel station';root.add(g)
 const mats={},geo=new THREE.BoxGeometry(),cylinder=new THREE.CylinderGeometry(.5,.5,1,12),textures=[]
 const palette={cream:0xf0ede6,steel:0x3d5154,glass:0x345d68,black:0x202d2f,white:0xfff9de,green:0x185446,trim:0xaac5ac,amber:0xefbb52,red:0xc54437,blue:0x19558c,brightRed:0xb52635,brightYellow:0xf7c749,grey:0x9eaaa7}
 const mat=n=>mats[n]||=new THREE.MeshStandardMaterial({color:palette[n],metalness:n==='steel'?.55:.09,roughness:n==='glass'?.19:.68,emissive:n==='white'?0xffe6b0:0,emissiveIntensity:n==='white'?.45:0})
 const obstacle=(x,z,w,d,h)=>{const rect=[x-w/2,x+w/2,z-d/2,z+d/2];coastalObstacles.push(rect);districtFootprints.push({x,z,w,d,h:heightAt(x,z)+h})};const coastalObstacles=[],coastalSurfaces=[],districtFootprints=[]
 const box=(m,x,y,z,w,h,d,geom=geo)=>{const mesh=new THREE.Mesh(geom,mat(m));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);g.add(mesh);return mesh}
 function sign(text,x,y,z,w,h){box('green',x,y,z,w+.22,h+.16,.16);if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#185446';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#f5f2de';ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold 76px Arial';ctx.fillText(text,512,82,990);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));mesh.position.set(x,y,z+.10);g.add(mesh)}
 const deck=Math.max(...FUEL_STOP.columns.map(p=>heightAt(p.x,p.z)))+6.2
 // Canopy is level; piers are grounded individually and painted steel.
 box('steel',47.5,deck,-248,41.5,.68,17.5);box('cream',47.5,deck+.39,-248,41.5,.14,17.5);for(const z of [-239.16,-256.84]){
  box('blue',31,deck+.42,z,8.5,.68,.25)
  box('brightYellow',37.25,deck+.42,z,4,.68,.25)
  box('brightRed',53.65,deck+.42,z,28.8,.68,.25)
 }
 for(const x of [26.67,68.33])box('brightRed',x,deck+.42,-248,.25,.68,17.5)
 for(const p of FUEL_STOP.columns){const y=heightAt(p.x,p.z)+.09;box('grey',p.x,y+.16,p.z,1.2,.32,1.2);box('steel',p.x,(y+deck)/2,p.z,.5,deck-y,.5);obstacle(p.x,p.z,1.2,1.2,6.5)}
 for(const dx of [-12,0,12])for(const dz of [-4,4])box('white',47.5+dx,deck-.35,-248+dz,6.5,.075,.26)
 sign('COASTAL ENERGY',53,deck+.45,-239.00,22,.54)
 // Parallel drive-through islands with two dispensers each, in both travel
 // directions. Every raised island is a real collision footprint.
 for(const [i,p] of FUEL_STOP.pumps.entries()){
  const y=Math.max(heightAt(p.x,p.z-3),heightAt(p.x,p.z),heightAt(p.x,p.z+3))+.12
  box('grey',p.x,y+.075,p.z,p.w,.15,p.d);obstacle(p.x,p.z,p.w,p.d,2.15)
  for(const side of [-1,1]){const zz=p.z+side*1.6;box('cream',p.x,y+1.13,zz,.71,1.96,.56);box('green',p.x,y+1.95,zz,.72,.31,.57);for(const zSide of [-1,1]){box('black',p.x,y+1.52,zz+zSide*.285,.53,.37,.055);box('trim',p.x,y+1.52,zz+zSide*.32,.34,.20,.022);box('amber',p.x-.16,y+1.20,zz+zSide*.32,.09,.1,.03);box('red',p.x+.16,y+1.20,zz+zSide*.32,.09,.1,.03)}
   const pts=[new THREE.Vector3(p.x-.37,y+1.36,zz),new THREE.Vector3(p.x-.53,y+.22,zz-.18),new THREE.Vector3(p.x-.52,y+.25,zz+.26),new THREE.Vector3(p.x-.36,y+1.02,zz+.20)];const hose=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,.037,5,false),mat('black'));g.add(hose)
  }
  for(const side of [-1,1]){box('amber',p.x,y+.48,p.z+side*2.78,.20,.96,.20,cylinder);box('black',p.x,y+.55,p.z+side*2.78,.21,.17,.21,cylinder)}
  // Island number, not an interaction gate.
  sign(`PUMP ${i+1}`,p.x,y+2.4,p.z+2.8,1.2,.38)
 }
 const s=FUEL_STOP.store,sy=heightAt(s.x,s.z)+.3;box('grey',s.x,sy-.3,s.z,s.w,.6,s.d);coastalSurfaces.push({x:s.x,z:s.z,w:s.w,d:s.d,y:sy});box('cream',s.x,sy+2.5,s.z,s.w,5,s.d);obstacle(s.x,s.z,s.w,s.d,5.7)
 box('glass',s.x,sy+2.05,s.z+s.d/2+.05,s.w-2,3.65,.12);for(let i=-5;i<=5;i++)box('steel',s.x+i*3.25,sy+2.05,s.z+s.d/2+.16,.16,3.7,.17);box('steel',s.x,sy+4.8,s.z,s.w+.35,.65,s.d+.35);box('blue',s.x,sy+4.35,s.z+s.d/2+.22,s.w,.70,.35);box('brightYellow',s.x-16,sy+4.35,s.z+s.d/2+.41,4,.70,.06);box('brightRed',s.x+15,sy+4.35,s.z+s.d/2+.41,7,.70,.06);sign('COASTAL MARKET  •  COFFEE',s.x,sy+4.35,s.z+s.d/2+.41,25,.49)
 box('glass',s.x,sy+1.55,s.z+s.d/2+.28,3.05,3.1,.15);box('steel',s.x,sy+1.55,s.z+s.d/2+.39,.11,3.1,.13)
 // Tall roadside identifier outside the driveway; it contains no real prices.
 const px=72.0,pz=-237.4,py=heightAt(px,pz);box('grey',px,py+.11,pz,2.2,.22,2);box('steel',px,py+3.3,pz,.45,6.6,.45);box('green',px,py+5.75,pz,3.4,2.0,.34);sign('ENERGY',px,py+5.9,pz+.20,3.1,.75);obstacle(px,pz,2.2,2,6.8)
 return {root:g,coastalObstacles,coastalSurfaces,districtFootprints,release(){g.removeFromParent();const geometries=new Set(),materials=new Set();g.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material)}});for(const a of geometries)a.dispose();for(const a of materials)a.dispose();for(const a of textures)a.dispose()}}
}
