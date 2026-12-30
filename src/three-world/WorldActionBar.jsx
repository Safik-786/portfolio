import {ArrowUp,ArrowUpDown,Armchair,DoorOpen,Waves,LogOut,CarFront,Bike,Building2,Hand,TrainFront,Plane,Home} from 'lucide-react'
import {createElement} from 'react'
import {ROOF_HEIGHT} from './towerJourney.js'
import './worldActionBar.css'

// Keep the full action names for accessibility/tooltips, while the mobile
// HUD uses a short caption and recognizable white game-control pictogram.
export function WorldActionButton({icon,label,short=label,primary=false,mobile=false,onClick,disabled=false,iconClass='',className=''}) {
 return <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
  className={'world-action-button'+(primary?' world-action-primary':'')+(mobile?' world-action-mobile':'')+(className?' '+className:'')}>
  {createElement(icon,{size:mobile?19:17,strokeWidth:2,className:iconClass,'aria-hidden':true})}
  <span className="world-action-caption">{short}</span>
 </button>
}
export default function WorldActionBar({ready,error,beach,journey,topFloor,roofFloor,current,doorInfo,seatInfo,commands,returnToLift,visit,mobile=false}) {
 const enabled=ready&&!error
 const action=(icon,label,short,fn,primary=false,disabled=false,key=label,iconClass='')=><WorldActionButton key={key} icon={icon} label={label} short={short} primary={primary} mobile={mobile} disabled={disabled} iconClass={iconClass} onClick={fn}/>
 const call=(name,...args)=>()=>commands.current?.[name]?.(...args)
 const doorLabel=doorInfo?.blocked?'Step clear of the doorway':doorInfo?.open?'Close glass door':'Open glass door'
 const doorShort=doorInfo?.blocked?'Clear':doorInfo?.busy?(doorInfo.open?'Opening':'Closing'):doorInfo?.open?'Close':'Open'
 return <footer data-testid="world-action-bar" className={'world-action-bar'+(mobile?' world-action-bar-mobile':'')} aria-label="World actions">
  {enabled&&!topFloor&&!beach.outside&&!beach.helicopter&&journey.moving&&<div role="status" aria-live="polite" aria-label={journey.title+' — '+journey.instruction} data-testid="lift-status" className="world-action-status"><ArrowUpDown size={15} aria-hidden="true"/><span className="tabular-nums">{journey.target||journey.floor}</span><span className="world-action-progress"><span style={{width:Math.max(0,Math.min(100,Math.round(journey.height/ROOF_HEIGHT*100)))+'%'}}/></span></div>}
  {enabled&&!beach.outside&&!beach.helicopter&&journey.action&&(journey.action==='choose'?journey.destinations.map(f=>action(ArrowUp,'Lift to '+f.short,f.short,call('liftAction',f.id),true,false,f.id,f.id==='G'?'rotate-180':'')):action(ArrowUp,'Call lift','Lift',call('liftAction'),true))}
  {enabled&&doorInfo&&!journey.action&&!seatInfo?.seated&&action(DoorOpen,doorLabel,doorShort,call('doorAction'),true,doorInfo.busy||doorInfo.blocked)}
  {enabled&&seatInfo&&!doorInfo&&!journey.action&&action(Armchair,seatInfo.seated?'Stand up':seatInfo.work?'Sit and work':'Sit down',seatInfo.seated?'Stand':'Sit',call('seatAction'),true)}
  {enabled&&roofFloor&&beach.flightAvailable&&!beach.helicopter&&action(Plane,'Board helicopter','Board',call('mountHeli'),true)}
  {enabled&&beach.outside&&beach.available&&!beach.availableCar&&action(Waves,'Ride jet ski','Ride',call('mountSki'),true)}
  {enabled&&(beach.outside||beach.localFleetAvailable)&&beach.availableCar&&action(beach.availableMotorcycle?Bike:CarFront,beach.availableMotorcycle?'Ride motorcycle':'Drive car',beach.availableMotorcycle?'Ride':'Drive',call('mountCar'),true)}
  {enabled&&beach.nearExit&&current==='reception'&&!journey.action&&!seatInfo?.seated&&action(DoorOpen,beach.doorOpen?'Close door':'Open door',beach.doorOpen?'Close':'Open',call('toggleBeachDoor'))}
  {enabled&&current==='reception'&&action(LogOut,'Exit to beach','Beach',call('exitBeach'),true)}
  {enabled&&beach.outside&&<>
   {action(Waves,'Jet skis','Skis',call('goPier'))}
   {action(CarFront,'Supercars','Cars',call('goGarage'))}
   {action(Bike,'Motorcycles','Bikes',call('goMotorcycles'))}
   {action(Building2,'Reception','Lobby',call('returnBeach'))}
  </>}
  {topFloor&&!error&&action(Hand,'Interact','Use',call('interact'))}
  {(topFloor||roofFloor||current==='reception')&&!error&&action(ArrowUpDown,'Lift','Lift',returnToLift)}
  {roofFloor&&!error&&action(TrainFront,'Metro','Metro',call('goMetro'))}
  {roofFloor&&!error&&action(Plane,'Helicopter','Heli',call('goHelipad'),true)}
  {(topFloor||error)&&action(Home,'Entrance','Home',()=>visit('entrance'))}
 </footer>
}
