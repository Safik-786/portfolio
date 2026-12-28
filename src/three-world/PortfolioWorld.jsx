import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Compass, Maximize, Minimize, Map, X, ChevronDown, ChevronUp, HelpCircle, ArrowRight, ArrowUp, Smartphone, Armchair, DoorOpen, MousePointer2, PanelRight, RefreshCw, Waves, Anchor, LogOut, CarFront, Volume2, VolumeX } from 'lucide-react'
import ExperienceCanvas from './ExperienceCanvas.jsx'
import MobileControls from './MobileControls.jsx'
import JetSkiControls from './JetSkiControls.jsx'
import CoastalMap from './CoastalMap.jsx'
import HelicopterControls from './HelicopterControls.jsx'
import { rooms, roomById, roomItems } from './worldData.js'
import { ROOF_HEIGHT, newJourney, liftLabel } from './towerJourney.js'

const isTouchDevice=()=>window.matchMedia('(pointer: coarse)').matches||window.innerWidth<768
const isPortrait=()=>window.matchMedia('(orientation: portrait)').matches
const button='rounded-lg border border-white/15 bg-[#122a24]/95 px-3 py-2 text-xs font-semibold text-white hover:bg-[#285146] focus-visible:outline-2 focus-visible:outline-[#f8e7c9] disabled:opacity-50'
const card='rounded-xl border border-white/15 bg-[#122a24]/95 shadow-xl backdrop-blur-sm'
const accent='rounded-lg bg-[#e9c78b] px-4 py-2 text-sm font-semibold text-[#122a24] hover:bg-[#f8e7c9] focus-visible:outline-2 focus-visible:outline-white'

export default function PortfolioWorld() {
  const location=useLocation(),navigate=useNavigate(),fromUrl=location.pathname.split('/')[2]
  const initial=useRef(roomById[fromUrl]?fromUrl:'reception'),commands=useRef(null),container=useRef(null),tour=useRef(null),lastRoute=useRef(initial.current)
  const [journey,setJourney]=useState(()=>liftLabel(newJourney(initial.current!=='reception'),{x:0,z:27.4}))
  const topFloor=journey.phase==='complete'
  const [seatInfo,setSeatInfo]=useState(null)
  const [doorInfo,setDoorInfo]=useState(null)
  const [beach,setBeach]=useState({outside:false,riding:false,driving:false,nearExit:false,available:null,dockDistance:0,speed:0})
  const vehicleActive=beach.riding||beach.driving||beach.helicopter
  const [soundMuted,setSoundMuted]=useState(false)
  const toggleAudio=()=>{const next=!soundMuted;setSoundMuted(next);commands.current?.muteAudio(next)}
  const roofFloor=journey.phase==='roof'
  const [current,setCurrent]=useState(initial.current),[selected,setSelected]=useState(null),[help,setHelp]=useState(false)
  const [mobile,setMobile]=useState(isTouchDevice),[portrait,setPortrait]=useState(isPortrait),[orientationDismissed,setOrientationDismissed]=useState(false),[autoRun,setAutoRun]=useState(false)
  const [directory,setDirectory]=useState(()=>!isTouchDevice()&&window.innerWidth>=768),[exhibits,setExhibits]=useState(()=>!isTouchDevice()&&window.innerWidth>=768)
  const [minimap,setMinimap]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState('')
  const [recovering,setRecovering]=useState(false)
  const pull=useRef(null),suppressPullClick=useRef(false),reloadStarted=useRef(false),[pullDistance,setPullDistance]=useState(0)
  const reload=()=>{if(reloadStarted.current)return;reloadStarted.current=true;commands.current?.stop();window.location.reload()}
  const pullStart=e=>{suppressPullClick.current=false;if(e.pointerType==='mouse'||pull.current)return;pull.current={id:e.pointerId,y:e.clientY,x:e.clientX,distance:0};e.currentTarget.setPointerCapture(e.pointerId)}
  const pullMove=e=>{const p=pull.current;if(!p||p.id!==e.pointerId)return;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>8)suppressPullClick.current=true;p.distance=Math.abs(e.clientX-p.x)>70?0:Math.max(0,e.clientY-p.y);setPullDistance(Math.min(80,p.distance))}
  const pullEnd=e=>{const p=pull.current;if(!p||p.id!==e.pointerId)return;pull.current=null;setPullDistance(0);if(e.type!=='pointerup')suppressPullClick.current=true;if(e.type==='pointerup'&&p.distance>=52)reload()}
  const [quality,setQuality]=useState('auto'),[reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [full,setFull]=useState(false),[copyStatus,setCopyStatus]=useState(''),[welcome,setWelcome]=useState(initial.current==='entrance')
  useEffect(()=>{if(help||(mobile&&portrait&&!orientationDismissed))commands.current?.stop()},[help,mobile,portrait,orientationDismissed])
  const room=current==='helicopter'?{name:'Emerald Helicopter',tagline:'Scenic coastal flight',description:'Fly around the city and land on the rooftop.'}:current==='helipad'?{name:'Rooftop Helipad',tagline:'Panoramic terrace',description:'Walk the rooftop and enjoy the coastal view.'}:current==='driving'?{name:'Coastal Supercar Drive',tagline:'Scenic driving loop',description:'Explore the coast on the circular boulevard.'}:current==='jetski'?{name:'Jet Ski Adventure',tagline:'Coastal waters',description:'Steer, accelerate and explore the ocean.'}:current==='beach'?{name:'Coastal Resort',tagline:'Explore the beach',description:'Walk to the jetty to ride a jet ski.'}:current==='reception'?{name:'Ground Reception',tagline:'The coastal observatory',description:'Call the lift from the illuminated standing circle.'}:current==='lift'?{name:'Observation Lift',tagline:'A panoramic journey',description:'Watch the coast unfold below.'}:roomById[current]||{name:'Central Corridor',tagline:'Choose a room',description:'All seven rooms connect through the central corridor.'}
  const items=roomItems[current]||[]
  const item=selected&&roomItems[selected.room]?.[selected.index]
  const Icon=item?.icon

  useEffect(()=>{
    const prev=document.body.style.overflow,html=document.documentElement.style.overflow,title=document.title
    document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden'
    document.title='Safik Mahammad | 3D Portfolio'
        const fn=()=>{setFull(Boolean(document.fullscreenElement));if(!document.fullscreenElement)screen.orientation?.unlock?.()}
    const resizeView=()=>{setMobile(isTouchDevice());setPortrait(isPortrait())}
    window.addEventListener('resize',resizeView);screen.orientation?.addEventListener?.('change',resizeView)
    const esc=e=>{if(e.key==='Escape'){setSelected(null);setHelp(false)}}
    document.addEventListener('fullscreenchange',fn);window.addEventListener('keydown',esc)
    return ()=>{
      document.body.style.overflow=prev;document.documentElement.style.overflow=html;document.title=title
      document.removeEventListener('fullscreenchange',fn);window.removeEventListener('keydown',esc)
      window.removeEventListener('resize',resizeView);screen.orientation?.removeEventListener?.('change',resizeView);screen.orientation?.unlock?.();clearInterval(tour.current)
    }
  },[])
  useEffect(()=>{
    if(!topFloor||!roomById[fromUrl]||!ready||error||lastRoute.current===fromUrl)return
    lastRoute.current=fromUrl
    commands.current?.goTo(fromUrl)
  },[fromUrl,ready,error,topFloor])
  const onRoom=useCallback(id=>{setCurrent(id);if(['reception','helipad','lift'].includes(id)){setWelcome(false);setSelected(null)}},[])
  const onSelect=useCallback(({room,index})=>{setSelected({room,index});setCopyStatus('');setWelcome(false)},[])
  const onError=useCallback(msg=>{setError(msg);setReady(false)},[])
  const onReady=useCallback(()=>setReady(true),[])
  const visit=id=>{
    if(!roomById[id]||(!topFloor&&!error))return
    setSelected(null);setWelcome(false);setCopyStatus('')
    if(error){setCurrent(id);navigate('/3d/'+id,{replace:true});return}
    if(fromUrl===id){lastRoute.current=id;commands.current?.goTo(id)}
    else navigate('/3d/'+id)
  }
  const returnToLift=()=>{
    if(!topFloor&&!roofFloor&&current!=='reception')return
    clearInterval(tour.current);tour.current=null;setSelected(null);setWelcome(false);setHelp(false)
    commands.current?.goToLift()
  }
  const stopTour=()=>{
    clearInterval(tour.current);tour.current=null;commands.current?.stop();setStatus('Guided tour stopped')
  }
  const startTour=()=>{
    clearInterval(tour.current);setWelcome(false);setHelp(false)
    let i=0
    const run=()=>{
      const r=rooms[i++]
      if(!r){clearInterval(tour.current);tour.current=null;setStatus('Guided tour completed');return}
      if(error){setCurrent(r.id)}
      lastRoute.current=r.id;navigate('/3d/'+r.id)
      commands.current?.goTo(r.id)
    }
    run();tour.current=setInterval(run,13000)
  }
  const fullscreen=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await container.current.requestFullscreen()}
    catch{setStatus('Fullscreen is not supported in this browser.')}
  }
    const landscape=async()=>{
    if(!document.fullscreenElement&&container.current?.requestFullscreen){
      try{await container.current.requestFullscreen()}catch{/* browser may require manual rotation */}
    }
    try{await screen.orientation?.lock?.('landscape')}catch{/* some browsers require manual rotation */}
    if(isPortrait())setStatus('Rotate your phone horizontally for the best experience.')
    else setOrientationDismissed(true)
  }
  const copyContact=async()=>{
    const address=item?.href?.startsWith('mailto:')?item.href.slice(7):''
    if(!address)return
    try{await navigator.clipboard.writeText(address);setCopyStatus('Email copied')}
    catch{setCopyStatus('Copy unavailable. Use the email link.')}
  }
  const selectExhibit=(index)=>{
    onSelect({room:current,index});commands.current?.inspect(current,index)
  }
  return (
    <div ref={container} className="fixed left-0 top-0 z-[1000] isolate overflow-hidden bg-[#122a24] text-white" style={{width:'100vw',height:mobile?'100dvh':'100vh'}} data-testid="portfolio-3d">
      {!error&&<ExperienceCanvas initialRoom={initial.current} commands={commands} onRoom={onRoom} onSelect={onSelect} onError={onError} onReady={onReady} onRecovering={setRecovering} onStatus={setStatus} onAutoRun={setAutoRun} onJourney={setJourney} onSeat={setSeatInfo} onDoor={setDoorInfo} onBeach={setBeach} reducedMotion={reduced} quality={quality}/>}
      {error&&<div className="absolute inset-0 flex items-center justify-center bg-[#122a24] px-6"><div className="max-w-xl text-center">
        <Compass size={54} className="mx-auto text-[#e9c78b]"/><h1 className="mt-4 font-serif text-3xl">{room.name}</h1><p className="mt-3 text-white/75">{room.description}</p>
        <p className="mt-4 text-sm text-[#e9c78b]">Interactive graphics unavailable. Room directory and exhibits remain accessible.</p>
        <button type="button" className={accent+' mt-4 inline-flex items-center gap-2'} onClick={reload}><RefreshCw size={16}/>Reload 3D</button>
      </div></div>}
      {!ready&&!error&&<div role="status" className="absolute inset-0 flex items-center justify-center bg-[#122a24] text-[#f8e7c9]">Preparing the architectural studio…</div>}

      {recovering&&!error&&<div role="status" className="absolute inset-0 z-40 grid place-items-center bg-[#122a24]/95"><div className="text-center text-[#f8e7c9]"><RefreshCw size={24} className="mx-auto mb-3 motion-safe:animate-spin"/><p className="text-sm">Restoring 3D graphics…</p><button type="button" onClick={reload} className={button+' mt-3'}>Reload now</button></div></div>}
      {mobile&&<div className="absolute top-0 left-1/2 z-50 -translate-x-1/2 select-none touch-none">
        <button type="button" onPointerDown={pullStart} onPointerMove={pullMove} onPointerUp={pullEnd} onPointerCancel={pullEnd} onLostPointerCapture={pullEnd} onClick={e=>{if(e.detail===0||!suppressPullClick.current)reload()}} aria-label="Reload 3D (pull down or tap)" className="flex h-6 w-16 items-start justify-center pt-1 focus-visible:outline-2 focus-visible:outline-white"><span className="h-1 w-9 rounded-full bg-white/70 shadow-sm"/></button>
        {pullDistance>8&&<div className="pointer-events-none absolute left-1/2 top-5 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-[#122a24]/95 px-3 py-1.5 text-xs shadow-lg" style={{transform:'translate(-50%,'+Math.min(44,pullDistance*.6)+'px)'}}><RefreshCw size={14}/>{pullDistance>=52?'Release to reload':'Pull to reload'}</div>}
      </div>}
      <header className={mobile?"pointer-events-none absolute left-0 right-0 top-0 flex items-center justify-between gap-2 p-2.5":"pointer-events-none absolute left-0 right-0 top-0 flex items-center justify-between gap-2 p-3 sm:p-5"}>
        {!(mobile&&(beach.outside||beach.helicopter))&&<div className={card+(mobile?' pointer-events-auto flex max-w-[34vw] items-center gap-1.5 px-2 py-1.5':' pointer-events-auto flex items-center gap-3 px-3 py-2 sm:px-5 sm:py-3')}>
          <Compass size={mobile?16:22} className="shrink-0 text-[#e9c78b]"/><div className="min-w-0"><p className={mobile?"hidden":"text-[9px] uppercase tracking-[.18em] text-[#e9c78b]"}>Safik Mahammad · 3D Studio</p><h1 className={mobile?"truncate font-serif text-xs":"font-serif text-sm sm:text-lg"}>{room.name}</h1></div>
        </div>}
        <div className="pointer-events-auto ml-auto flex items-center gap-1.5">
          <button type="button" className={button+' !px-2'} onClick={toggleAudio} disabled={!ready} aria-label={soundMuted?"Unmute game sounds":"Mute game sounds"} aria-pressed={soundMuted} title={soundMuted?"Sound off":"Sound on"}>{soundMuted?<VolumeX size={mobile?15:18}/>:<Volume2 size={mobile?15:18}/>}</button>
          {mobile&&<button type="button" className={button+' !px-2'} onClick={reload} aria-label="Reload 3D" title="Reload 3D"><RefreshCw size={15}/></button>}
          <button className={button+' hidden sm:inline-flex'} onClick={()=>setHelp(v=>!v)} aria-label="Controls and settings"><HelpCircle size={18}/></button>
          <button className={button} onClick={mobile&&!full?landscape:fullscreen} aria-label={full?'Exit fullscreen':'Fullscreen'}>{full?<Minimize size={17}/>:<Maximize size={17}/>}</button>
          <Link className={button+' flex items-center gap-1.5'} to="/"><ArrowLeft size={14}/>Classic</Link>
        </div>
      </header>

      {(topFloor||error)&&<div className={mobile?"absolute left-3 top-[66px] max-h-[34vh] w-36 overflow-auto landscape:w-40":"absolute left-3 top-20 max-h-[64vh] w-44 overflow-auto sm:left-5 sm:top-24 sm:w-60"}>
        <div className={card+' p-2'}>
          <button className="flex w-full items-center justify-between px-2 py-1.5 text-left text-xs font-semibold text-[#e9c78b]" onClick={()=>setDirectory(v=>!v)} aria-expanded={directory}>ROOM DIRECTORY {directory?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</button>
          {directory&&<nav aria-label="3D rooms" className="mt-1 space-y-1">
            {rooms.map(r=><button key={r.id} disabled={!ready&&!error} onClick={()=>visit(r.id)} className={'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-[#f8e7c9] sm:text-sm '+(current===r.id?'bg-[#e9c78b] text-[#122a24]':'text-white/90 hover:bg-white/10')} aria-current={current===r.id?'location':undefined}><span className="text-[10px] opacity-75">{r.label}</span>{r.name}</button>)}
          </nav>}
        </div>
        <button className={button+' mt-2 flex w-full items-center gap-2'} onClick={()=>setMinimap(v=>!v)} aria-expanded={minimap}><Map size={15}/>{minimap?'Hide map':'Floor plan'}</button>
        {minimap&&<div className={card+' mt-2 grid grid-cols-[1fr_20px_1fr] gap-1 p-2'}>
          {[['skills','contact'],['projects','products'],['cafe','agency']].map(pair=><div key={pair[0]} className="contents">
            <button className={'rounded p-1 text-[10px] '+(current===pair[0]?'bg-[#e9c78b] text-[#122a24]':'bg-white/10')} onClick={()=>visit(pair[0])}>{roomById[pair[0]].name}</button>
            <span aria-hidden="true" className="bg-[#e9c78b]/30"/>
            <button className={'rounded p-1 text-[10px] '+(current===pair[1]?'bg-[#e9c78b] text-[#122a24]':'bg-white/10')} onClick={()=>visit(pair[1])}>{roomById[pair[1]].name}</button>
          </div>)}
          <button className={'col-span-3 rounded py-1 text-[10px] '+(current==='entrance'?'bg-[#e9c78b] text-[#122a24]':'bg-white/10')} onClick={()=>visit('entrance')}>Entrance</button>
        </div>}
      </div>}

      {welcome&&ready&&current==='entrance'&&!selected&&<section className={card+(mobile?' absolute left-1/2 top-1/2 w-[min(80vw,380px)] -translate-x-1/2 -translate-y-1/2 p-3 text-center':' absolute bottom-28 left-1/2 w-[min(82vw,500px)] -translate-x-1/2 p-5 text-center sm:bottom-24 sm:p-6')}>
        <p className="text-[10px] uppercase tracking-[.23em] text-[#e9c78b]">A virtual architectural studio</p>
        <h2 className="mt-2 font-serif text-3xl sm:text-4xl">Welcome to my world.</h2>
        <p className="mt-2 text-sm text-white/80">Explore what I build, what I know and what I dream of.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2"><button className={accent} onClick={()=>visit('cafe')}>Start exploring <ArrowRight size={15} className="ml-1 inline"/></button>
          <button className={button} onClick={()=>setWelcome(false)}>Look around</button><Link className={button} to="/">Classic portfolio</Link></div>
      </section>}

      {(topFloor||error)&&items.length>0&&!selected&&<aside className={card+(mobile?' absolute right-3 top-[66px] max-h-[46vh] w-36 overflow-auto p-2':' absolute right-3 top-20 max-h-[53vh] w-36 overflow-auto p-2 sm:right-5 sm:top-24 sm:w-64 sm:p-3')}>
        <button className="flex w-full items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#e9c78b]" onClick={()=>setExhibits(v=>!v)} aria-expanded={exhibits}>Exhibits <PanelRight size={15}/></button>
        {exhibits&&<><p className="mb-2 mt-2 hidden font-serif text-sm sm:block">{room.tagline}</p>{items.map((i,index)=>
          <button key={index} className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#f8e7c9] sm:text-xs" onClick={()=>selectExhibit(index)}><MousePointer2 size={11} className="shrink-0 text-[#e9c78b]"/>{i.title}</button>)}</>}
      </aside>}
      {item&&<section className={card+' absolute bottom-24 right-3 top-20 max-h-[70vh] w-[min(90vw,390px)] overflow-y-auto p-5 sm:bottom-auto sm:right-5 sm:top-24'} aria-label="Exhibit details">
        <button onClick={()=>setSelected(null)} className="float-right rounded p-1 hover:bg-white/15" aria-label="Close exhibit"><X size={18}/></button>
        <p className="text-xs uppercase tracking-[.14em] text-[#e9c78b]">{item.subtitle}</p><h2 className="mt-2 font-serif text-2xl">{item.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/85">{item.description}</p>
        {Icon&&<div className="my-3 text-[#e9c78b]"><Icon size={38}/></div>}
        {item.details?.map((d,i)=><p key={i} className="mt-2 text-xs leading-relaxed text-white/70">{d}</p>)}
        {item.tags?.length>0&&<div className="mt-4 flex flex-wrap gap-1.5">{item.tags.map(tag=><span key={tag} className="rounded bg-white/10 px-2 py-1 text-[10px]">{tag}</span>)}</div>}
        {item.features?.length>0&&<ul className="mt-4 list-disc space-y-1.5 pl-4 text-xs text-white/75">{item.features.map(f=><li key={f}>{f}</li>)}</ul>}
        {item.href&&(item.href.startsWith('/')&&!item.href.endsWith('.pdf')?<Link className={accent+' mt-5 inline-block'} to={item.href}>{item.linkLabel}</Link>:<a className={accent+' mt-5 inline-block'} href={item.href} target={item.href.startsWith('https:')?'_blank':undefined} rel="noopener noreferrer">{item.linkLabel}</a>)}
        {selected?.room==='agency'&&!error&&<button className={button+' ml-2 mt-3'} onClick={()=>commands.current?.rotateChair(selected.index)}>Swivel nearest chair</button>}
        {selected?.room==='skills'&&item.title!=='Career timeline'&&!error&&<button className={button+' ml-2 mt-3'} onClick={()=>commands.current?.flipCard(selected.index)}>Flip 3D card</button>}
         {selected?.room==='products'&&!error&&<button className={button+' ml-2 mt-3'} onClick={()=>commands.current?.rotateProduct(selected.index)}>Rotate devices</button>}
        {item.title==='Email'&&<button className={button+' ml-2 mt-3'} onClick={copyContact}>Copy email</button>}
        {copyStatus&&<p className="mt-2 text-xs" role="status">{copyStatus}</p>}
      </section>}

      {help&&<aside className={card+' absolute left-1/2 top-1/4 z-10 max-h-[64vh] w-[min(92vw,420px)] -translate-x-1/2 overflow-auto p-4'}>
        <button className="float-right rounded p-1 hover:bg-white/15" aria-label="Close controls" onClick={()=>setHelp(false)}><X size={18}/></button>
        <h2 className="font-serif text-xl">Explore at your pace</h2>
        <p className="mt-2 text-sm text-white/80">Use the mobile joystick, hold Sprint or toggle Auto Run. On desktop, WASD / arrows move · drag to orbit · click the floor to walk · select an exhibit or press E · Shift runs · scroll to zoom · Escape stops movement.</p>
        <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/> Reduced motion</label>
        <label className="mt-3 flex items-center gap-2 text-sm">Graphics quality <select className="rounded bg-[#285146] p-1" value={quality} onChange={e=>setQuality(e.target.value)}><option value="auto">Auto</option><option value="low">Low</option><option value="high">High</option></select></label>
        {topFloor&&<><button className={button+' mt-3'} onClick={startTour}>Start guided tour</button><button className={button+' ml-2 mt-3'} onClick={stopTour}>Stop tour</button></>}
      </aside>}
      {!topFloor&&!beach.outside&&!beach.helicopter&&ready&&!error&&<div role="status" aria-live="polite" data-testid="lift-status" className={mobile?'pointer-events-none absolute left-1/2 top-[max(3.8rem,env(safe-area-inset-top))] z-10 w-[min(72vw,245px)] -translate-x-1/2 min-[700px]:landscape:top-[max(.75rem,env(safe-area-inset-top))]':'pointer-events-none absolute left-1/2 top-[76px] z-10 w-[min(88vw,380px)] -translate-x-1/2 sm:top-6'}>
        <div className={mobile?'rounded-lg border border-white/20 bg-[#122a24]/92 px-2.5 py-1.5 text-center shadow-lg backdrop-blur-sm':'rounded-xl border border-white/20 bg-[#122a24]/90 px-4 py-3 text-center shadow-xl backdrop-blur-sm'}>
          <p className={mobile?"text-[8px] font-semibold uppercase tracking-[.12em] text-[#e9c78b]":"text-[9px] uppercase tracking-[.20em] text-[#e9c78b]"}>{!mobile&&"Coastal Observatory / "}{journey.floor==='G'?'Ground floor':journey.floor==='H'?'Rooftop / Helipad':'Floor '+journey.floor}</p>
          <p className={mobile?"font-serif text-[13px] leading-tight":"mt-1 font-serif text-lg"}>{journey.title}</p>
          <p className={mobile?"mt-0.5 text-[10px] leading-snug text-white/80":"mt-1 text-xs leading-relaxed text-white/75"}>{journey.instruction}</p>
          {journey.moving&&<div className={mobile?'mt-1 flex items-center gap-2':'mt-3 flex items-center gap-3'}>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#e9c78b] transition-[width] duration-200" style={{width:Math.round(journey.height/ROOF_HEIGHT*100)+'%'}}/></div>
            <span className="text-[10px] tabular-nums text-[#e9c78b]">{journey.height} m</span>
          </div>}
        </div>
      </div>}
      {ready&&!error&&!beach.outside&&!beach.helicopter&&journey.action&&<div className="pointer-events-none absolute bottom-14 left-1/2 z-30 -translate-x-1/2 sm:bottom-16">
        {journey.action==='choose'?<section aria-label="Select lift destination" className={card+' pointer-events-auto min-w-[240px] p-2 text-center'}>
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#e9c78b]">Choose destination</p>
          <div className="flex gap-2">{journey.destinations.map(f=><button key={f.id} type="button" className={accent+' flex flex-1 items-center justify-center gap-1.5 !px-3 !py-2 text-xs'} onClick={()=>commands.current?.liftAction(f.id)}><ArrowUp size={15} className={f.id==='G'?'rotate-180':''}/>{f.short}</button>)}</div>
        </section>:<button type="button" className={accent+' pointer-events-auto flex min-w-[170px] items-center justify-center gap-2 rounded-full px-6 py-3 shadow-2xl focus-visible:outline-2'} onClick={()=>commands.current?.liftAction()}><ArrowUp size={19}/>Call lift{!mobile&&<kbd className="rounded border border-black/20 px-1.5 py-0.5 text-[10px]">E</kbd>}</button>}
      </div>}
      {ready&&!error&&doorInfo&&!journey.action&&!seatInfo?.seated&&<div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 text-center">
        <p className="mb-2 rounded-full bg-[#122a24]/95 px-3 py-1.5 text-xs font-semibold text-white">{doorInfo.title}</p>
        <button type="button" disabled={doorInfo.busy||doorInfo.blocked} className={accent+' pointer-events-auto flex min-w-[170px] items-center justify-center gap-2 rounded-full px-6 py-3 shadow-xl disabled:opacity-50'} onClick={()=>commands.current?.doorAction()}><DoorOpen size={19}/>{doorInfo.busy?(doorInfo.open?'Opening…':'Closing…'):doorInfo.open?'Close glass door':'Open glass door'}{!mobile&&<kbd className="rounded border border-black/20 px-1.5 py-0.5 text-[10px]">E</kbd>}</button>
        {doorInfo.blocked&&<p className="mt-1 rounded bg-[#122a24]/90 px-2 py-1 text-[10px]">Step clear of the doorway.</p>}
      </div>}
      {ready&&!error&&seatInfo&&!doorInfo&&!journey.action&&<div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 text-center">
        <p className="mb-2 rounded-full bg-[#122a24]/95 px-3 py-1.5 text-xs font-semibold text-white">{seatInfo.label}</p>
        <button type="button" className={accent+' pointer-events-auto flex min-w-[160px] items-center justify-center gap-2 rounded-full px-6 py-3 shadow-xl'} onClick={()=>commands.current?.seatAction()}><Armchair size={18}/>{seatInfo.seated?'Stand up':seatInfo.work?'Sit and work':'Sit down'}{!mobile&&<kbd className="rounded border border-black/20 px-1.5 py-0.5 text-[10px]">E</kbd>}</button>
      </div>}
      {ready&&!error&&roofFloor&&beach.flightAvailable&&!beach.helicopter&&<button type="button" className={accent+' absolute bottom-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full shadow-xl'} onClick={()=>commands.current?.mountHeli()}>Board helicopter {!mobile&&<kbd className="rounded border border-black/20 px-1.5 text-[10px]">E</kbd>}</button>}
      {ready&&!error&&beach.helicopter&&<>
        <section className={card+' pointer-events-none absolute left-1/2 top-[max(.75rem,env(safe-area-inset-top))] z-20 -translate-x-1/2 px-3 py-1.5 text-center'} aria-label="Flight instruments">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-[#e9c78b]">{beach.flightParking?'AUTOPILOT · '+(beach.flightStage==='climb'?'CLIMB':beach.flightStage==='return'?'RETURNING TO TOWER':'LANDING'):beach.flightLanded?'LANDED · HELIPAD':'EMERALD HELICOPTER'}</p>
          <p className="flex items-center justify-center gap-3 text-sm font-semibold tabular-nums"><span>{beach.flightSpeed} <small className="text-[9px] text-white/65">km/h</small></span><span>{beach.flightHeight} <small className="text-[9px] text-white/65">m ALT</small></span></p>
          <p className="text-[9px] text-white/75">{beach.flightParking?beach.flightDistance+' m to helipad':beach.flightLanded?'Hold Ascend to take off':!mobile?'W/S fly · A/D turn · R/F climb & descend':beach.flightDistance+' m from tower'}</p>
        </section>
        <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5">
          <button className={button} type="button" onClick={()=>commands.current?.switchPilotView()}>{beach.pilotView?'Chase view':'Cockpit'}</button>
          <button className={accent+' !px-3 !py-2 text-xs'} type="button" onClick={()=>commands.current?.parkHeli()}>{beach.flightParking?'Cancel autopilot':'Park'}</button>
          <button className={button} type="button" disabled={!beach.flightLanded} onClick={()=>commands.current?.dismountHeli()}>Exit</button>
        </div>
        {mobile&&!help&&!(portrait&&!orientationDismissed)&&<HelicopterControls commands={commands} disabled={beach.flightParking}/>}
      </>}
      {mobile&&!vehicleActive&&!error&&ready&&!help&&!selected&&!seatInfo?.seated&&!(portrait&&!orientationDismissed)&&<MobileControls commands={commands} autoRun={autoRun} disabled={!ready}/>}
      {ready&&!error&&(beach.outside||beach.helicopter)&&!help&&<CoastalMap mobile={mobile} location={beach} returnToTower={()=>beach.helicopter?commands.current?.parkHeli():commands.current?.returnToTower()}/>}
      {ready&&!error&&beach.outside&&<section className={card+' pointer-events-none absolute left-1/2 top-[max(3.3rem,env(safe-area-inset-top))] z-10 -translate-x-1/2 px-3 py-1.5 text-center landscape:top-3'} aria-label="Beach adventure status">
        {vehicleActive?<><p className="text-[9px] font-semibold uppercase tracking-wider text-[#e9c78b]">{beach.ski}{beach.riding?' jet ski':''}</p><p className="text-lg font-semibold tabular-nums">{beach.speed} <span className="text-[10px] text-white/70">km/h</span>{beach.driving&&<span className="ml-2 rounded bg-white/15 px-2 py-0.5 text-xs">{beach.gear}</span>}</p>{beach.driving&&<p className="text-[10px] font-medium tabular-nums text-white/75">{beach.rpm??800} RPM</p>}{!mobile&&<p className="text-[10px] text-white/70">W / S throttle &amp; brake · A / D steer{beach.driving?' · Space handbrake':''}</p>}</>:<><p className="text-[9px] font-semibold uppercase tracking-wider text-[#e9c78b]">Coastal resort</p><p className="text-xs text-white/85">{beach.availableCar?beach.availableCar+' ready to drive':beach.available?beach.available+' jet ski ready':beach.dockDistance+' m to jet ski pier'}</p>{status&&<p className="max-w-52 truncate text-[10px] text-white/65">{status}</p>}</>}
        <button type="button" className="pointer-events-auto mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#e9c78b] hover:text-white" onClick={()=>commands.current?.lookAtTower()}><ArrowUp size={12}/>Look at tower</button>
      </section>}
      {ready&&!error&&beach.outside&&!vehicleActive&&beach.available&&!beach.availableCar&&<button type="button" onClick={()=>commands.current?.mountSki()} className={accent+' absolute bottom-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full shadow-xl'}><Waves size={17}/>Ride {beach.available} jet ski{!mobile&&<kbd className="rounded border border-black/20 px-1 text-[10px]">E</kbd>}</button>}
      {ready&&!error&&beach.outside&&!vehicleActive&&beach.availableCar&&<button type="button" onClick={()=>commands.current?.mountCar()} className={accent+' absolute bottom-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full shadow-xl'}><CarFront size={17}/>Drive {beach.availableCar}{!mobile&&<kbd className="rounded border border-black/20 px-1 text-[10px]">E</kbd>}</button>}
      {ready&&!error&&beach.driving&&<div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2"><button type="button" disabled={beach.speed>2} onClick={()=>commands.current?.exitCar()} className={button+' flex items-center gap-1.5'}><LogOut size={14}/>Exit car</button><button type="button" onClick={()=>commands.current?.returnCar()} className={accent+' flex items-center gap-1.5 !px-3 !py-2 text-xs'}><CarFront size={15}/>Park</button></div>}
      {ready&&!error&&beach.riding&&<button type="button" onClick={()=>commands.current?.dockSki()} className={accent+' absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full shadow-xl'}><Anchor size={16}/>Return to dock</button>}
      {ready&&!error&&!beach.riding&&beach.nearExit&&current==='reception'&&!journey.action&&!seatInfo?.seated&&<button type="button" onClick={()=>commands.current?.toggleBeachDoor()} className={button+' absolute bottom-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 shadow-xl'}><DoorOpen size={16}/>{beach.doorOpen?'Close beach door':'Open beach door'}</button>}
      {mobile&&ready&&!error&&vehicleActive&&!beach.helicopter&&!help&&!(portrait&&!orientationDismissed)&&<JetSkiControls commands={commands} vehicle={beach.driving?'car':'jetski'}/>}
      {mobile&&portrait&&!orientationDismissed&&!error&&<div className="absolute inset-0 z-40 grid place-items-center bg-[#071410]/85 p-5 backdrop-blur-sm">
        <section className="max-w-xs rounded-2xl border border-white/20 bg-[#122a24] p-6 text-center shadow-2xl">
          <Smartphone className="mx-auto rotate-90 text-[#e9c78b]" size={48}/>
          <h2 className="mt-4 font-serif text-2xl">Rotate to landscape</h2>
          <p className="mt-2 text-sm text-white/75">Turn your phone sideways to explore the rooms with game-style controls.</p>
          <button className={accent+' mt-5 w-full'} onClick={landscape}>Enter landscape</button>
          <button className={button+' mt-2 w-full'} onClick={()=>setOrientationDismissed(true)}>Continue in portrait</button>
        </section>
      </div>}
      {!vehicleActive&&<footer className="absolute bottom-4 right-3 flex items-center gap-2 sm:bottom-5 sm:right-5">
        {ready&&!error&&current==='reception'&&<button type="button" className={accent+' flex items-center gap-1.5 !px-3 !py-2 text-xs'} onClick={()=>commands.current?.exitBeach()}><LogOut size={15}/>Exit to beach</button>}
        {ready&&!error&&beach.outside&&<><button type="button" className={button+' flex items-center gap-1.5'} onClick={()=>commands.current?.goPier()}><Waves size={14}/>Jet skis</button><button type="button" className={button+' flex items-center gap-1.5'} onClick={()=>commands.current?.goGarage()}><CarFront size={14}/>Supercars</button><button type="button" className={button} onClick={()=>commands.current?.returnBeach()}>Reception</button></>}
        <button className={button+' sm:hidden'} onClick={()=>setHelp(v=>!v)} aria-label="Controls and settings"><HelpCircle size={16}/></button>
        {topFloor&&!error&&<button className={button} onClick={()=>commands.current?.interact()}>Interact</button>}
        {(topFloor||roofFloor||current==='reception')&&!error&&<button className={button} onClick={returnToLift}>Lift</button>}
        {roofFloor&&!error&&<button className={accent+" !px-3 !py-2 text-xs"} onClick={()=>commands.current?.goHelipad()}>Helicopter</button>}
        {(topFloor||error)&&<button className={button} onClick={()=>visit('entrance')}>Entrance</button>}
      </footer>}
      {(topFloor&&(status||(!error&&!mobile)))&&<div role="status" className={card+' pointer-events-none absolute bottom-24 left-1/2 max-w-[46vw] -translate-x-1/2 px-3 py-2 text-center text-[10px] text-[#e9c78b] sm:bottom-5 sm:text-xs'}>{status||'WASD · Drag to orbit · Click to explore'}</div>}
    </div>
  )
}

