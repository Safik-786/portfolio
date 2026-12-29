// Frame scheduling is independent of display refresh. The game keeps its
// existing simulation time and material/geometry fidelity.
export function targetFrameRate({touch=false,quality='auto'}={}){
 return quality==='low'||(touch&&quality!=='high')?30:60
}
export function createFrameCadence(){
 let next=null,interval=0
 return {reset(){next=null;interval=0},due(time,fps){
  const period=1000/fps
  if(next===null||interval!==period||time<next-period*2){interval=period;next=time+period;return true}
  // rAF timestamps jitter on actual 60/120 Hz panels. A small tolerance
  // prevents a perfect 30 Hz budget accidentally becoming 20 Hz.
  if(time+.8<next)return false
  next+=period*Math.max(1,Math.floor((time-next+.8)/period)+1)
  return true
 }}
}
export function createUpdateGate(interval=100){
 let last=-Infinity
 return {reset(){last=-Infinity},due(time,force=false){if(!force&&time-last<interval-.001)return false;last=time;return true}}
}
// HUD objects contain only primitive values, small plain records and lists.
// No serialization or string creation; the previous snapshot is immutable.
export function equalHudSnapshot(a,b){
 if(Object.is(a,b))return true
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false
 const ax=Array.isArray(a),bx=Array.isArray(b);if(ax!==bx)return false
 if(ax){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!equalHudSnapshot(a[i],b[i]))return false;return true}
 const keys=Object.keys(a);if(keys.length!==Object.keys(b).length)return false
 for(const k of keys)if(!Object.hasOwn(b,k)||!equalHudSnapshot(a[k],b[k]))return false
 return true
}
