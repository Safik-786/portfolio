import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {Navigation,Building2} from 'lucide-react'
const pts=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18)))
const outline=pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join(' ')+' Z'
const blocks=Array.from({length:5},(_,row)=>Array.from({length:12},(_,col)=>({x:-590+col*104,z:-610+row*121}))).flat()
export default function CoastalMap({location,returnToTower,disabled,mobile=false}){
 const x=location.x??0,z=location.z??30,heading=location.heading??0
 const distance=Math.round(Math.hypot(x,z-30))
 const at=[Math.max(-670,Math.min(670,x)),Math.max(-704,Math.min(132,z))]
 return <div className={`pointer-events-auto absolute left-[max(.65rem,env(safe-area-inset-left))] z-20 overflow-hidden rounded-xl border border-white/25 bg-[#122a24]/90 shadow-xl backdrop-blur-sm ${mobile?"top-[max(.55rem,env(safe-area-inset-top))] w-[clamp(100px,17vw,148px)]":"top-[max(4.1rem,env(safe-area-inset-top))] w-[clamp(126px,19vw,195px)]"}`} aria-label="Coastal city minimap">
  {!mobile&&<div className="flex items-center justify-between border-b border-white/15 px-2 py-1"><span className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-white/85"><Navigation size={10}/> City map</span><span className="text-[9px] text-white/60">N ↑</span></div>}
  <svg viewBox="-700 -730 1400 875" className={mobile?"block w-full max-h-[21dvh]":"block w-full"} aria-label="Map of the road network, tower and player">
   <rect x="-700" y="-730" width="1400" height="875" fill="#39534b"/>
   <rect x="-700" y="75" width="1400" height="70" fill="#2b737e"/>
   <rect x="-700" y="52" width="1400" height="25" fill="#aa9875"/>
   {blocks.map(({x,z})=><rect key={x+','+z} x={x} y={z} width="60" height="46" fill="#85988b" opacity=".43" rx="7"/>)}
   <path d={outline} fill="none" stroke="#142b28" strokeWidth={ROAD_HALF*2+16}/>
   <path d={outline} fill="none" stroke="#e2d6b9" strokeWidth={ROAD_HALF*2+8}/>
   {CITY_STREETS.map((s,i)=><line key={i} x1={s.x0} x2={s.x1} y1={s.z0} y2={s.z1} stroke="#e2d6b9" strokeWidth={STREET_HALF*2+7} strokeLinecap="round"/>)}
   <circle cx="0" cy="30" r="39" fill="#17443a" stroke="#f7d69f" strokeWidth="8"/>
   <rect x="-16" y="3" width="32" height="54" rx="5" fill="#f7d69f"/>
   <path d="M-13 17H13M-13 30H13M-13 43H13" stroke="#17443a" strokeWidth="5"/>
   <text x="0" y="105" textAnchor="middle" fill="#fff6dc" fontSize="51" fontWeight="bold">TOWER</text>
   <g transform={'translate('+at[0]+' '+at[1]+') rotate('+(180-heading*180/Math.PI)+')'}><circle r="38" stroke="#f8ffff" strokeWidth="6" fill="#069ec1" opacity=".78"/><path d="M0 -43L25 34L0 15L-25 34Z" fill="#fff" stroke="#073d4b" strokeWidth="6" strokeLinejoin="round"/></g>
  </svg>
  <button type="button" disabled={disabled} className={`flex w-full items-center justify-between gap-1 border-t border-white/20 px-2 text-left text-[10px] font-semibold text-[#f8e7c9] hover:bg-white/10 disabled:opacity-50 ${mobile?"py-1":"py-1.5"}`} onClick={returnToTower}><span className="flex items-center gap-1"><Building2 size={12}/> Tower</span><span className="tabular-nums">{distance>=1000?(distance/1000).toFixed(1)+' km':distance+' m'}</span></button>
 </div>
}
