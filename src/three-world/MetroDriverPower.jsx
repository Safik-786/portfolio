import {useEffect} from 'react'
import {DriverPedal,RailPowerSlider,TrainHornIcon} from './PrivateRailDriverHud.jsx'
import './railDriverControls.css'

// Exactly the same shared railway pedal, notched power lever and horn.
// Metro has its own overlapping route and door logic; those remain in TransportHud.
export function MetroDriverPower({state:t,commands,mobile}){
 useEffect(()=>()=>{commands.current?.key('w',false);commands.current?.key('s',false);commands.current?.metroPower?.(0)},[commands])
 return <>
  <button type="button" className="rail-horn-button absolute bottom-3 left-3 z-30" aria-label="Sound metro horn" onClick={()=>commands.current?.metroHorn?.()}><TrainHornIcon/></button>
  <div className={'absolute top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2 '+(mobile?'right-3':'right-5')}>
   <DriverPedal commands={commands} input="s" label="Brake train" active={t.metroBraking} powerCommand="metroPower"/>
   <RailPowerSlider value={t.metroPower} label="Accelerate train / Metro power" onPower={value=>commands.current?.metroPower?.(value)}/>
  </div>
 </>
}
