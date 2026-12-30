import { createElement, memo } from 'react'
import { Anchor, Bike, CarFront, CircleParking, Compass, Gauge, GitFork, LogOut, Mountain, PlaneLanding, RotateCcw, ScanEye, Waves } from 'lucide-react'
import './vehicleHud.css'

const point=(angle,radius)=>[54+radius*Math.sin(angle*Math.PI/180),50-radius*Math.cos(angle*Math.PI/180)]
const arc=(start,end,radius)=>{
 const [x1,y1]=point(start,radius),[x2,y2]=point(end,radius)
 return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${end-start>180?1:0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number.isFinite(n)?n:min))
const dialTicks=Array.from({length:19},(_,i)=>{const angle=-126+i*14;return {angle,outer:point(angle,43),inner:point(angle,i%3===0?37:40),major:i%3===0}})
const Speedometer=memo(function Speedometer({speed,maxSpeed,vehicleIcon:Icon}){
 const kph=Math.round(Math.max(0,Number(speed)||0)),angle=-126+252*clamp(kph/maxSpeed,0,1)
 return <div className="vehicle-speed" data-testid="vehicle-speedometer" aria-label={`Speed ${kph} kilometres per hour`}>
  <svg viewBox="0 0 108 92" aria-hidden="true">
   <path d={arc(-126,126,46)} className="vehicle-dial-track"/>
   {kph>0&&<path d={arc(-126,Math.max(-125.999,angle),46)} className="vehicle-dial-fill"/>}
   {dialTicks.map(({angle:tick,outer,inner,major})=><line key={tick} x1={inner[0]} y1={inner[1]} x2={outer[0]} y2={outer[1]} className={major?'vehicle-tick-major':'vehicle-tick'} />)}
   <path d={arc(angle-.65,angle+.65,46)} className="vehicle-dial-pointer"/>
  </svg>
  {createElement(Icon,{size:13,strokeWidth:2,className:"vehicle-speed-icon","aria-hidden":true})}
  <div className="vehicle-speed-reading"><span data-testid="vehicle-speed-value">{kph}</span><small>km/h</small></div>
 </div>
})
function GearMeter({gear,rpm,redline=8500}){
 const value=String(gear??'P'),rev=clamp((Number(rpm||800)-600)/(redline-600),0,1)
 const segments=Math.max(1,Math.ceil(rev*9))
 return <div className="vehicle-gear" data-testid="vehicle-gear-meter" aria-label={`Gear ${value}, ${Math.round(Number(rpm)||800)} revolutions per minute`}>
  <GitFork className="vehicle-gear-icon" size={15} strokeWidth={1.9} aria-hidden="true"/>
  <span className="vehicle-gear-value" data-testid="vehicle-gear-value">{value}</span>
  <div className="vehicle-tach" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} className={i<segments?(i>=7?'hot':'lit'):''}/>)}</div>
 </div>
}
function InstrumentChip({Icon,value,label,unit}){return <div className="vehicle-instrument-chip" aria-label={label}>{createElement(Icon,{"aria-hidden":true,size:15})}<strong>{value}</strong>{unit&&<small>{unit}</small>}</div>}

export function HudIconButton({Icon,label,onClick,disabled=false,primary=false,pressed,children}){
 return <button type="button" onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={pressed} title={label} className={'vehicle-hud-button'+(primary?' vehicle-hud-button-primary':'')}>{children??createElement(Icon,{"aria-hidden":true,size:18,strokeWidth:2.15})}</button>
}
export default function VehicleHud({beach,commands}){
 const helicopter=beach.helicopter,driving=beach.driving&&!helicopter
 const motorcycle=beach.motorcycle,redline=beach.bikeStyle==='sport'?14000:beach.bikeStyle==='classic'?6100:11000
 const label=helicopter?'Flight instruments':motorcycle?'Motorcycle instruments':driving?'Driving instruments':'Jet ski instruments'
 const articulationLocked=!!beach.vehicleBusy||!!beach.roofMoving||!!beach.exitCarPending
 const roofLabel=beach.roofMoving?(beach.roofOpen?'Opening convertible roof':'Closing convertible roof'):beach.roofOpen?'Close convertible roof':'Open convertible roof'
 return <section className={`vehicle-hud ${helicopter?'vehicle-hud-flight':''}`} aria-label={label} data-testid="vehicle-hud">
  <div className="vehicle-instrument-cluster">
   <Speedometer speed={helicopter?beach.flightSpeed:beach.speed} maxSpeed={motorcycle?beach.bikeStyle==='classic'?110:230:driving?180:helicopter?160:90} vehicleIcon={helicopter?Compass:motorcycle?Bike:driving?CarFront:Waves}/>
   {driving&&<GearMeter gear={beach.gear} rpm={beach.rpm} redline={motorcycle?redline:8500}/>}
   {helicopter&&<div className="vehicle-flight-meters">
     <InstrumentChip Icon={Mountain} value={beach.flightHeight??0} unit="m" label={`Altitude ${beach.flightHeight??0} metres`}/>
     <div className="vehicle-flight-status" title={beach.flightParking?`Autopilot: ${beach.flightStage??'returning'}`:beach.flightLanded?'Landed':'Manual flight'} aria-label={beach.flightParking?'Autopilot active':beach.flightLanded?'Landed':'Manual flight'}>{beach.flightParking?<RotateCcw size={15}/>:beach.flightLanded?<PlaneLanding size={15}/>:<Gauge size={15}/>}</div>
   </div>}
  </div>
  <div className="vehicle-hud-actions" aria-label="Vehicle actions">
   {helicopter?<><HudIconButton Icon={ScanEye} label={beach.pilotView?'Switch to chase view':'Switch to cockpit view'} onClick={()=>commands.current?.switchPilotView()} pressed={!!beach.pilotView}/><HudIconButton Icon={PlaneLanding} primary pressed={!!beach.flightParking} label={beach.flightParking?'Cancel autopilot':'Return and land on helipad'} onClick={()=>commands.current?.parkHeli()}/><HudIconButton Icon={LogOut} label="Exit helicopter" disabled={!beach.flightLanded} onClick={()=>commands.current?.dismountHeli()}/></>:driving?<>{beach.roofAvailable&&<HudIconButton Icon={CarFront} label={roofLabel} pressed={!!beach.roofOpen} disabled={articulationLocked} onClick={()=>commands.current?.toggleConvertibleRoof()}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 15.5V12l3-1.5 3.3-4.3h5.6l3.1 4.3 3 1.5v3.5M3 15.5h18M7 17h.01M17 17h.01M7 11h10"/>{beach.roofOpen?<path d="M10 3.5l2 2 2-2"/>:<path d="M10 4.7l2-2 2 2"/>}</svg></HudIconButton>}{!beach.regionalFreeDrive&&<HudIconButton Icon={CircleParking} primary label={beach.regional?"Return to Puri gateway":motorcycle?"Park motorcycle":"Park car"} disabled={articulationLocked} onClick={()=>beach.regional?commands.current?.leaveRegion():commands.current?.returnCar()}/>}<HudIconButton Icon={LogOut} label={beach.exitCarPending?(motorcycle?"Stopping to dismount motorcycle":"Stopping to exit car"):motorcycle?"Dismount motorcycle":"Exit car"} disabled={beach.regional&&!beach.regionalFreeDrive&&!beach.regionalCanExit||articulationLocked} onClick={()=>commands.current?.exitCar()}/></>:<HudIconButton Icon={Anchor} primary label="Return to dock" onClick={()=>commands.current?.dockSki()}/>}
  </div>
 </section>
}
