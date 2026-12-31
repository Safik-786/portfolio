import {useState} from 'react'
import {Info,LocateFixed,Maximize2,X} from 'lucide-react'
import DrivingMinimap from './DrivingMinimap.jsx'
import GameFlightChart from './GameFlightChart.jsx'
import OdishaOverview from './OdishaOverview.jsx'
import {DRIVING_MAP_ATTRIBUTION,regionalRailMapPaths} from './drivingMapData.js'
export default function RegionalTransitMap({position,mobile,walking=false,driver=false,route='compact',nextCode=null,placeTitle,mode='rail',flightTarget=null,detail,detailTitle,reducedMotion=false}){
 const [expanded,setExpanded]=useState(false),[follow,setFollow]=useState(false),[credits,setCredits]=useState(false)
 const expand=()=>{setFollow(true);setExpanded(true)}
 const close=()=>{setExpanded(false);setCredits(false)}
 const chartProps={position,mode,driver,railRoute:route,nextRailCode:nextCode,placeTitle,flightTarget}
 const flight=mode==='air',mapName=flight?'flight':'railway',Chart=flight?GameFlightChart:OdishaOverview
 if(walking&&!expanded)return <DrivingMinimap key="walk" mapMode="walk" expandLabel="Expand railway map" position={position} mobile={mobile} placeTitle={placeTitle} railPaths={regionalRailMapPaths} onExpand={expand}/>
 return <section className={'driving-minimap regional-transit-minimap'+(mobile?' driving-minimap-mobile':'')+(expanded?' regional-transit-expanded':'')} aria-label={flight?"Regional flight map":"Regional railway map"} data-testid={flight?"regional-flight-minimap":"regional-transit-minimap"}>
  {expanded?<><div className="regional-transit-map-toolbar"><button type="button" aria-label={flight?"Follow aircraft on map":walking?"Follow player on map":"Follow train on map"} title="Follow current location" aria-pressed={follow} onClick={()=>setFollow(v=>!v)}><LocateFixed size={15}/></button><button type="button" aria-label={"Close "+mapName+" map"} title="Close map" onClick={close}><X size={16}/></button></div>
   <Chart {...chartProps} reducedMotion={reducedMotion} follow={follow} compact={false} className="regional-transit-chart-full"/>
   {detail&&<div className="regional-transit-map-detail" title={detailTitle}>{detail}</div>}
   <div className="regional-transit-map-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{DRIVING_MAP_ATTRIBUTION}</a></div>
  </>:<div className="driving-map-view"><button type="button" className="regional-transit-map-canvas" aria-label={"Expand "+mapName+" map"} onClick={expand}><Chart {...chartProps} reducedMotion={reducedMotion} compact className="regional-transit-chart"/></button><button type="button" className="driving-map-icon driving-map-expand" aria-label={"Expand full "+mapName+" map"} onClick={expand}><Maximize2 size={14}/></button><button type="button" className="driving-map-icon driving-map-info" aria-label={'Map credits · '+DRIVING_MAP_ATTRIBUTION} aria-expanded={credits} onClick={()=>setCredits(v=>!v)}><Info size={12}/></button>{credits&&<div className="driving-map-credit-disclosure"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{DRIVING_MAP_ATTRIBUTION}</a></div>}</div>}
 </section>
}
