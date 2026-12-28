import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { EXIT_Z, EXIT_X, EXIT_HALF, RAMP_END, DOCK_X, DOCK_HALF, DOCK_START, DOCK_END, DOCK_HEIGHT, SKI_HOME, newSki, waveHeight, beachHeight } from './beachNavigation.js'
const standard=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.65,...extra})
export function makeBeachAdventure(root){
 const group=new THREE.Group();group.name='Beach adventure';root.add(group)
 const wood=standard(0xad794d),darkWood=standard(0x60432f),metal=standard(0x343e42,{metalness:.62,roughness:.30}),white=standard(0xf4f7f8,{roughness:.29}),black=standard(0x19232a,{roughness:.72})
 const cube=new THREE.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,3,.16),cyl=new THREE.CylinderGeometry(1,1,1,12)
 function box(g,m,x,y,z,w,h,d,smooth=false){const o=new THREE.Mesh(smooth?round:cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
 function post(g,m,x,y,z,r,h){const o=new THREE.Mesh(cyl,m);o.position.set(x,y,z);o.scale.set(r,h,r);g.add(o);return o}
 const rampLength=RAMP_END-EXIT_X,delta=beachHeight(RAMP_END,EXIT_Z)-1.8
 const ramp=box(group,wood,(EXIT_X+RAMP_END)/2,(1.8+beachHeight(RAMP_END,EXIT_Z))/2-.085,EXIT_Z,Math.hypot(rampLength,delta),.16,EXIT_HALF*2.15)
 ramp.rotation.z=Math.atan2(delta,rampLength)
 for(const side of [-1,1]){const rail=box(group,darkWood,ramp.position.x,ramp.position.y+.72,EXIT_Z+side*(EXIT_HALF+.08),Math.hypot(rampLength,delta),.085,.085);rail.rotation.z=ramp.rotation.z
 for(let k=0;k<5;k++){const x=EXIT_X+k*rampLength/4;post(group,darkWood,x,beachHeight(x,EXIT_Z)+.36,EXIT_Z+side*(EXIT_HALF+.08),.046,.72)}}
 const dock=new THREE.Group();dock.name='Jet ski rental jetty';group.add(dock)
 box(dock,darkWood,DOCK_X,DOCK_HEIGHT-.18,(DOCK_START+DOCK_END)/2,DOCK_HALF*2,.26,DOCK_END-DOCK_START)
 for(let z=DOCK_START+.18;z<DOCK_END;z+=.35)box(dock,wood,DOCK_X,DOCK_HEIGHT-.035,z,DOCK_HALF*2,.105,.33)
 for(const x of [DOCK_X-DOCK_HALF+.22,DOCK_X+DOCK_HALF-.22])for(let z=DOCK_START+1;z<DOCK_END;z+=3.2)post(dock,darkWood,x,.16,z,.15,1.08)
 for(const x of [DOCK_X-DOCK_HALF+.18,DOCK_X+DOCK_HALF-.18])box(dock,darkWood,x,DOCK_HEIGHT+.53,(DOCK_START+DOCK_END)/2,.085,.12,DOCK_END-DOCK_START)
 // Distinct mooring piers; the approach is on the deck before the water.
 const trim=standard(0xf1dfbd),wakeMat=new THREE.MeshBasicMaterial({color:0xe3fbf7,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide})
 const colors=[0x12a6a4,0xf4a536,0x2565cb,0x9b3658]
 const skis=SKI_HOME.map((home,i)=>{
  const ski=newSki(home),rig=new THREE.Group(),body=new THREE.Group();rig.name='Rideable jet ski '+(i+1);rig.add(body);group.add(rig)
  const paint=standard(colors[i],{roughness:.26,metalness:.10})
  // Tapered hydrodynamic hull, broad stern, sculpted bow and low saddle.
  const shape=new THREE.Shape();shape.moveTo(-.57,-1.32);shape.quadraticCurveTo(-.70,-.46,-.57,.50);shape.quadraticCurveTo(-.40,1.12,0,1.63);shape.quadraticCurveTo(.40,1.12,.57,.50);shape.quadraticCurveTo(.70,-.46,.57,-1.32);shape.closePath()
  const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.10,bevelThickness:.08,curveSegments:10}),white);hull.rotation.x=Math.PI/2;hull.position.y=.30;body.add(hull)
  box(body,paint,0,.31,.29,1.03,.40,1.87,true)
  box(body,paint,0,.26,-.92,1.08,.17,.82,true)
  box(body,black,0,.52,-.51,.46,.19,1.20,true)
  box(body,black,0,.49,-1.12,.59,.10,.38,true)
  for(const side of [-1,1]){
   box(body,black,side*.44,.34,-.43,.16,.065,1.20,true)
   box(body,trim,side*.53,.33,.26,.095,.12,.81,true)
  }
  const console=box(body,paint,0,.60,.61,.51,.49,.57,true);console.rotation.x=-.20
  box(body,black,0,.84,.55,.39,.07,.30,true)
  // A rearward swept steering column brings the bar within human reach.
  const column=box(body,metal,0,.79,.31,.085,.10,.46,true);column.rotation.x=.16
  const steering=new THREE.Group();steering.position.set(0,.94,.09);body.add(steering)
  box(steering,metal,0,0,0,.67,.065,.10,true)
  const grips=[],feet=[]
  for(const side of [1,-1]){
   box(steering,black,side*.32,0,0,.22,.10,.12,true)
   const grip=new THREE.Object3D();grip.position.set(side*.32,0,0);steering.add(grip);grips.push(grip)
   const foot=new THREE.Object3D();foot.position.set(side*.43,.41,-.33);body.add(foot);feet.push(foot)
  }
  const riderAnchor=new THREE.Object3D();riderAnchor.position.set(0,.27,-.33);body.add(riderAnchor)
  box(body,metal,0,.16,-1.37,.32,.18,.075,true)
  // White frothy wake expands behind the stern as speed increases.
  const foam=new THREE.Group();rig.add(foam)
  for(const side of [-1,1]){const o=new THREE.Mesh(new THREE.PlaneGeometry(.67,3.5),wakeMat);o.rotation.x=-Math.PI/2;o.rotation.z=side*.18;o.position.set(side*.42,-.09,-2.55);foam.add(o)}
  foam.visible=false
  return Object.assign(ski,{rig,body,foam,steering,grips,feet,riderAnchor,index:i,label:['Turquoise','Sunset','Ocean Blue','Burgundy'][i]})
 })
 function update(time){
  for(const ski of skis){const y=waveHeight(ski.x,ski.z,time);ski.rig.position.set(ski.x,y,ski.z);ski.rig.rotation.y=ski.heading;ski.body.rotation.z=-ski.lean;ski.steering.rotation.y=-ski.steer*.25;ski.body.rotation.x=Math.sin(time*2+ski.index)*.025;ski.foam.visible=Math.abs(ski.speed)>2.2;ski.foam.scale.set(1,1,Math.max(.5,Math.abs(ski.speed)/8))}
 }
 update(0)
 return {group,skis,update}
}
