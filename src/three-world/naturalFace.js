/** Small deterministic blink overlay. Facial morphs already exist on the
 * actual rig; no extra skeleton, animation clip, or per-frame allocation. */
const intervals=[3.2,4.7,2.8,5.1,3.8,4.2]
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const eyelid=(time)=>time<0||time>=.19?0:time<.065?smooth(time/.065):time<.087?1:1-smooth((time-.087)/.103)
export function makeNaturalFace(model){
 const targets=[]
 model.traverse(o=>{
  const d=o.morphTargetDictionary,w=o.morphTargetInfluences
  if(!d||!w||d.eyeBlinkLeft===undefined||d.eyeBlinkRight===undefined)return
  targets.push({w,left:d.eyeBlinkLeft,right:d.eyeBlinkRight,baseLeft:0,baseRight:0})
 })
 if(!targets.length)return null
 let elapsed=0,index=0,applied=false,next=intervals[0]
 const restore=()=>{
  if(!applied)return
  for(const t of targets){t.w[t.left]=t.baseLeft;t.w[t.right]=t.baseRight}
  applied=false
 }
 const apply=(dt,reduced=false)=>{
  restore()
  if(reduced)return
  elapsed+=Math.max(0,Math.min(.10,Number.isFinite(dt)?dt:0))
  if(elapsed>=next+.20){elapsed-=next+.20;index=(index+1)%intervals.length;next=intervals[index]}
  const blink=elapsed-next,left=eyelid(blink),right=eyelid(blink-.008)
  if(left===0&&right===0)return
  for(const t of targets){t.baseLeft=t.w[t.left];t.baseRight=t.w[t.right];t.w[t.left]=Math.max(t.baseLeft,left);t.w[t.right]=Math.max(t.baseRight,right)}
  applied=true
 }
 return {restore,apply}
}
