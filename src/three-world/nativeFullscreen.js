// Browsers enforce a user gesture for native fullscreen. Only request the
// screen orientation lock after fullscreen has succeeded; release on exit.
export async function enterGameFullscreen(element,{landscape=false,doc=globalThis.document,orientation=globalThis.screen?.orientation}={}){
 if(!element)return {fullscreen:false,locked:false}
 if(!doc.fullscreenElement){if(!element.requestFullscreen)return {fullscreen:false,locked:false};await element.requestFullscreen()}
 let locked=false
 if(landscape&&doc.fullscreenElement===element&&orientation?.lock){try{await orientation.lock('landscape');locked=doc.fullscreenElement===element;if(!locked)unlockGameOrientation(orientation)}catch{/* manual device rotation is the fallback */}}
 return {fullscreen:Boolean(doc.fullscreenElement),locked}
}
export function unlockGameOrientation(orientation=globalThis.screen?.orientation){try{orientation?.unlock?.()}catch{/* platform may not support it */}}
