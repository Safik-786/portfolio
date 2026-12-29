// Fictional services. Platform 1/2 is the Puri boarding platform; the
// two travel tracks use opposite sides of the intermediate platforms.
export function railAnnouncement(type,direction,station,boarding=false){
 if(!['blue','vande'].includes(type)||![1,-1].includes(direction)||!station)return null
 const trainNumber=type==='blue'?(direction===1?'12321':'12322'):(direction===1?'12323':'12324')
 const platform=direction===-1?2:station==='BBS'?3:boarding&&station==='PURI'&&type==='vande'?2:1
 const key=type+'-'+(direction===1?'out':'back')+'-'+platform
 return {key,trainNumber,platform,url:'/audio/intercity/announcements/'+key+'.mp3'}
}
export function railPlatformNotices(type=null,station='PURI',direction=1){const types=type?[type]:['blue','vande'];return types.map(t=>railAnnouncement(t,direction,station,true)).filter(Boolean)}
// Sequential multilingual PA: never mix two voices, never replay an event
// when paused or muted. Abort promptly when departing the rail experience.
export function createRailAnnouncements({play,chime}){
 let active=null,queue=[],seen=new Set(),muted=false,paused=false,disposed=false
 function flush(){if(active||muted||paused||disposed||!queue.length)return
  const item=queue.shift(),token=new AbortController();active=token
  Promise.resolve().then(()=>play(item.notice,token.signal)).then(ok=>{if(ok!==false&&!token.signal.aborted)chime?.()}).catch(()=>{}).finally(()=>{if(active===token){active=null;flush()}})
 }
 function cancel(){queue=[];active?.abort();active=null}
 return {enqueue(eventId,notice){if(disposed||muted||paused||!notice||eventId==null||seen.has(eventId))return false;seen.add(eventId);if(seen.size>128)seen.delete(seen.values().next().value);queue.push({notice});flush();return true},cancel,reset(){cancel();seen.clear()},setMuted(v){muted=!!v;if(muted)cancel()},pause(){paused=true;cancel()},resume(){paused=false},dispose(){disposed=true;cancel();seen.clear()}}
}
