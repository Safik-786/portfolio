import assert from 'node:assert/strict'
import {test} from 'node:test'
import {METRO_STATIONS,METRO_LENGTH,METRO_ROUTE_SAMPLES,METRO_RAIL_OFFSET,metroPoint,metroBoardPoint,metroStreetPoint,metroPlatformContains,metroSpeedLimit,metroReserved} from '../src/three-world/metroLayout.js'
import * as transit from '../src/three-world/metroTransit.js'
const {makeMetroTransit,stepMetroTransit,requestMetroTrain,buyMetroTicket,useMetroGate,boardMetro,leaveMetro,closeMetroDoors,openMetroDoors,
 callMetroLift,enterMetroLift,travelMetroLift,leaveMetroLift,metroCanBoard,metroCanDrive,metroStatus}=transit
function until(s,predicate,input={},maxSeconds=1000,rate=60,onStep=null){
 for(let k=0;k<maxSeconds*rate;k++){
  if(predicate(s))return
  const before={distance:s.distance,speed:s.speed,doors:s.doors,phase:s.phase}
  stepMetroTransit(s,1/rate,typeof input==='function'?input(s):input)
  onStep?.(s,before)
 }
 assert.fail('timed out: '+JSON.stringify({role:s.role,phase:s.phase,station:s.station,speed:s.speed,target:s.target,distance:s.distance}))
}
test('closed 4.28km elevated loop; precise level platforms, grades, bank and airport alignment',()=>{
 assert.equal(METRO_STATIONS.length,8)
 assert.ok(METRO_LENGTH>4000&&METRO_LENGTH<5000)
 const p0=metroPoint(0),p1=metroPoint(METRO_LENGTH)
 assert.deepEqual(p0,p1)
 for(const st of METRO_STATIONS){
  const p=metroPoint(st.distance)
  assert.ok(Math.hypot(p.x-st.x,p.z-st.z)<1e-6)
  assert.ok(Math.abs(p.y+METRO_RAIL_OFFSET-st.y)<1e-7)
  for(let d=-31;d<=31;d+=5){
   const q=metroPoint(st.distance+d)
   assert.ok(Math.abs(q.y-p.y)<1e-6)
   assert.ok(Math.hypot(q.x-p.x-Math.sin(st.heading)*d,q.z-p.z-Math.cos(st.heading)*d)<1e-6)
  }
  const board=metroBoardPoint(st)
  assert.ok(metroPlatformContains(st,board.x,board.z))
  assert.ok(!metroPlatformContains(st,st.x,st.z))
  assert.ok(metroReserved(st.x,st.z,1))
 }
 assert.deepEqual({x:metroStreetPoint(7).x,z:metroStreetPoint(7).z},{x:-760.5,z:-520})
 let maxGrade=0,maxLateral=0
 for(let i=1;i<METRO_ROUTE_SAMPLES.length;i++){
  const a=METRO_ROUTE_SAMPLES[i-1],b=METRO_ROUTE_SAMPLES[i],grade=Math.abs(b.y-a.y)/Math.hypot(b.x-a.x,b.z-a.z)
  maxGrade=Math.max(maxGrade,grade)
  assert.ok(Math.hypot(b.x-32,b.z-16)>8.5,'track never intersects helipad safety circle')
  assert.ok(!(b.x<-830&&b.z<-470&&b.z>-1100),'track clear of airport runway')
 }
 for(let d=0;d<METRO_LENGTH;d+=2){
  const a=metroPoint(d-2),b=metroPoint(d+2),delta=b.heading-a.heading
  const curvature=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/4
  maxLateral=Math.max(maxLateral,metroSpeedLimit(d)**2*curvature)
 }
 assert.ok(maxGrade<.0451,'grade '+maxGrade)
 assert.ok(maxLateral<1.3,'lateral acceleration '+maxLateral)
 console.log('route',METRO_LENGTH.toFixed(1),'m; max grade',(100*maxGrade).toFixed(2)+'%; max lateral acceleration',maxLateral.toFixed(2),'m/s²')
})
test('ticket and gate cannot be skipped; service actually travels to waiting station and passenger destination',()=>{
 const s=makeMetroTransit()
 assert.equal(boardMetro(s,0),false)
 assert.equal(useMetroGate(s,0),false)
 assert.equal(buyMetroTicket(s,1),true)
 assert.equal(useMetroGate(s,0),false)
 assert.equal(useMetroGate(s,1),true)
 assert.equal(boardMetro(s,1),false,'remote boarding impossible')
 assert.equal(requestMetroTrain(s,1),true)
 let maxStep=0
 until(s,q=>q.station===1&&q.phase==='dwelling',{},150,60,(q,b)=>{
  maxStep=Math.max(maxStep,((q.distance-b.distance+METRO_LENGTH)%METRO_LENGTH))
  if(q.phase==='moving'){assert.equal(q.doors,0);assert.equal(leaveMetro(q),false)}
 })
 assert.ok(maxStep<.48,'no teleport: max step '+maxStep)
 assert.equal(s.station,1);assert.ok(metroCanBoard(s,1));assert.equal(metroCanDrive(s,1),false)
 assert.equal(boardMetro(s,1,{driver:true}),false)
 assert.equal(boardMetro(s,1,{destination:3}),true)
 assert.equal(s.ticket,null)
 until(s,q=>q.station===3&&q.phase==='dwelling',{},250)
 assert.equal(s.stationStops,3)
 assert.ok(s.elapsed>70)
 for(let i=0;i<1200;i++)stepMetroTransit(s,1/60)
 assert.equal(s.station,3,'destination remains open for visitor egress')
 assert.equal(s.speed,0)
 assert.equal(leaveMetro(s,2),false)
 assert.equal(leaveMetro(s,3),true)
 assert.equal(s.role,'none')
 assert.equal(boardMetro(s,3),false)
})
test('driver starts only at own tower, has doors interlocked, obeys curvature limit and returns without teleporting',()=>{
 const s=makeMetroTransit()
 assert.equal(boardMetro(s,0,{driver:true}),true)
 for(let i=0;i<180;i++)stepMetroTransit(s,1/60,{throttle:1})
 assert.equal(s.distance,0);assert.equal(s.speed,0);assert.equal(s.doors,1)
 assert.equal(closeMetroDoors(s),true)
 until(s,q=>q.phase==='moving'&&q.speed>5,{throttle:1},20)
 assert.equal(openMetroDoors(s),false);assert.equal(leaveMetro(s),false)
 until(s,q=>q.speed===0,{brake:1},20)
 assert.equal(s.phase,'moving');assert.equal(s.station,-1)
 const pause=s.distance
 for(let i=0;i<120;i++)stepMetroTransit(s,1/60,{brake:1})
 assert.equal(s.distance,pause)
 const stops=[];let maxAdvance=0,lastStop=0,maxSpeed=0
 until(s,q=>q.tripCount===1&&q.phase==='dwelling',q=>({throttle:1,closeDoors:q.phase==='dwelling',openDoors:q.phase==='stationStop'}),1000,60,(q,b)=>{
  maxAdvance=Math.max(maxAdvance,((q.distance-b.distance+METRO_LENGTH)%METRO_LENGTH))
  if(q.phase==='moving'){
   assert.equal(q.doors,0)
   maxSpeed=Math.max(maxSpeed,q.speed)
   assert.ok(q.speed<=metroSpeedLimit(q.distance)+.25)
  }
  if(q.stationStops>lastStop){stops.push(q.station);lastStop=q.stationStops;assert.equal(q.speed,0);assert.equal(q.distance,METRO_STATIONS[q.station].distance)}
 })
 assert.deepEqual(stops,[1,2,3,4,5,6,7,0])
 assert.equal(s.station,0);assert.ok(maxAdvance<.48);assert.ok(maxSpeed<=transit.METRO_MAX_SPEED)
 assert.equal(leaveMetro(s),true)
 console.log('manual full loop',s.elapsed.toFixed(1),'s; eight exact stops; max advance',maxAdvance.toFixed(3),'m/frame')
})
test('30/60fps advance identically and huge resume frames cannot skip platforms',()=>{
 const a=makeMetroTransit(),b=makeMetroTransit()
 for(const s of [a,b]){boardMetro(s,0,{driver:true});closeMetroDoors(s)}
 for(let i=0;i<600;i++)stepMetroTransit(a,1/30,{throttle:1})
 for(let i=0;i<1200;i++)stepMetroTransit(b,1/60,{throttle:1})
 assert.ok(Math.abs(a.distance-b.distance)<1e-8)
 assert.ok(Math.abs(a.speed-b.speed)<1e-8)
 const before=a.distance;stepMetroTransit(a,100,{throttle:1})
 assert.ok(a.distance-before<7)
 assert.equal(metroStatus(a).role,'driver')
})
test('station lift requires open cabin, travels gradually to actual stable floor, street exit is interlocked',()=>{
 const s=makeMetroTransit(()=>2.75),index=7,lift=s.lifts[index]
 assert.equal(lift.y,2.75)
 assert.equal(enterMetroLift(s,index,'platform'),false)
 assert.equal(callMetroLift(s,index,'platform'),true)
 let maxStep=0
 until(s,q=>q.lifts[index].phase==='open'&&q.lifts[index].floor==='platform',{},40,60,q=>{
  if(lift.phase==='moving'){assert.equal(lift.doors,0);assert.equal(enterMetroLift(q,index,'street'),false)}
 })
 assert.equal(lift.y,54);assert.equal(enterMetroLift(s,index,'platform'),true)
 assert.equal(boardMetro(s,index),false);assert.equal(travelMetroLift(s,index,'street'),true)
 let prior=lift.y
 until(s,q=>q.lifts[index].phase==='open'&&q.lifts[index].floor==='street',{},40,60,q=>{
  maxStep=Math.max(maxStep,Math.abs(lift.y-prior));prior=lift.y
  if(lift.phase!=='open')assert.equal(leaveMetroLift(q,index),false)
 })
 assert.ok(maxStep<.11,'lift travels gradually');assert.equal(lift.y,2.75)
 assert.equal(leaveMetroLift(s,index),true);assert.equal(s.activeLift,null)
})

test('premium comfort: jerk-limited traction and braking, precise non-freezing arrivals',()=>{
 const s=makeMetroTransit();boardMetro(s,0,{driver:true});closeMetroDoors(s)
 let peakAccel=0,peakJerk=0,maxArrival=0,stops=0
 for(let i=0;i<60000;i++){
  const prev={phase:s.phase,speed:s.speed,acceleration:s.acceleration,distance:s.distance,stops:s.stationStops}
  stepMetroTransit(s,1/60,{throttle:1,closeDoors:s.phase==='dwelling',openDoors:s.phase==='stationStop'})
  if(s.phase==='moving'&&prev.phase==='moving'){
   peakAccel=Math.max(peakAccel,Math.abs(s.acceleration));peakJerk=Math.max(peakJerk,Math.abs(s.acceleration-prev.acceleration)*60)
   assert(!(s.speed>.025&&s.distance===prev.distance),'no frozen position while moving')
  }
  if(s.stationStops>prev.stops){stops++;maxArrival=Math.max(maxArrival,(s.distance-prev.distance+METRO_LENGTH)%METRO_LENGTH);assert(prev.speed<.02,'very low final arrival speed')}
  if(s.tripCount&&s.phase==='dwelling')break
 }
 assert.equal(stops,8);assert(peakAccel<=transit.METRO_SERVICE_BRAKE+1e-8);assert(peakJerk<=transit.METRO_JERK+1e-8);assert(maxArrival<.009,'sub-centimetre final alignment')
 console.log('Comfort limits:',peakAccel.toFixed(2),'m/s², jerk',peakJerk.toFixed(2),'m/s³; final alignment',(100*maxArrival).toFixed(2),'cm')
})

test('manual Puri station stop, 10s boarding, close and start, brake overrides departure assist',()=>{
 const s=makeMetroTransit();assert(boardMetro(s,0,{driver:true}));assert(closeMetroDoors(s))
 until(s,q=>q.phase==='stationStop',{throttle:1},150)
 assert.equal(s.station,1);assert.equal(s.doors,0);assert.equal(s.speed,0)
 const point=s.distance
 for(let i=0;i<120;i++)stepMetroTransit(s,1/60,{throttle:1})
 assert.equal(s.distance,point);assert.equal(s.phase,'stationStop')
 assert(openMetroDoors(s));until(s,q=>q.phase==='dwelling',{},5)
 assert.equal(metroStatus(s).doorWaitSeconds,10)
 assert.equal(leaveMetro(s,0),false);assert.equal(closeMetroDoors(s,{start:true}),false)
 for(let i=0;i<540;i++)stepMetroTransit(s,1/60,{throttle:1})
 assert(s.dwell>.9);assert.equal(closeMetroDoors(s,{start:true}),false);assert.equal(s.distance,point)
 until(s,q=>metroStatus(q).doorWaitSeconds===0,{},2)
 assert(closeMetroDoors(s,{start:true}))
 until(s,q=>q.phase==='moving'&&q.speed>1,{},10,60,q=>{if(q.phase==='moving')assert.equal(q.doors,0)})
 assert(s.distance>point);stepMetroTransit(s,.1,{brake:1});assert.equal(s.departureAssist,false)
})

test('lift arrival estimate follows an empty cabin reversal and never permits wrong-floor entry',()=>{
 const s=makeMetroTransit(()=>1),i=1,l=s.lifts[i]
 assert.equal(transit.metroLiftEta(s,i,'platform'),null)
 assert(callMetroLift(s,i,'platform'))
 const eta=transit.metroLiftEta(s,i,'platform');assert(eta>0)
 for(let k=0;k<180;k++)stepMetroTransit(s,1/60)
 assert(transit.metroLiftEta(s,i,'platform')<eta)
 assert(callMetroLift(s,i,'street'),'empty lift accepts opposite floor call')
 const reversed=transit.metroLiftEta(s,i,'street');assert(reversed>5)
 assert.equal(enterMetroLift(s,i,'street'),false)
 until(s,q=>transit.metroLiftCanEnter(q,i,'street'),{},120)
 assert.equal(transit.metroLiftEta(s,i,'street'),0)
 assert.equal(enterMetroLift(s,i,'platform'),false);assert(enterMetroLift(s,i,'street'))
 assert.equal(callMetroLift(s,i,'platform'),false,'occupied cabin cannot be summoned remotely')
})

test('manual brake inside final displayed zero-metre zone docks smoothly and enables doors',()=>{
 for(const st of METRO_STATIONS){
  for(const distance of [.49,.24,.02]){
   const s=makeMetroTransit();Object.assign(s,{role:'driver',phase:'moving',station:-1,target:st.index,doors:0,distance:(st.distance-distance+METRO_LENGTH)%METRO_LENGTH,speed:0,acceleration:0})
   assert(!openMetroDoors(s),'must not open before actual alignment')
   let max=0
   until(s,q=>q.phase==='stationStop',{brake:1},4,60,(q,before)=>{assert.equal(q.doors,0);max=Math.max(max,(q.distance-before.distance+METRO_LENGTH)%METRO_LENGTH)})
   assert(max<.018,'no visible snap through platform')
   assert.equal(s.station,st.index);assert.equal(s.distance,st.distance);assert.equal(s.speed,0);assert(openMetroDoors(s))
   until(s,q=>q.phase==='dwelling',{},3);assert.equal(s.dwell,10)
  }
 }
 const s=makeMetroTransit();Object.assign(s,{role:'driver',phase:'moving',station:-1,target:1,doors:0,distance:METRO_STATIONS[1].distance-1,speed:0,acceleration:0})
 for(let i=0;i<180;i++)stepMetroTransit(s,1/60,{brake:1})
 assert.equal(s.phase,'moving');assert(!openMetroDoors(s),'remain locked if stopped too early')
})
