import {memo,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {flightMapGoal,flightMapViewBox,flightMapEdgePoint,gameFlightMapAirfields,interpolateFlightMapPose,flightMapSettled,flightMapDisplayRunway} from './flightMapLayout.js'
const useClientLayoutEffect=typeof window==='undefined'?useEffect:useLayoutEffect
const path=pts=>pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.z).join(' ')
const markerTransform=p=>`translate(${p.x} ${p.z}) rotate(${180-p.heading*180/Math.PI}) scale(${p.h/125})`
const airfields=gameFlightMapAirfields()
const Runways=memo(function Runways({activeRunway,arrivalRunway}){return <g data-testid="game-flight-runways">{airfields.map(a=><g key={a.id} data-airport-code={a.id}>
 {a.turns.map((t,i)=><path key={i} d={path(t.points)} fill="none" stroke="#85959d" strokeWidth={t.halfWidth*2} strokeLinejoin="round" strokeLinecap="round" data-testid="flight-map-taxi-turn"/>)}
 {a.runways.map(r=><g key={r.id} data-testid="flight-map-runway" data-runway-id={r.id} data-arrival-selected={arrivalRunway===r.id?"true":undefined}><title>{a.name+' · Runway '+r.number+' · '+Math.round(r.maxZ-r.minZ)+' m game strip'}</title>
  <rect x={r.x-r.halfWidth} y={r.minZ} width={r.halfWidth*2} height={r.maxZ-r.minZ} fill={arrivalRunway===r.id?'#27588a':activeRunway===r.id?'#344c66':'#5b6670'} stroke={arrivalRunway===r.id?'#1377ea':activeRunway===r.id?'#2b86ed':'#c5cdd3'} strokeWidth="2" vectorEffect="non-scaling-stroke"/>
  <line x1={r.x} x2={r.x} y1={r.minZ+8} y2={r.maxZ-8} stroke="white" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="8 5"/>
  <line x1={r.x-r.halfWidth-7} x2={r.x+r.halfWidth+7} y1={r.minZ} y2={r.minZ} stroke="#16a68e" strokeWidth="4" vectorEffect="non-scaling-stroke" data-testid="flight-map-runway-end-n"/>
  <line x1={r.x-r.halfWidth-7} x2={r.x+r.halfWidth+7} y1={r.maxZ} y2={r.maxZ} stroke="#d99232" strokeWidth="4" vectorEffect="non-scaling-stroke" data-testid="flight-map-runway-end-s"/>
 </g>)}
 </g>)}</g>})
export default function GameFlightChart({position,flightTarget,compact=false,follow=false,reducedMotion=false,className=''}){
 const svg=useRef(null),marker=useRef(null),line=useRef(null),tower=useRef(null),goalPin=useRef(null),scaleLabels=useRef(null),contextLabel=useRef(null),raf=useRef(null),display=useRef(null),targetRef=useRef(null),time=useRef(null),drag=useRef(null)
 const [manual,setManual]=useState(null)
 const base=flightMapGoal(position,flightTarget,{localFocus:compact||follow,airfields})
 const goal=(!compact&&!follow&&manual)?{...base,...manual}:base
 const nearby=airfields.find(a=>a.id===base.nearAirport),activeRunway=base.runwayId
 const selectedField=nearby??airfields.find(a=>a.id===flightTarget?.code),info=selectedField?flightMapDisplayRunway(position,selectedField):null
 const target=flightTarget?{x:flightTarget.x,z:flightTarget.z,code:flightTarget.code,name:flightTarget.name}:null
 const towerLocation=selectedField?.tower??null
 const renderPose=p=>{
  if(!svg.current)return
  svg.current.setAttribute('viewBox',flightMapViewBox(p).join(' '))
  marker.current?.setAttribute('transform',markerTransform(p))
  const dest=targetRef.current?.target
  if(dest){line.current?.setAttribute('d',`M${p.x} ${p.z}L${dest.x} ${dest.z}`);const edge=flightMapEdgePoint(p,dest);goalPin.current?.setAttribute('transform',`translate(${edge.x} ${edge.z}) scale(${p.h/125})`)}
  const beacon=targetRef.current?.tower
  if(beacon)tower.current?.setAttribute('transform',`translate(${beacon.x} ${beacon.z}) scale(${p.h/125})`)
  contextLabel.current?.setAttribute('transform',`translate(${p.cx-p.w*.46} ${p.cz-p.h*.43}) scale(${p.h/125})`)
  if(scaleLabels.current)for(const n of scaleLabels.current.children){const x=n.getAttribute('data-x'),z=n.getAttribute('data-z');n.setAttribute('transform',`translate(${x} ${z}) scale(${p.h/125})`)}
 }
 useClientLayoutEffect(()=>{
  targetRef.current={pose:goal,target,tower:towerLocation}
  if(!display.current||reducedMotion){display.current=goal;renderPose(goal);if(raf.current!=null)cancelAnimationFrame(raf.current);raf.current=null;return}
  renderPose(display.current)
  if(raf.current==null){
   time.current=null
   const tick=now=>{const latest=targetRef.current.pose,dt=time.current==null?1/60:(now-time.current)/1000;time.current=now;display.current=interpolateFlightMapPose(display.current,latest,dt)
    if(flightMapSettled(display.current,latest)){display.current=latest;renderPose(latest);raf.current=null;return}
    renderPose(display.current);raf.current=requestAnimationFrame(tick)}
   raf.current=requestAnimationFrame(tick)
  }
 },[goal.x,goal.z,goal.heading,goal.cx,goal.cz,goal.w,goal.h,target?.x,target?.z,towerLocation?.x,towerLocation?.z,reducedMotion])
 useEffect(()=>()=>{if(raf.current!=null)cancelAnimationFrame(raf.current)},[])
 useEffect(()=>{if(follow)setManual(null)},[follow])
 const zoom=(factor)=>{if(compact||follow)return;setManual(v=>{const a=v??base,h=Math.max(500,Math.min(48000,a.h*factor));return {cx:a.cx,cz:a.cz,w:h*4/3,h}})}
 const move=e=>{if(!drag.current||compact||follow)return;const d=drag.current,dx=e.clientX-d.x,dz=e.clientY-d.z;drag.current={x:e.clientX,z:e.clientY};const size=svg.current?.getBoundingClientRect();if(size?.width)setManual(v=>{const a=v??base;return {...a,cx:a.cx-dx*a.w/size.width,cz:a.cz-dz*a.h/size.height}})}
 const edge=target?flightMapEdgePoint(goal,target):null
 const labels=nearby?nearby.runways.flatMap(r=>[{id:r.id+'N',x:r.x,z:r.minZ,text:r.number+'N'},{id:r.id+'S',x:r.x,z:r.maxZ,text:r.number+'S'}]):[]
 return <svg ref={svg} viewBox={flightMapViewBox(goal).join(' ')} preserveAspectRatio="xMidYMid meet" className={className} aria-label="Fictional game flight runway chart" data-testid="odisha-connected-map" style={{background:'#e8efed',touchAction:'none'}} onPointerDown={e=>{if(compact||follow)return;e.currentTarget.setPointerCapture?.(e.pointerId);drag.current={x:e.clientX,z:e.clientY}}} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onWheel={e=>zoom(e.deltaY>0?1.2:.83)} onDoubleClick={()=>zoom(.6)}>
  {target&&<path ref={line} d={`M${goal.x} ${goal.z}L${target.x} ${target.z}`} fill="none" stroke="#2680d9" strokeWidth="1.7" strokeDasharray="7 5" vectorEffect="non-scaling-stroke" data-testid="flight-direct-game-route"/>}
  <Runways activeRunway={activeRunway} arrivalRunway={flightTarget?.arrivalRunwayId}/>
  <g ref={scaleLabels} data-testid="flight-map-runway-end-labels">{labels.map(l=><g key={l.id} data-x={l.x} data-z={l.z} transform={`translate(${l.x} ${l.z}) scale(${goal.h/125})`}><text y={l.text.endsWith('N')?-6:9} textAnchor="middle" fontSize="5" fontWeight="700" fill="#32495a" stroke="#e8efed" strokeWidth="1.3" paintOrder="stroke">{l.text}</text></g>)}</g>
  {towerLocation&&<g ref={tower} transform={`translate(${towerLocation.x} ${towerLocation.z}) scale(${goal.h/125})`} data-testid="flight-map-tower"><title>{towerLocation.name+' · fictional red beacon'}</title><circle r="7" fill="#fee2e2" opacity=".84"/><circle r="3.4" fill="#e02b3b" stroke="#fff" strokeWidth="1.2"/><path d="M0 -2V-7" stroke="#ce2634" strokeWidth="1.6" strokeLinecap="round"/></g>}
  {target&&edge&&<g ref={goalPin} transform={`translate(${edge.x} ${edge.z}) scale(${goal.h/125})`} data-testid="flight-game-target" data-world-position={target.x+' '+target.z}><title>{target.name+' · virtual airport destination'}</title><path d="M0 -6.5 6.5 0 0 6.5 -6.5 0Z" fill="#257be8" stroke="#fff" strokeWidth="1.4"/><text textAnchor="middle" y="12" fontSize="6" fontWeight="700" fill="#255e94" stroke="#e8efed" strokeWidth="1.4" paintOrder="stroke">{target.code==='BBS'?'Bhubaneswar':'Puri'}</text></g>}
  <g ref={marker} transform={markerTransform(goal)} data-testid="odisha-player-marker" data-world-position={position.x+' '+position.z}><g data-testid="live-aircraft-map-icon"><circle r="7.7" fill="#195db0" stroke="#fff" strokeWidth="1.3"/><path d="M0 -7 1.5 -5 1.5 -2 6 1.8 6 2.8 1.5 1.6 1.5 4.5 2.7 6 0 5.5 -2.7 6 -1.5 4.5 -1.5 1.6 -6 2.8 -6 1.8 -1.5 -2 -1.5 -5Z" fill="white"/></g></g>
  {info?.detail&&<g ref={contextLabel} transform={`translate(${goal.cx-goal.w*.46} ${goal.cz-goal.h*.43}) scale(${goal.h/125})`} data-testid="flight-map-runway-context"><title>{info.title}</title><text fontSize="6" fontWeight="700" fill="#263849" stroke="#e8efed" strokeWidth="1.7" paintOrder="stroke">{info.title.split(' · ').at(-1)} · {info.detail}</text></g>}
 </svg>
}
