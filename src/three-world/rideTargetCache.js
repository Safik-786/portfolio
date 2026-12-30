import * as THREE from 'three'
// A cache belongs to a single render loop/controller. Consumers use it
// synchronously; no global mutable target arrays or shared rider state.
export function createRideTargetCache(){return {car:true,grips:[],feet:[],gripFrames:[],pelvis:new THREE.Vector3(),jetSki:false,bike:false,steer:0}}
function fillWorld(objects,values,create,read){
 while(values.length<objects.length)values.push(create())
 values.length=objects.length
 for(let i=0;i<objects.length;i++)read(objects[i],values[i])
 return values
}
const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion(),position=(o,p)=>o.getWorldPosition(p),rotation=(o,p)=>o.getWorldQuaternion(p)
export function sampleRideTargets(grips,feet,out=createRideTargetCache(),{car=true,ski=null,bike=null}={}){
 out.car=car;out.jetSki=!!ski;out.bike=!!bike;out.bikeStyle=bike?.bikeStyle;out.bikeSpeed=Math.abs(bike?.speed??0);out.bikeReverse=bike?.reverseBlend??0;out.steer=(ski??bike)?.steer??0
 fillWorld(grips,out.grips,v,position);fillWorld(feet,out.feet,v,position)
 if(ski||bike){position((ski??bike).pelvisAnchor,out.pelvis);if(bike)out.pelvis.y-=.055*(bike.reverseBlend??0);fillWorld(grips,out.gripFrames,q,rotation)}
 return out
}
