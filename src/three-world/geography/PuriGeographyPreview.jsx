import {useEffect,useMemo,useRef,useState} from 'react'
import * as THREE from 'three'
import {ArrowLeft,MapPin,Navigation,Play,Pause,Map,LocateFixed} from 'lucide-react'
import {PURI_ROADS,PURI_WATER,PURI_PARKING,PURI_TEMPLE,PURI_ANCHORS,PURI_BEACH_SHORE,SAFFIX_PROPOSED,REGIONAL_HIGHWAY_POINTS,GEOGRAPHY_BRANCH_ROADS,GEOGRAPHY_RAIL,GEOGRAPHY_PLACES,GEOGRAPHY_ROUTES,buildGeographyRoute,poseOnPath} from './realPuriNetwork.js'
import {createGeographyScene} from './geographyScene.js'
const poly=p=>p.map(v=>v.x+','+v.z).join(' ')
const water=PURI_WATER.flatMap(w=>w.points)
const local=[...PURI_ROADS.flatMap(r=>r.points),...water]
const full=[...local,...REGIONAL_HIGHWAY_POINTS,...GEOGRAPHY_RAIL,...GEOGRAPHY_BRANCH_ROADS.flatMap(d=>d.points)]
const bounds=p=>{const a=Math.min(...p.map(v=>v.x))-300,b=Math.min(...p.map(v=>v.z))-300,c=Math.max(...p.map(v=>v.x))+300,d=Math.max(...p.map(v=>v.z))+300;return [a,b,c-a,d-b].join(' ')}
const localBox=bounds(local),fullBox=bounds(full)
function GeographyMap({route,position,regional=false,follow=false}){
 const size=regional?750:390,view=follow?[position.x-size,position.z-size,size*2,size*2].join(' '):regional?fullBox:localBox
 const stroke=follow?8:regional?180:25
 return <svg viewBox={view} className="h-full w-full bg-[#354c42]" aria-label="Mapped Puri and Odisha roads">
  {PURI_WATER.map(w=><polyline key={w.id} points={poly(w.points)} fill="none" stroke="#65b8cf" strokeWidth={stroke*(w.kind==='river'?1.4:2)} />)}
  {PURI_ROADS.map(r=><polyline key={r.id} points={poly(r.points)} fill="none" stroke={r.class==='trunk'?'#f4d299':'#bbc6b0'} strokeWidth={stroke*(r.class==='trunk'?1.2:.5)} />)}
  <polyline points={poly(REGIONAL_HIGHWAY_POINTS)} fill="none" stroke="#f4d299" strokeWidth={stroke*1.2}/>
  {regional&&<>{GEOGRAPHY_BRANCH_ROADS.map(r=><polyline key={r.id} points={poly(r.points)} fill="none" stroke="#bbc6b0" strokeWidth={stroke*.62}/>)}<polyline points={poly(GEOGRAPHY_RAIL)} fill="none" stroke="#8fbda4" strokeWidth={stroke*.55} strokeDasharray={stroke*2+' '+stroke}/>{GEOGRAPHY_PLACES.filter(p=>['sakhigopal','dasia','pipili','dhauli','bhubaneswar','nandankanan'].includes(p.id)).map(p=><g key={p.id}><circle cx={p.center.x} cy={p.center.z} r={stroke*1.2} fill="#f8e7c9"/><text x={p.center.x+stroke*2} y={p.center.z} fontSize={stroke*3.2} fill="#fff">{p.name.split(' · ')[0]}</text></g>)}</>}
  {PURI_PARKING.map(p=><polygon key={p.id} points={poly(p.points)} fill="#62869a" stroke="#b8d8f8" strokeWidth={stroke*.5}><title>Mapped public parking area</title></polygon>)}
  <polygon points={poly(PURI_TEMPLE.polygon)} fill="#dbb678" stroke="#fff0cb" strokeWidth={stroke*.3}/>
  <circle cx={SAFFIX_PROPOSED.x} cy={SAFFIX_PROPOSED.z} r={stroke*1.2} fill="#dbb678"/>
  {!follow&&!regional&&<g fontSize={stroke*3} fill="#fff" paintOrder="stroke" stroke="#354c42" strokeWidth={stroke*.4}><text x={PURI_TEMPLE.x} y={PURI_TEMPLE.z-130}>Jagannath Temple</text><text x={SAFFIX_PROPOSED.x} y={SAFFIX_PROPOSED.z+110}>Saffix Tower (proposed)</text><text x={PURI_BEACH_SHORE.x+50} y={PURI_BEACH_SHORE.z+100}>Golden Beach</text>{PURI_WATER.filter(w=>w.kind==='river').map(w=><text key={w.id} x={w.points.at(-1).x+70} y={w.points.at(-1).z-120}>Mangala river mouth</text>)}<text x={PURI_ANCHORS.west.x} y={PURI_ANCHORS.west.z+110}>Western bypass</text><text x={PURI_ANCHORS.bypass.x} y={PURI_ANCHORS.bypass.z-80}>Eastern NH316</text></g>}
  {route&&<polyline points={poly(route.points)} fill="none" stroke="#56c7ff" strokeWidth={stroke*.8} strokeLinecap="round" strokeLinejoin="round"/>}
  <g transform={`translate(${position.x} ${position.z}) rotate(${180-position.heading*180/Math.PI})`}><circle r={stroke*1.4} fill="#1babe5" stroke="#fff" strokeWidth={stroke*.3}/><path d={`M0 ${-stroke} L${stroke*.55} ${stroke*.8} L0 ${stroke*.35} L${-stroke*.55} ${stroke*.8}Z`} fill="#fff"/></g>
 </svg>
}
export default function PuriGeographyPreview(){
 const [choice,setChoice]=useState('temple'),[playing,setPlaying]=useState(false),[mapOpen,setMapOpen]=useState(false),[overview,setOverview]=useState(false),[pace,setPace]=useState(1),[progress,setProgress]=useState(0),[error,setError]=useState('')
 const route=useMemo(()=>buildGeographyRoute(choice),[choice]);const host=useRef(null),runtime=useRef(null),control=useRef({route,playing,pace}),travel=useRef(0)
 control.current={route,playing,pace}
 const pose=poseOnPath(route,progress)??{...PURI_ANCHORS.beach,heading:0}
 function select(id){travel.current=0;setProgress(0);setPlaying(false);setChoice(id);setOverview(Boolean(GEOGRAPHY_ROUTES.find(r=>r.id===id)?.region))}
 useEffect(()=>{
  if(!host.current)return
  let renderer,world,frame=0,resize,last=0,publish=0
  try{
   renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1));renderer.setClearColor(0xb8ddea);host.current.appendChild(renderer.domElement)
   const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xb8ddea,180,1800)
   scene.add(new THREE.HemisphereLight(0xd7edff,0x989078,2.1));const sun=new THREE.DirectionalLight(0xfff3cf,1.8);sun.position.set(100,180,-50);scene.add(sun)
   world=createGeographyScene(scene);const camera=new THREE.PerspectiveCamera(63,1,.1,2400)
   resize=()=>{const el=host.current;if(!el)return;renderer.setSize(el.clientWidth,el.clientHeight,false);camera.aspect=el.clientWidth/Math.max(1,el.clientHeight);camera.updateProjectionMatrix()};resize();window.addEventListener('resize',resize)
   const loop=t=>{frame=requestAnimationFrame(loop);if(t-last<33)return;const dt=Math.min(.1,(t-last)/1000);last=t
    const c=control.current;if(c.playing&&c.route){travel.current=Math.min(c.route.length,travel.current+dt*25*c.pace);if(travel.current>=c.route.length){setPlaying(false)}}
    const p=poseOnPath(c.route,travel.current,1.65);if(!p)return
    world.update(dt,p);const ahead=poseOnPath(c.route,travel.current+6,1.65),h=ahead&&Math.hypot(ahead.x-p.x,ahead.z-p.z)>.3?Math.atan2(ahead.x-p.x,ahead.z-p.z):p.heading;const back=15,up=8;camera.position.set(p.x-Math.sin(h)*back,up,p.z-Math.cos(h)*back);camera.lookAt(p.x+Math.sin(h)*4,1.3,p.z+Math.cos(h)*4)
    renderer.render(scene,camera);if(t-publish>100){publish=t;setProgress(travel.current)}
   };frame=requestAnimationFrame(loop);runtime.current=world
  }catch(e){setError(e.message)}
  return()=>{cancelAnimationFrame(frame);if(resize)window.removeEventListener('resize',resize);world?.release();renderer?.dispose();renderer?.domElement.remove();runtime.current=null}
 },[])
 return <main className="fixed inset-0 overflow-hidden bg-[#122a24] text-[#f8e7c9]">
  <div ref={host} className="absolute inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full"/>
  {error&&<div className="absolute inset-0 flex items-center justify-center p-8 text-center">3D unavailable on this device. Open the map to review the road network.</div>}
  <header className="absolute left-2 right-2 top-2 flex justify-between gap-2"><a href="/3d" className="rounded-lg bg-[#122a24]/95 p-2"><ArrowLeft size={20}/></a><div className="rounded-lg bg-[#122a24]/95 px-3 py-2 text-xs">Real Puri · geography preview</div><button onClick={()=>setMapOpen(v=>!v)} className="rounded-lg bg-[#122a24]/95 p-2" aria-label="Open map"><Map size={20}/></button></header>
  <button className="absolute left-2 top-14 h-24 w-32 overflow-hidden rounded-lg border border-white/30 bg-[#122a24]" onClick={()=>setMapOpen(true)} aria-label="Expand geographic map"><GeographyMap route={route} position={pose} follow/></button>
  <div className="absolute bottom-3 left-1/2 w-[min(94vw,520px)] -translate-x-1/2 rounded-xl border border-white/20 bg-[#122a24]/95 p-3 text-xs">
   <label className="flex items-center gap-2"><MapPin size={16}/><select value={choice} onChange={e=>select(e.target.value)} className="min-w-0 flex-1 rounded-md bg-[#203b32] p-2 text-white">{GEOGRAPHY_ROUTES.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
   <div className="mt-2 flex items-center justify-between"><span>{(progress/1000).toFixed(2)} / {(route.length/1000).toFixed(2)} km · guided drive</span><span>24 traffic vehicles</span></div>
   <div className="my-2 h-1 overflow-hidden rounded bg-white/20"><div className="h-full bg-[#55c7ff]" style={{width:Math.min(100,progress/Math.max(1,route.length)*100)+'%'}}/></div>
   <div className="flex gap-2"><button onClick={()=>setPlaying(v=>!v)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#e9c78b] px-2 py-3 font-semibold text-[#142c26]">{playing?<><Pause size={16}/> Brake</>:<><Play size={16}/> Drive</>}</button><button onClick={()=>setPace(p=>p===1?4:p===4?10:1)} className="rounded-lg border border-white/25 px-3">Preview ×{pace}</button><button onClick={()=>{travel.current=0;setProgress(0);setPlaying(false)}} className="rounded-lg border border-white/25 px-3"><LocateFixed size={16}/></button></div>
  </div>
  {mapOpen&&<div className="absolute inset-0 z-40 grid place-items-center bg-black/70 p-2" onClick={()=>setMapOpen(false)}><section onClick={e=>e.stopPropagation()} className="flex h-[90dvh] w-[min(95vw,850px)] flex-col overflow-hidden rounded-xl border border-white/20 bg-[#122a24]"><header className="flex items-center justify-between p-3"><strong>Real Puri road network</strong><button onClick={()=>setOverview(v=>!v)} className="rounded-md border border-white/25 px-2 py-1">{overview?'Puri detail':'Odisha overview'}</button><button onClick={()=>setMapOpen(false)}>Close</button></header><div className="min-h-0 flex-1"><GeographyMap route={route} position={pose} regional={overview}/></div><footer className="px-3 py-2 text-[10px]">© <a href="https://www.openstreetmap.org/copyright" className="underline" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · compressed countryside · fictional tower placement</footer></section></div>}
 </main>
}
