import {useEffect,useRef,useState} from 'react'
import {Camera,LogOut,Navigation,Plane,SquareParking} from 'lucide-react'
import {flightStickVector,FLIGHT_ACTION_KEYS} from './flightControlsInput.js'
import './flightControls.css'

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
function Airframe({bank=0}){return <g transform={'rotate('+bank+' 24 24)'} strokeLinejoin="round"><path d="M24 4c-2 0-3 3-3 6v8L5 27v4l16-5v10l-5 4v2l8-2 8 2v-2l-5-4V26l16 5v-4l-16-9v-8c0-3-1-6-3-6Z" fill="currentColor" stroke="#e8eef6" strokeWidth="1.25"/></g>}
function BankIcon({right=false}){return <svg viewBox="0 0 48 48" aria-hidden="true"><Airframe bank={right?25:-25}/><path d={right?'M34 8Q43 13 44 23m-5-5 5 5 3-5':'M14 8Q5 13 4 23m-3-5 3 5 5-5'} fill="none" stroke="#9cb9e8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function PitchIcon({down=false}){return <svg viewBox="0 0 48 48" aria-hidden="true"><g transform={down?'rotate(12 24 24)':'rotate(-12 24 24)'}><path d="M5 28h12l9-8h5l-4 8h9l4-3 4 1-3 5H9l-4-2Z" fill="currentColor" stroke="#eef3f9" strokeWidth="1.3" strokeLinejoin="round"/><path d="M12 32l-3 3h15" stroke="#9caec8" fill="none" strokeWidth="1.3"/></g><path d={down?'M24 7v9m-5-5 5 5 5-5':'M24 16V7m-5 5 5-5 5 5'} stroke="#9cb9e8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>}
function RudderIcon(){return <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#36424f" stroke="#8798ac" strokeWidth="1.2"/><path d="M15 18v15q0 9 8 9h6v10h6V42h6q8 0 8-9V18h-7v13q0 4-4 4H26q-4 0-4-4V18Z" fill="#c8d3df" stroke="#f0f5fc" strokeWidth="1.6" strokeLinejoin="round"/><rect x="26" y="32" width="12" height="9" rx="3" fill="#73859e"/><path d="M22 22h-7m34 0h-7M29 47h6" stroke="#95a7bb" strokeWidth="2" strokeLinecap="round"/></svg>}
function ThrottleIcon({reduce=false}){return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 37h25v5H6z" fill="#8997a7" stroke="#d7e0ed" strokeWidth="1"/><path d="M14 37 26 16" stroke="#d5dfec" strokeWidth="5" strokeLinecap="round"/><path d="M20 11h12a4 4 0 014 4v3a4 4 0 01-4 4H20a4 4 0 01-4-4v-3a4 4 0 014-4Z" fill="#b9cadb" stroke="#f0f5fc" strokeWidth="1.2"/><path d={reduce?'M40 22v10m-4-4 4 4 4-4':'M40 32V22m-4 4 4-4 4 4'} stroke={reduce?'#c2cad5':'#98c9ff'} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function BrakeIcon(){return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 5h20q4 0 5 4l2 29q0 5-4 5H11q-4 0-4-5l2-29q1-4 5-4Z" fill="#3b4552" stroke="#c5d0dd" strokeWidth="1.7"/><path d="M12 13h24M11 21h26M11 29h26M13 37h22" fill="none" stroke="#e5edf7" strokeWidth="2" strokeLinecap="round"/><path d="M22 7h4" stroke="#ff9b9b" strokeWidth="2" strokeLinecap="round"/></svg>}
function Hold({name,label,icon,commands,held,setActive,disabled=false}){
 const key=FLIGHT_ACTION_KEYS[name]
 const start=(id)=>{if(disabled||[...held.current.values()].includes(key))return false;held.current.set(id,key);commands.current?.key(key,true);setActive(v=>({...v,[key]:true}));return true}
 const finish=id=>{if(held.current.get(id)!==key)return;held.current.delete(id);commands.current?.key(key,false);setActive(v=>({...v,[key]:false}))}
 return <button type="button" className={'flight-hold-button flight-hold-'+name} aria-label={label} title={label} aria-pressed={[...held.current.values()].includes(key)} disabled={disabled}
 onPointerDown={e=>{e.preventDefault();e.stopPropagation();if(start(e.pointerId))e.currentTarget.setPointerCapture?.(e.pointerId)}}
 onPointerUp={e=>finish(e.pointerId)} onPointerCancel={e=>finish(e.pointerId)} onLostPointerCapture={e=>finish(e.pointerId)}
 onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();e.stopPropagation();start(key)}}} onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();finish(key)}}} onBlur={()=>finish(key)}>{icon}</button>
}
export function FlightControls({commands,throttle=0,landed=true,autopilot=false}){
 const pad=useRef(null),stickId=useRef(null),held=useRef(new Map()),[axis,setAxis]=useState({x:0,y:0}),[active,setActive]=useState({}),commandRef=useRef(commands);commandRef.current=commands
 const center=()=>{stickId.current=null;commandRef.current.current?.flightStick?.(0,0);setAxis({x:0,y:0})}
 useEffect(()=>{const release=()=>{for(const key of held.current.values())commandRef.current.current?.key(key,false);held.current.clear();center();setActive({})},visibility=()=>{if(document.hidden)release()}
  window.addEventListener('blur',release);window.addEventListener('orientationchange',release);document.addEventListener('visibilitychange',visibility)
  return()=>{window.removeEventListener('blur',release);window.removeEventListener('orientationchange',release);document.removeEventListener('visibilitychange',visibility);release()}
 },[])
 useEffect(()=>{if(landed)return;for(const [id,key] of held.current)if(key===' '){held.current.delete(id);commandRef.current.current?.key(key,false)}setActive(v=>({...v,' ':false}))},[landed])
 const vector=e=>{const b=pad.current?.getBoundingClientRect();if(!b)return;const v=flightStickVector(e.clientX-(b.left+b.width/2),e.clientY-(b.top+b.height/2),b.width*.39);setAxis(v);commands.current?.flightStick?.(v.x,v.y)}
 const down=e=>{if(stickId.current!==null||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.stopPropagation();stickId.current=e.pointerId;e.currentTarget.setPointerCapture?.(e.pointerId);vector(e)}
 const move=e=>{if(stickId.current===e.pointerId){e.preventDefault();e.stopPropagation();vector(e)}}
 const up=e=>{if(stickId.current===e.pointerId){e.stopPropagation();center()}}
 const power=Math.round(clamp(Number(throttle)||0,0,1)*100)
 return <div className="flight-controls" aria-label="Game flight controls" data-testid="flight-controls">
  <div ref={pad} className="flight-attitude-pad" aria-label="Flight stick: drag left or right to bank or steer, up or down to pitch. W/S power, A/D bank, R/F pitch." role="group" tabIndex={0} data-testid="flight-attitude-pad"
   onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
   <div className="flight-stick-mark flight-stick-up"><PitchIcon/></div><div className="flight-stick-mark flight-stick-down"><PitchIcon down/></div>
   <div className="flight-stick-mark flight-stick-left"><BankIcon/></div><div className="flight-stick-mark flight-stick-right"><BankIcon right/></div>
   <span className="flight-stick-handle" style={{transform:'translate(-50%,-50%) translate('+axis.x*26+'px,'+(-axis.y*26)+'px)'}}><RudderIcon/></span>
   <span className="flight-stick-center" aria-hidden="true"/>
  </div>
  <div className="flight-power-cluster">
   <div className={'flight-brake-wrap'+(active[' ']?' is-active':'')}><Hold name="brake" label="Ground brake" icon={<BrakeIcon/>} commands={commands} held={held} setActive={setActive} disabled={!landed}/></div>
   <div className="flight-throttle-rocker" data-autopilot={autopilot?'true':'false'}>
    <span className={active.w?'flight-power-press':''}><Hold name="throttle" label="Increase throttle" icon={<ThrottleIcon/>} commands={commands} held={held} setActive={setActive}/></span>
    <div className="flight-power-meter" role="meter" aria-label="Engine power" aria-valuemin={0} aria-valuemax={100} aria-valuenow={power}><span className="flight-power-track"><span style={{height:power+'%'}}/></span><span className="flight-power-number">{power}<small>%</small></span></div>
    <span className={active.s?'flight-power-press':''}><Hold name="reduce" label="Reduce throttle" icon={<ThrottleIcon reduce/>} commands={commands} held={held} setActive={setActive}/></span>
   </div>
  </div>
 </div>
}
export function FlightInstrumentStrip({speed=0,altitude=0,stage='Taxi',route=null,remaining=null,style}){
 return <div className="flight-instrument-strip" data-testid="flight-instrument-strip" role="status" aria-label="Game flight instruments">
  <span className="flight-instrument-value"><span className="flight-instrument-icon"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 22a11 11 0 1120 0M8 16h1m10 0h1M14 8v2m-6 2 1 1m10-1-1 1M14 20l5-8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/><circle cx="14" cy="20" r="1.6" fill="currentColor"/></svg></span><strong>{Math.max(0,Math.round(speed||0))}</strong><small>km/h</small></span>
  <span className="flight-instrument-value"><span className="flight-instrument-icon"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 22h20m-19-5h18M14 6v15m-4-11 4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg></span><strong>{Math.max(0,Math.round(altitude||0))}</strong><small>m</small></span>
  <span className="flight-stage"><small>{style==='sport'?'Asteria':route??'Jet'}</small><strong>{String(stage??'Taxi').replaceAll('-',' ')}</strong>{Number.isFinite(remaining)&&<small>{(remaining/1000).toFixed(1)} km</small>}</span>
 </div>
}
export function FlightDestinationCue({target,arrivalRunwayId,canSelectArrival=false,onSelectArrival}){
 const angle=useRef(null);if(!target){angle.current=null;return null}
 const n=target.relativeDegrees??0,old=angle.current??n
 angle.current=old+Math.atan2(Math.sin((n-old)*Math.PI/180),Math.cos((n-old)*Math.PI/180))*180/Math.PI
 return <div className="flight-destination-cue" data-testid="game-flight-destination" role="status" title="Direct virtual game-airport distance; not real-world aviation navigation">
  <span className="flight-destination-icon" aria-hidden="true"><svg viewBox="0 0 32 32" style={{transform:'rotate('+angle.current+'deg)'}}><circle cx="16" cy="16" r="14" fill="#e9f2ff" stroke="#2a78db" strokeWidth="1.2"/><path d="m16 5 8 17-8-5-8 5Z" fill="#2678df" stroke="#1b57a5" strokeWidth="1" strokeLinejoin="round"/></svg></span>
  <strong>{target.code==='BBS'?'Bhubaneswar':'Puri'}</strong><span>{target.arrived?'Arrived':(target.distance/1000).toFixed(1)+' km'}</span>
  {arrivalRunwayId&&!target.arrived&&<select className="flight-arrival-select" aria-label="Game arrival runway" title={canSelectArrival?'Choose a playable arrival runway':'Arrival runway locked for this leg'} value={arrivalRunwayId} disabled={!canSelectArrival} onChange={e=>onSelectArrival?.(e.target.value)}>{[1,2,3].map(n=><option key={n} value={target.code+'-'+n}>RWY {n}</option>)}</select>}
 </div>
}
export function FlightToolbar({regional=false,passenger=false,autopilot=false,canExit=false,commands,mobile}){
 const btn=(label,icon,onClick,opts={})=><button type="button" aria-label={label} title={label+(opts.key&&!mobile?' ('+opts.key+')':'')} aria-pressed={opts.pressed} disabled={opts.disabled} onClick={onClick} className={'flight-toolbar-btn'+(opts.blue?' flight-toolbar-blue':'')+(opts.state?' flight-toolbar-active':'')}>{icon}{opts.text&&<span>{opts.text}</span>}{opts.key&&!mobile&&<kbd>{opts.key}</kbd>}</button>
 return <div className="flight-toolbar" aria-label="Aircraft actions">
  {!passenger&&(regional?btn(autopilot?'Autopilot on':'Autopilot off',<Navigation size={18}/>,()=>commands.current?.regionalFlightAutopilot(),{pressed:autopilot,state:autopilot,key:'P',text:autopilot?'AUTO':'MANUAL',disabled:canExit}):btn(autopilot?'Cancel return':'Return',<SquareParking size={18}/>,()=>commands.current?.parkJet(),{key:'P',text:autopilot?'Cancel':'Return',state:autopilot}))}
  {!regional&&!passenger&&btn('Fly to BBS',<Plane size={17}/>,()=>commands.current?.regionalFlightStart('private'),{text:'Fly to BBS',blue:true})}
  {btn(regional?'Toggle flight camera':'Toggle cockpit view',<Camera size={20}/>,()=>regional?commands.current?.regionalFlightCamera():commands.current?.transportCamera(),{key:'C'})}
  {btn(passenger&&!regional?'Exit aircraft':'Exit',<LogOut size={19}/>,()=>regional?commands.current?.regionalFlightExit():passenger?commands.current?.airportPassengerAction():commands.current?.exitJet(),{disabled:!canExit,key:'X'})}
 </div>
}
