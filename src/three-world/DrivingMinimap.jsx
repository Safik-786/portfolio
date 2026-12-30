import {memo,useMemo,useRef,useState} from 'react'
import {LocateFixed,Maximize2,Info} from 'lucide-react'
import {DRIVING_MAP_W as W,DRIVING_MAP_H as H,DRIVING_MAP_CX as CX,DRIVING_MAP_CY as CY,DRIVING_MAP_CELL,DRIVING_MAP_ZOOMS,DRIVING_MAP_ATTRIBUTION,drivingRoadWindow,drivingRoadPaths,drivingProject,drivingPan,drivingLabels,drivingRoutePath,drivingPuriSea,headingUpBearing,unwrapBearing} from './drivingMapData.js'
import './drivingMinimap.css'
import LandmarkGlyph from './LandmarkGlyph.jsx'
const RAD=180/Math.PI
const PALETTE={highway:['#bfaa83','#ffdc8e'],arterial:['#c4bca7','#fdf3ce'],street:['#c4c8c1','#ffffff'],local:['#d2d4cb','#ffffff'],service:['#d1d4cb','#f8f9f3']}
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
export default function DrivingMinimap({position,paths=[],destination=null,target=null,mobile=false,reducedMotion=false,onExpand,mapMode='drive',placeTitle=null,railPaths=[],expandLabel=null}){
 const walking=mapMode==='walk',car=supportedPoint(position),[zoom,setZoom]=useState(2),[creditOpen,setCreditOpen]=useState(false),[manual,setManual]=useState(null),drag=useRef(null),bearingRef=useRef(headingUpBearing(car.heading??0)),carAngleRef=useRef(0)
 const width=DRIVING_MAP_ZOOMS[zoom],scale=W/width,follow=!manual
 // Unwrap headings before rotating so north-crossing never spins 360°.
 bearingRef.current=unwrapBearing(bearingRef.current,headingUpBearing(car.heading??0))
 const bearing=manual?.bearing??bearingRef.current,center=manual?.center??car
 const cellX=Math.floor(center.x/DRIVING_MAP_CELL),cellZ=Math.floor(center.z/DRIVING_MAP_CELL)
 const nearby=useMemo(()=>drivingRoadWindow({x:cellX*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2,z:cellZ*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2},width),[cellX,cellZ,width])
 const groups=useMemo(()=>drivingRoadPaths(nearby.segments,width),[nearby,width])
 const marker=drivingProject(car,center,width,bearing)
 const route=useMemo(()=>destination?drivingRoutePath(paths,nearby.cell,width):'',[paths,destination,nearby.cell,width]),sea=drivingPuriSea(center,width)
 const goal=target?drivingProject(target,center,width,bearing):null,goalVisible=goal&&goal.x>10&&goal.x<W-10&&goal.y>10&&goal.y<H-10
 const placeLabel=walking&&placeTitle?String(placeTitle).replace(/ Railway Station$/,' Railway').replace(/ Park Access$/,' Park'):null
 const rail=useMemo(()=>railPaths.length?drivingRoutePath(railPaths,nearby.cell,width):'',[railPaths,nearby.cell,width])
 const labels=drivingLabels(nearby,center,width,bearing,marker,{goal:goalVisible?goal:null,selectedId:destination?.id,placeLabel})
 const edgeGoal=goal&&!goalVisible?(()=>{const dx=goal.x-CX,dy=goal.y-CY,k=Math.min((CX-12)/Math.max(.001,Math.abs(dx)),(dy<0?CY-12:H-CY-12)/Math.max(.001,Math.abs(dy)));return {x:CX+dx*k,y:CY+dy*k,angle:Math.atan2(dx,-dy)*RAD}})():null
 carAngleRef.current=follow?0:unwrapBearing(carAngleRef.current,Math.PI-(car.heading??0)+bearing)
 const markerAngle=follow?0:carAngleRef.current*RAD
 const transition=reducedMotion||drag.current?'none':'transform 120ms linear'
 const worldTransform='translate('+CX+'px,'+CY+'px) rotate('+bearing*RAD+'deg) scale('+scale+') translate('+(-center.x)+'px,'+(-center.z)+'px)'
 function pointerDown(e){if(e.button!==0&&e.pointerType==='mouse')return;e.currentTarget.setPointerCapture?.(e.pointerId);const r=e.currentTarget.getBoundingClientRect();drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,center:{x:center.x,z:center.z},bearing,moved:false,sx:W/r.width,sy:H/r.height};e.stopPropagation()}
 function pointerMove(e){const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<6)return;d.moved=true;setManual({center:drivingPan(d.center,dx*d.sx,dy*d.sy,width,d.bearing),bearing:d.bearing});e.stopPropagation()}
 function pointerEnd(e,cancel=false){const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;e.currentTarget.releasePointerCapture?.(e.pointerId);if(!cancel&&!d.moved)onExpand?.();e.stopPropagation()}
 return <section className={'driving-minimap'+(mobile?' driving-minimap-mobile':'')} data-testid={walking?'live-regional-walking-minimap':'live-driving-minimap'} data-follow={follow?'true':'false'} aria-label={walking?'Live regional walking minimap':'Live driving minimap'}>
  <div className="driving-map-view">
   <svg viewBox={'0 0 '+W+' '+H} role="button" tabIndex={0} aria-label={(walking?'Walking':'Road')+' map. Tap to expand or drag to pan. Plus and minus keys zoom.'} data-testid="live-road-map-view" onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onExpand?.()}else if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(v=>Math.min(DRIVING_MAP_ZOOMS.length-1,v+1))}else if(e.key==='-'){e.preventDefault();setZoom(v=>Math.max(0,v-1))}}} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={e=>pointerEnd(e,true)}>
    <rect width={W} height={H} fill="#f0f2ef"/>
    <g data-testid="live-map-scrolling-roads" data-world-center={center.x+' '+center.z} data-bearing={bearing} style={{transform:worldTransform,transformOrigin:'0 0',transition}}>
     {sea&&<><rect x={sea.x} y={sea.z-21} width={sea.width} height="25" fill="#e9ddbd"/><rect x={sea.x} y={sea.z} width={sea.width} height={sea.height} fill="#b6dce9"/></>}
     <RoadLayer groups={groups} scale={scale}/>
     {rail&&<g data-testid="live-walking-rail-layer"><path d={rail} fill="none" stroke="#fff" strokeWidth={3.3/scale} strokeLinecap="round"/><path d={rail} fill="none" stroke="#728695" strokeWidth={1.8/scale} strokeDasharray={(4.2/scale)+' '+(2.3/scale)} strokeLinecap="round"/></g>}
     {route&&<g data-testid="live-driving-route"><path d={route} fill="none" stroke="#f7fcff" strokeWidth={6/scale} strokeLinecap="round" strokeLinejoin="round"/><path d={route} fill="none" stroke="#287ae9" strokeWidth={4.2/scale} strokeLinecap="round" strokeLinejoin="round"/></g>}
    </g>
    {labels.filter(l=>l.kind!=='road'&&Math.hypot(l.x-l.anchorX,l.y-l.anchorY)>2).map(l=><g key={l.id+'-leader'} aria-hidden="true"><path d={`M${l.anchorX} ${l.anchorY}L${l.x} ${l.y}`} fill="none" stroke="#8d9ca6" strokeWidth="1" strokeDasharray="2 2"/><circle cx={l.anchorX} cy={l.anchorY} r="1.8" fill="#fff" stroke="#687f90" strokeWidth=".8"/></g>)}
    {labels.map(l=><g key={l.id} data-driving-landmark={l.kind!=='road'?l.id.slice(4):undefined} style={{transform:svgTransform(l.x,l.y),transformOrigin:'0 0',transition}}>{l.kind==='road'?<text textAnchor="middle" dy=".35em" fontSize="12" fontWeight="650" fill="#344550" stroke="#f8faf3" strokeWidth="2.8" paintOrder="stroke">{l.text}</text>:<><title>{l.name}</title><rect x={-l.size*.48} y={-l.size*.53} width={l.size*.96} height={l.size*1.02} rx={l.size*.22} fill="#fff" fillOpacity=".86" stroke="#acb8c4" strokeWidth=".8"/><LandmarkGlyph kind={l.kind} transform={`scale(${l.size/50})`}/>{l.showLabel&&<text y={l.labelY} textAnchor="middle" fontSize="10.5" fontWeight="700" stroke="#fff" strokeWidth="2.3" paintOrder="stroke" fill="#344550">{l.text}</text>}</>}</g>)}
    {goalVisible&&<g transform={'translate('+goal.x+' '+goal.y+')'}><title>{destination?.name}</title><circle r="7.5" fill="#296fcb" stroke="#fff" strokeWidth="2"/><circle r="2.5" fill="white"/></g>}
    {edgeGoal&&follow&&<g transform={'translate('+edgeGoal.x+' '+edgeGoal.y+') rotate('+edgeGoal.angle+')'}><title>{destination?.name}</title><circle r="8" fill="#296fcb" stroke="#fff" strokeWidth="1.3"/><path d="M0 -6L5 4L0 2L-5 4Z" fill="#fff"/></g>}
    {marker.x>-15&&marker.x<W+15&&marker.y>-15&&marker.y<H+15&&<g data-testid={walking?'live-regional-player-marker':'live-car-marker'} data-world-position={car.x+' '+car.z} style={{transform:svgTransform(marker.x,marker.y,markerAngle),transformOrigin:'0 0',transition}}>
     <circle r="12.5" fill="#2879e9" opacity=".22"/><circle r="9.2" fill="#fff" stroke="#2365c1" strokeWidth="1.2"/><path d="M0 -10L7 7L0 4L-7 7Z" fill="#287ae9" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round"/>
    </g>}
    {placeLabel&&follow&&<g data-testid="regional-place-in-map"><title>{placeTitle}</title><text x={CX} y="31" textAnchor="middle" fontSize="11.0" fontWeight="750" stroke="#f0f2ef" strokeWidth="3.4" paintOrder="stroke" fill="#344550">{placeLabel.length>28?placeLabel.slice(0,27)+'…':placeLabel}</text></g>}
    <g transform="translate(16 19)"><g style={{transform:'rotate('+bearing*RAD+'deg)',transformOrigin:'0 0',transition}}><path d="M0 -9L4 3L0 1L-4 3Z" fill="#cf4c46"/><path d="M0 9L4-3L0-1L-4-3Z" fill="#74857b"/></g><text x="0" y="-12" fontSize="9" fontWeight="800" textAnchor="middle" stroke="#fff" strokeWidth="2" paintOrder="stroke" fill="#36483f">N</text></g>

   </svg>
   <button type="button" className="driving-map-icon driving-map-expand" aria-label={expandLabel??(walking?'Expand regional map':'Expand road map')} title="Expand map" onClick={onExpand}><Maximize2 size={14}/></button>
   {!follow&&<button type="button" className="driving-map-icon driving-map-recenter" aria-label={walking?'Recenter map on player':'Recenter map on car'} title="Recenter" onClick={()=>{bearingRef.current=unwrapBearing(manual.bearing,headingUpBearing(car.heading??0));setManual(null)}}><LocateFixed size={15}/></button>}
   <button type="button" className="driving-map-icon driving-map-info" aria-label={'Map credits · '+DRIVING_MAP_ATTRIBUTION} title={DRIVING_MAP_ATTRIBUTION} aria-expanded={creditOpen} onClick={()=>setCreditOpen(v=>!v)}><Info size={12}/></button>
   {creditOpen&&<div className="driving-map-credit-disclosure"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{DRIVING_MAP_ATTRIBUTION}</a></div>}
  </div>
 </section>
}
