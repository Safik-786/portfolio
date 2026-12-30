import {memo,useMemo,useRef,useState} from 'react'
import {LocateFixed,Plus,Minus,Maximize2,CornerUpLeft,CornerUpRight,ArrowUp} from 'lucide-react'
import {DRIVING_MAP_W as W,DRIVING_MAP_H as H,DRIVING_MAP_CX as CX,DRIVING_MAP_CY as CY,DRIVING_MAP_CELL,DRIVING_MAP_ZOOMS,DRIVING_MAP_ATTRIBUTION,drivingRoadWindow,drivingRoadPaths,drivingProject,drivingPan,drivingCurrentRoad,drivingLabels,drivingTurnCue,drivingRoutePath,drivingPuriSea,headingUpBearing,unwrapBearing} from './drivingMapData.js'
import './drivingMinimap.css'
const RAD=180/Math.PI
const PALETTE={highway:['#bfaa83','#ffdc8e'],arterial:['#c4bca7','#fdf3ce'],street:['#c4c8c1','#ffffff'],local:['#d2d4cb','#ffffff'],service:['#d1d4cb','#f8f9f3']}
const formatDistance=d=>d>=1000?(d/1000).toFixed(d>=10000?0:1)+' km':Math.max(0,Math.round(d/10)*10)+' m'
const svgTransform=(x,y,angle=0)=>'translate('+x+'px,'+y+'px) rotate('+angle+'deg)'
const supportedPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)?p:{x:0,z:0,heading:0}
const RoadLayer=memo(function RoadLayer({groups,scale}){
 const draw=(g,casing)=>{
  const [border,fill]=PALETTE[g.kind],extra=(g.bridge?1.7:1.1)/scale
  return <path key={g.key+(casing?'-edge':'-surface')} data-road-kind={g.kind} data-flyover={g.bridge?'true':undefined} d={g.path} fill="none" stroke={casing?(g.bridge?'#71818b':border):fill} strokeWidth={g.width+(casing?extra:0)} strokeLinejoin="round" strokeLinecap="round"/>
 }
 const ground=groups.filter(g=>!g.bridge),flyovers=groups.filter(g=>g.bridge)
 return <g data-testid="driving-road-layer">{ground.map(g=>draw(g,true))}{ground.map(g=>draw(g,false))}{flyovers.map(g=>draw(g,true))}{flyovers.map(g=>draw(g,false))}{flyovers.map(g=><path key={g.key+'-raised-edge'} d={g.path} stroke="#b1c7d0" strokeWidth={.9/scale} strokeDasharray={(4/scale)+' '+(3/scale)} strokeLinecap="round" fill="none" opacity=".9"/>)}</g>
})
function PoiGlyph({kind}){
 if(kind==='fuel')return <path d="M-4 4v-9h5v9M-5 4h8M-3-3h3M1-2h2v5c0 2 3 2 3 0v-5l-2-2" stroke="currentColor" strokeWidth="1.25" fill="none" strokeLinecap="round"/>
 if(kind==='rail'||kind==='bus')return <g fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"><rect x="-4" y="-5" width="8" height="9" rx="2"/><path d="M-3-1h6M-2 6l1-2m3 2l-1-2"/><circle cx="-2" cy="2" r=".5"/><circle cx="2" cy="2" r=".5"/></g>
 if(kind==='airport')return <path d="M0-6v12M-5 1L0-2 5 1M-2 5l2-2 2 2" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
 return <path d="M0 5C-2 1-5-1-5-3a5 5 0 0110 0C5-1 2 1 0 5ZM0-3a1.5 1.5 0 100 3 1.5 1.5 0 000-3" fill="currentColor" fillRule="evenodd"/>
}
export default function DrivingMinimap({position,paths=[],destination=null,target=null,remaining=null,place=null,mobile=false,reducedMotion=false,onExpand}){
 const car=supportedPoint(position),[zoom,setZoom]=useState(2),[manual,setManual]=useState(null),drag=useRef(null),bearingRef=useRef(headingUpBearing(car.heading??0)),carAngleRef=useRef(0)
 const width=DRIVING_MAP_ZOOMS[zoom],scale=W/width,follow=!manual
 // Unwrap headings before rotating so north-crossing never spins 360°.
 bearingRef.current=unwrapBearing(bearingRef.current,headingUpBearing(car.heading??0))
 const bearing=manual?.bearing??bearingRef.current,center=manual?.center??car
 const cellX=Math.floor(center.x/DRIVING_MAP_CELL),cellZ=Math.floor(center.z/DRIVING_MAP_CELL)
 const nearby=useMemo(()=>drivingRoadWindow({x:cellX*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2,z:cellZ*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2},width),[cellX,cellZ,width])
 const groups=useMemo(()=>drivingRoadPaths(nearby.segments,width),[nearby,width])
 const carCellX=Math.floor(car.x/DRIVING_MAP_CELL),carCellZ=Math.floor(car.z/DRIVING_MAP_CELL)
 const aroundCar=useMemo(()=>carCellX===cellX&&carCellZ===cellZ?nearby:drivingRoadWindow({x:carCellX*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2,z:carCellZ*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2},width),[carCellX,carCellZ,cellX,cellZ,nearby,width])
 const marker=drivingProject(car,center,width,bearing),labels=drivingLabels(nearby,center,width,bearing,marker),road=drivingCurrentRoad(car,aroundCar.segments)
 const cue=destination?drivingTurnCue(paths,car):null,route=useMemo(()=>destination?drivingRoutePath(paths,nearby.cell,width):'',[paths,destination,nearby.cell,width]),sea=drivingPuriSea(center,width)
 const goal=target?drivingProject(target,center,width,bearing):null,goalVisible=goal&&goal.x>10&&goal.x<W-10&&goal.y>10&&goal.y<H-10
 const edgeGoal=goal&&!goalVisible?(()=>{const dx=goal.x-CX,dy=goal.y-CY,k=Math.min((CX-12)/Math.max(.001,Math.abs(dx)),(dy<0?CY-12:H-CY-12)/Math.max(.001,Math.abs(dy)));return {x:CX+dx*k,y:CY+dy*k,angle:Math.atan2(dx,-dy)*RAD}})():null
 carAngleRef.current=follow?0:unwrapBearing(carAngleRef.current,Math.PI-(car.heading??0)+bearing)
 const markerAngle=follow?0:carAngleRef.current*RAD
 const transition=reducedMotion||drag.current?'none':'transform 120ms linear'
 const worldTransform='translate('+CX+'px,'+CY+'px) rotate('+bearing*RAD+'deg) scale('+scale+') translate('+(-center.x)+'px,'+(-center.z)+'px)'
 function pointerDown(e){if(e.button!==0&&e.pointerType==='mouse')return;e.currentTarget.setPointerCapture?.(e.pointerId);const r=e.currentTarget.getBoundingClientRect();drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,center:{x:center.x,z:center.z},bearing,moved:false,sx:W/r.width,sy:H/r.height};e.stopPropagation()}
 function pointerMove(e){const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<6)return;d.moved=true;setManual({center:drivingPan(d.center,dx*d.sx,dy*d.sy,width,d.bearing),bearing:d.bearing});e.stopPropagation()}
 function pointerEnd(e,cancel=false){const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;e.currentTarget.releasePointerCapture?.(e.pointerId);if(!cancel&&!d.moved)onExpand?.();e.stopPropagation()}
 const roadName=road?.label??place??'Odisha road network',TurnIcon=cue?.kind==='left'?CornerUpLeft:cue?.kind==='right'?CornerUpRight:ArrowUp
 return <section className={'driving-minimap'+(mobile?' driving-minimap-mobile':'')} data-testid="live-driving-minimap" data-follow={follow?'true':'false'} aria-label="Live driving minimap">
  <header className="driving-map-heading"><strong title={roadName}>{roadName}</strong>{road?.bridge&&<span className="driving-map-raised">Flyover</span>}<button type="button" onClick={onExpand} aria-label="Expand road map" title="Expand map"><Maximize2 size={13}/></button></header>
  <div className="driving-map-view">
   <svg viewBox={'0 0 '+W+' '+H} role="button" tabIndex={0} aria-label="Road map. Tap to expand or drag to pan." data-testid="live-road-map-view" onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onExpand?.()}}} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={e=>pointerEnd(e,true)}>
    <rect width={W} height={H} fill="#e7e9de"/>
    <g data-testid="live-map-scrolling-roads" data-world-center={center.x+' '+center.z} data-bearing={bearing} style={{transform:worldTransform,transformOrigin:'0 0',transition}}>
     {sea&&<><rect x={sea.x} y={sea.z-21} width={sea.width} height="25" fill="#e9ddbd"/><rect x={sea.x} y={sea.z} width={sea.width} height={sea.height} fill="#b6dce9"/></>}
     <RoadLayer groups={groups} scale={scale}/>
     {route&&<g data-testid="live-driving-route"><path d={route} fill="none" stroke="#f7fcff" strokeWidth={6/scale} strokeLinecap="round" strokeLinejoin="round"/><path d={route} fill="none" stroke="#287ae9" strokeWidth={4.2/scale} strokeLinecap="round" strokeLinejoin="round"/></g>}
    </g>
    {labels.map(l=><g key={l.id} style={{transform:svgTransform(l.x,l.y),transformOrigin:'0 0',transition}}>{l.kind==='road'?<text textAnchor="middle" dy=".35em" fontSize="12" fontWeight="650" fill="#34433b" stroke="#f8faf3" strokeWidth="2.8" paintOrder="stroke">{l.text}</text>:<><circle r="8.2" fill="#365e52" stroke="white" strokeWidth="1.4"/><g color="#fff"><PoiGlyph kind={l.kind}/></g><text y="18" textAnchor="middle" fontSize="11.5" fontWeight="650" stroke="#fff" strokeWidth="2.6" paintOrder="stroke" fill="#304a40">{l.text}</text></>}</g>)}
    {goalVisible&&<g transform={'translate('+goal.x+' '+goal.y+')'}><title>{destination?.name}</title><circle r="7.5" fill="#296fcb" stroke="#fff" strokeWidth="2"/><circle r="2.5" fill="white"/></g>}
    {edgeGoal&&follow&&<g transform={'translate('+edgeGoal.x+' '+edgeGoal.y+') rotate('+edgeGoal.angle+')'}><title>{destination?.name}</title><circle r="8" fill="#296fcb" stroke="#fff" strokeWidth="1.3"/><path d="M0 -6L5 4L0 2L-5 4Z" fill="#fff"/></g>}
    {marker.x>-15&&marker.x<W+15&&marker.y>-15&&marker.y<H+15&&<g data-testid="live-car-marker" data-world-position={car.x+' '+car.z} style={{transform:svgTransform(marker.x,marker.y,markerAngle),transformOrigin:'0 0',transition}}>
     <circle r="12.5" fill="#2879e9" opacity=".22"/><circle r="9.2" fill="#fff" stroke="#2365c1" strokeWidth="1.2"/><path d="M0 -10L7 7L0 4L-7 7Z" fill="#287ae9" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round"/>
    </g>}
    <g transform="translate(16 19)"><g style={{transform:'rotate('+bearing*RAD+'deg)',transformOrigin:'0 0',transition}}><path d="M0 -9L4 3L0 1L-4 3Z" fill="#cf4c46"/><path d="M0 9L4-3L0-1L-4-3Z" fill="#74857b"/></g><text x="0" y="-12" fontSize="9" fontWeight="800" textAnchor="middle" stroke="#fff" strokeWidth="2" paintOrder="stroke" fill="#36483f">N</text></g>
    <g transform="translate(6 171)" aria-hidden="true"><path d={'M0 -4V0H'+Math.round(width/5/10)*10*scale+'V-4'} fill="none" stroke="#3e514b" strokeWidth="1.2"/><text x="0" y="-6" fontSize="9" fill="#3e514b" stroke="#fff" strokeWidth="2" paintOrder="stroke">{formatDistance(Math.round(width/5/10)*10)}</text></g>
   </svg>
   <div className="driving-map-controls"><button type="button" aria-label="Zoom in road map" title="Zoom in" disabled={zoom===DRIVING_MAP_ZOOMS.length-1} onClick={()=>setZoom(v=>Math.min(DRIVING_MAP_ZOOMS.length-1,v+1))}><Plus size={15}/></button><button type="button" aria-label="Zoom out road map" title="Zoom out" disabled={zoom===0} onClick={()=>setZoom(v=>Math.max(0,v-1))}><Minus size={15}/></button>{!follow&&<button type="button" className="driving-map-recenter" aria-label="Recenter map on car" title="Recenter" onClick={()=>{bearingRef.current=unwrapBearing(manual.bearing,headingUpBearing(car.heading??0));setManual(null)}}><LocateFixed size={16}/></button>}</div>
  </div>
  {destination&&<div className="driving-map-directions"><div>{cue?<><TurnIcon size={15}/><b>{cue.text}{Number.isFinite(cue.distance)?' · '+formatDistance(cue.distance):''}</b></>:<b>{paths.some(p=>p.length>1)?'Follow blue route':'Route unavailable'}</b>}</div><small title={destination.name}>{Number.isFinite(remaining)?formatDistance(remaining)+' · ':''}{destination.name}</small></div>}
  <a className="driving-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{DRIVING_MAP_ATTRIBUTION}</a>
 </section>
}
