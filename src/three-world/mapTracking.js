export const LOCAL_MAP_WIDTH=640,LOCAL_MAP_HEIGHT=480
export const mapCenter=(x,z,width=LOCAL_MAP_WIDTH,height=LOCAL_MAP_HEIGHT)=>({width,height,x:width/2-x,z:height/2-z})
export const mapTranslation=(x,z,width=LOCAL_MAP_WIDTH,height=LOCAL_MAP_HEIGHT)=>{const q=mapCenter(x,z,width,height);return `translate(${q.x}px, ${q.z}px)`}
export function mapTargetOffset(x,z,target,width=LOCAL_MAP_WIDTH,height=LOCAL_MAP_HEIGHT,margin=32){
 if(!target)return null
 const dx=target.x-x,dz=target.z-z,halfX=width/2-margin,halfZ=height/2-margin
 const factor=Math.min(1,halfX/Math.max(.001,Math.abs(dx)),halfZ/Math.max(.001,Math.abs(dz)))
 if(factor===1)return null
 return {x:width/2+dx*factor,z:height/2+dz*factor,rotation:Math.atan2(dx,-dz)*180/Math.PI}
}
