// Each station is a locally rendered female Odia → English → Hindi recording.
// No on-device speech voice, network TTS, or guess at the station name is
// needed. All source phrases and model credits are in public/audio/metro.
export const METRO_ANNOUNCEMENT_IDS=Object.freeze(['tower','coastal','heritage','mosque','innovation','entertainment','railway','airport','esplanade','rasulgarh'])
const stations=new Set(METRO_ANNOUNCEMENT_IDS)
export function metroAnnouncementUrl(id){
 if(!stations.has(id))return null
 return '/audio/metro/'+id+'.mp3'
}

// Event identity comes from the simulation, not frames, ETA or platform UI.
// A stop that happened outside hearing range is consumed (not replayed upon
// subsequently boarding or teleporting there). Playback also never restarts
// after mute, pause or a scene exit. Fleet callers can use train-id:stop-id.
export function createMetroAnnouncements({play}){
 let disposed=false,muted=false,paused=false,active=null
 const seen=new Set()
 function cancel(){
  if(active){active.abort();active=null}
 }
 function update(arrival){
  if(disposed)return false
  const id=arrival?.eventId,stationId=arrival?.stationId,audible=arrival?.audible===true
  if(!audible)cancel()
  if(id==null||!stations.has(stationId)||seen.has(id))return false
  seen.add(id)
  // Bound storage for arbitrarily long simulation sessions.
  if(seen.size>256)seen.delete(seen.values().next().value)
  if(!audible||muted||paused)return false
  cancel()
  const token=new AbortController()
  active=token
  try{
   Promise.resolve(play(stationId,token.signal)).catch(()=>{}).finally(()=>{
    if(active===token)active=null
   })
  }catch{
   if(active===token)active=null
  }
  return true
 }
 return {update,cancel,setMuted(value){muted=!!value;if(muted)cancel()},pause(){paused=true;cancel()},resume(){paused=false},dispose(){disposed=true;cancel();seen.clear()}}
}
