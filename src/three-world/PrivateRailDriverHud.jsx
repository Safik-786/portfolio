import {useEffect,useState} from 'react'
import {Camera,ArrowRight,RotateCw,LogOut,LocateFixed,X,GitBranch,Route,Clock} from 'lucide-react'
import './railDriverControls.css'
import OdishaOverview from './OdishaOverview.jsx'

const panel='rounded-xl border border-white/15 bg-[#142c26]/95 text-white shadow-lg backdrop-blur-sm'
const button='rail-driver-icon-button flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl text-white disabled:opacity-40'
// Purpose-built pedal face: rounded cast metal, grip perforations and ribs.
// The silhouette itself is the touch control; no generic stop-sign glyph.
function BrakePedalIcon(){return <svg data-testid="rail-brake-pedal-icon" viewBox="0 0 56 62" aria-hidden="true" className="rail-brake-pedal-svg">
 <path d="M11 3.5h34c5 0 8.7 3.5 8.7 8.2l-2.3 36.8c-.4 6-3.8 9.4-8.5 9.4H13c-4.7 0-8.1-3.4-8.5-9.4L2.2 11.7C2.2 7 6 3.5 11 3.5Z" className="rail-pedal-face" strokeWidth="1.6"/>
 <path d="M10 9.4h36M11 52.7h34" fill="none" stroke="#e2e6ec" strokeOpacity=".35" strokeWidth="1.1" strokeLinecap="round"/>
 <g className="rail-pedal-grip">{[14,24,34].flatMap((y,row)=>[13,23,33,43].map((x,i)=><circle key={row+'-'+i} cx={x+(row%2 ? .6 : 0)} cy={y} r="2.1"/>))}</g>
 <g fill="none" stroke="#bfc5ce" strokeOpacity=".86" strokeWidth="1.2"><rect x="12" y="40" width="32" height="3.5" rx="1.75"/><rect x="12" y="46" width="32" height="3.5" rx="1.75"/></g>
 </svg>}
// Air-horn trumpet: flared bell, short air inlet and radiating sound waves.
function TrainHornIcon(){return <svg data-testid="rail-horn-icon" viewBox="0 0 56 48" aria-hidden="true" className="rail-horn-svg">
 <path d="M6 20h11c10 0 16-3.5 24-10v28c-8-6.5-14-10-24-10H6z" fill="#d6dbe2" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round"/>
 <path d="M7 20v8m7 0 3 10h7l-2.8-10" fill="#9299a5" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round"/>
 <path d="M41 8c4 2 5 7 5 16s-1 14-5 16V8Z" fill="#353b44" stroke="#e8edf2" strokeWidth="1.5"/>
 <path d="M49 16c2 2 2.7 5 2.7 8s-.7 6-2.7 8M53 11c3.1 4 3.6 8.6 3.6 13s-.5 9-3.6 13" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" transform="translate(-1 0)"/>
 </svg>}
function DriverPedal({commands,input,label,active}){
 const engage=()=>{commands.current?.privateRailPower?.(0);commands.current?.key(input,true)}
 const disengage=()=>commands.current?.key(input,false)
 const down=e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);engage()}
 const keyboard=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)engage()}}
 const keyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();disengage()}}
 return <button type="button" aria-label={label} aria-pressed={!!active} onPointerDown={down} onPointerUp={disengage} onPointerCancel={disengage} onLostPointerCapture={disengage} onKeyDown={keyboard} onKeyUp={keyup} onBlur={disengage} className="rail-driver-brake"><BrakePedalIcon/></button>
}
export default function PrivateRailDriverHud({transport:t,commands,mobile}){
 const [expanded,setExpanded]=useState(false),[follow,setFollow]=useState(false),[routeOpen,setRouteOpen]=useState(false)
 useEffect(()=>()=>{commands.current?.key('w',false);commands.current?.key('s',false);commands.current?.privateRailPower?.(0)},[commands])
 const remaining=Math.max(0,(t.intercityDisplayTotal??t.intercityTotal??0)-(t.intercityDisplayDistance??t.intercityDistance??0))
 const arrived=t.intercityPhase==='arrived'
 const cameraLabel=t.intercityExterior?'Cockpit view':'Exterior view'
 const exitLabel=t.privateRailExitStation==='BBS'?'Exit at Bhubaneswar':t.privateRailExitStation==='NAND'?'Exit at Nandankanan':'Exit at Puri'
 const mapLabel=t.intercityStation==='BBS'?'Bhubaneswar':t.intercityStation==='NAND'?'Nandankanan':t.intercityStation==='PURI'?'Puri':t.intercityPhase==='stationStop'?(t.intercityStationName??t.intercityStation):t.intercityNext?'Next · '+t.intercityNext:'Railway'
 return <>
  <div className={panel+' absolute left-3 top-3 z-30 overflow-hidden p-1 '+(expanded?'w-[min(86vw,370px)]':'w-[clamp(94px,20vw,150px)]')}>
   {expanded?<><div className="flex justify-between gap-2 px-1 pb-1"><button type="button" onClick={()=>setFollow(v=>!v)} aria-label="Follow train on map" aria-pressed={follow} className="rounded border border-white/20 p-1 text-white"><LocateFixed size={16}/></button><button type="button" aria-label="Close railway map" onClick={()=>setExpanded(false)} className="rounded border border-white/20 p-1 text-white"><X size={16}/></button></div><OdishaOverview position={t.intercityMap??{x:0,z:0}} mode="rail" driver railRoute={t.privateRailRoute??'compact'} nextRailCode={t.intercityNextCode} follow={follow} compact={false} className="max-h-[56vh] w-full"/></>:<button type="button" aria-label="Expand railway map" className="block w-full" onClick={()=>{setFollow(true);setExpanded(true)}}><OdishaOverview position={t.intercityMap??{x:0,z:0}} mode="rail" driver railRoute={t.privateRailRoute??'compact'} nextRailCode={t.intercityNextCode} compact className="h-[clamp(72px,18vh,118px)] w-full"/></button>}
   <div className="truncate px-1 py-0.5 text-center text-xs font-semibold text-[#f8e7c9]" aria-label="Current railway location">{mapLabel}</div>
   {Number.isFinite(t.intercityNextDisplayDistance)&&!t.intercityStation&&<div className="pb-0.5 text-center text-[10px] font-semibold tabular-nums text-white/85" aria-label="Distance to next station">{(t.intercityNextDisplayDistance/1000).toFixed(1)} km</div>}
  </div>
  <div className={panel+' pointer-events-none absolute left-1/2 top-3 z-30 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 text-xs font-semibold tabular-nums'} aria-label="Distance remaining" title={t.intercityDistanceKind==='route-equivalent'?'Real-route equivalent distance; gameplay geometry is compressed':t.intercityDistanceKind==='game-distance'?'Virtual route distance':undefined}>
   {(remaining/1000).toFixed(1)} km left
  </div>
  {t.privateRailStationPrompt&&<div className="rail-station-prompt absolute left-1/2 top-12 z-30 w-[min(58vw,232px)] -translate-x-1/2 rounded-xl p-2 text-white" data-testid="private-rail-station-prompt" role="group" aria-label={t.privateRailStationPrompt.name}>
   <div className="truncate px-1 pb-2 text-center text-sm font-semibold">{t.privateRailStationPrompt.name}</div>
   <div className="grid grid-cols-2 gap-2"><button type="button" onClick={()=>commands.current?.privateRailChooseStation?.(t.privateRailStationPrompt.code,'stop')} className="rail-station-stop min-h-10 rounded-lg px-2 font-semibold">Stop</button><button type="button" onClick={()=>commands.current?.privateRailChooseStation?.(t.privateRailStationPrompt.code,'skip')} className="rail-station-skip min-h-10 rounded-lg px-2 font-semibold">Skip</button></div>
  </div>}
  <div className="absolute bottom-[calc(clamp(50px,12vh,74px)+16px)] left-3 z-30">
   <button type="button" className={button} aria-label="Choose railway route" aria-expanded={routeOpen} title={t.privateRailPendingRoute?'Route change queued':t.privateRailRoute==='mapped'?'Long map-derived route':'Short route'} onClick={()=>setRouteOpen(v=>!v)}><GitBranch size={21}/>{t.privateRailPendingRoute&&<Clock size={12} className="absolute right-0 top-0 text-amber-300"/>}</button>
   {routeOpen&&<div className="rail-station-prompt absolute bottom-0 left-12 flex gap-2 rounded-xl p-2" role="group" aria-label="Railway route">
    {[['compact','Short route'],['mapped','Long route']].map(([id,label])=><button type="button" key={id} aria-label={label} title={label} aria-pressed={(t.privateRailPendingRoute??t.privateRailRoute??'compact')===id} onClick={()=>{commands.current?.privateRailSelectRoute?.(id);setRouteOpen(false)}} className={button+' flex-col gap-1 !h-14 !w-20 '+((t.privateRailPendingRoute??t.privateRailRoute??'compact')===id?'!border-amber-300':'')}><Route size={18}/><span className="text-[10px]">{id==='compact'?'Short':'Long'}</span></button>)}
   </div>}
  </div>
  <button type="button" className="rail-horn-button absolute bottom-3 left-3 z-30" aria-label="Sound train horn" onClick={()=>commands.current?.privateRailHorn?.()}><TrainHornIcon/></button>
  <div className="absolute bottom-3 right-3 z-30 flex max-w-[64vw] flex-wrap justify-end gap-2">
   <button type="button" className={button} aria-label={cameraLabel} onClick={()=>commands.current?.intercityCamera()}><Camera size={20} aria-hidden="true"/></button>
   {t.privateRailCanContinue&&<button type="button" className={button} aria-label={'Continue to '+t.privateRailContinueTarget} title={'Continue to '+t.privateRailContinueTarget} onClick={()=>commands.current?.privateRailContinue()}><ArrowRight size={20} aria-hidden="true"/></button>}
   {arrived&&<button type="button" className={button} aria-label="Turn around" onClick={()=>commands.current?.privateRailTurn()}><RotateCw size={20} aria-hidden="true"/></button>}
   {t.privateRailCanExit&&<button type="button" className={button} aria-label={exitLabel} title={exitLabel} onClick={()=>commands.current?.intercityBackToCity()}><LogOut size={20} aria-hidden="true"/></button>}
  </div>
  {<div className={"absolute top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2 "+(mobile?"right-3":"right-5")}>
   <DriverPedal commands={commands} input="s" label="Brake" active={t.privateRailBraking}/>
   <div className="rail-driver-accelerator relative flex h-[clamp(100px,30vh,190px)] w-[clamp(42px,10vh,56px)] items-center justify-center overflow-hidden">
    <div aria-hidden="true" className="absolute inset-y-3 left-2 flex w-1.5 flex-col justify-between">{Array.from({length:8},(_,i)=><span key={i} className={'h-1.5 rounded-sm '+(i<2?'bg-red-400':i<4?'bg-amber-300':'bg-emerald-400')}/>)}</div>
    <input type="range" min={0} max={1} step={0.125} value={t.privateRailThrottle??0} onChange={e=>commands.current?.privateRailPower?.(Number(e.currentTarget.value))} aria-label="Train power" className="rail-power-slider relative ml-2 h-[85%] w-6 touch-none cursor-ns-resize" style={{writingMode:'vertical-lr',direction:'rtl'}}/>
   </div>
  </div>}
 </>
}
