import RegionalMap from './regional/RegionalMap.jsx'
import GameLoadingScreen from './GameLoadingScreen.jsx'
import {enterGameFullscreen,unlockGameOrientation} from './nativeFullscreen.js'
import LocationPicker from './LocationPicker.jsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Compass, Maximize, Minimize, Map, X, ChevronDown, ChevronUp, HelpCircle, ArrowRight, ArrowUp, Armchair, DoorOpen, MousePointer2, PanelRight, RefreshCw, Waves, LogOut, CarFront, Volume2, VolumeX, ArrowUpDown, AlertCircle, Navigation, Settings, Smartphone } from 'lucide-react'
import ExperienceCanvas from './ExperienceCanvas.jsx'
import MobileControls from './MobileControls.jsx'
import JetSkiControls from './JetSkiControls.jsx'
import CoastalMap from './CoastalMap.jsx'
import HelicopterControls from './HelicopterControls.jsx'
import TransportHud from './TransportHud.jsx'
import VehicleHud from './VehicleHud.jsx'
import { rooms, roomById, roomItems } from './worldData.js'
import { ROOF_HEIGHT, newJourney, liftLabel } from './towerJourney.js'

const isTouchDevice=()=>window.matchMedia('(pointer: coarse)').matches||window.innerWidth<768
const isPortrait=()=>window.matchMedia('(orientation: portrait)').matches
const button='rounded-lg border border-white/15 bg-[#122a24]/95 px-3 py-2 text-xs font-semibold text-white hover:bg-[#285146] focus-visible:outline-2 focus-visible:outline-[#f8e7c9] disabled:opacity-50'
const card='rounded-xl border border-white/15 bg-[#122a24]/95 shadow-xl backdrop-blur-sm'
const topMenuRow='flex h-[clamp(32px,9dvh,42px)] w-full items-center gap-2 rounded-md px-2.5 text-left text-xs text-[#f8e7c9] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#f8e7c9] disabled:opacity-40 [&>svg]:size-[18px] [&>svg]:shrink-0'
const accent='rounded-lg bg-[#e9c78b] px-4 py-2 text-sm font-semibold text-[#122a24] hover:bg-[#f8e7c9] focus-visible:outline-2 focus-visible:outline-white'

export default function PortfolioWorld() {
  const location=useLocation(),navigate=useNavigate(),fromUrl=location.pathname.split('/')[2]
  const initial=useRef(roomById[fromUrl]?fromUrl:'reception'),commands=useRef(null),container=useRef(null),tour=useRef(null),lastRoute=useRef(initial.current)
  const [journey,setJourney]=useState(()=>liftLabel(newJourney(initial.current!=='reception'),{x:0,z:27.4}))
  const topFloor=journey.phase==='complete'
  const [seatInfo,setSeatInfo]=useState(null)
  const [doorInfo,setDoorInfo]=useState(null)
  const [beach,setBeach]=useState({outside:false,riding:false,driving:false,nearExit:false,available:null,dockDistance:0,speed:0})
  const [transport,setTransport]=useState({zone:null}),[mapDestination,setMapDestination]=useState(null)
  const transportArea=Boolean(transport.zone),transportRiding=['train','jet','lift','intercity','intercityDriver'].includes(transport.zone)
  const vehicleActive=beach.riding||beach.driving||beach.helicopter||transportRiding
  const [soundMuted,setSoundMuted]=useState(false)
  const [settingsOpen,setSettingsOpen]=useState(false),settingsPanel=useRef(null)
  useEffect(()=>{
    if(!settingsOpen)return
    const outside=e=>{if(settingsPanel.current&&!settingsPanel.current.contains(e.target))setSettingsOpen(false)}
    const key=e=>{if(e.key==='Escape')setSettingsOpen(false)}
    window.addEventListener('pointerdown',outside);window.addEventListener('keydown',key)
    return()=>{window.removeEventListener('pointerdown',outside);window.removeEventListener('keydown',key)}
  },[settingsOpen])
  const toggleAudio=()=>{const next=!soundMuted;setSoundMuted(next);commands.current?.muteAudio(next)}
  const roofFloor=journey.phase==='roof'
  const [current,setCurrent]=useState(initial.current),[selected,setSelected]=useState(null),[help,setHelp]=useState(false)
  const [mobile,setMobile]=useState(isTouchDevice),[portrait,setPortrait]=useState(isPortrait),[landscapeLocked,setLandscapeLocked]=useState(()=>{try{return localStorage.getItem('odisha-landscape-lock')!=='off'}catch{return true}}),[autoRun,setAutoRun]=useState(false),[boostRun,setBoostRun]=useState(false)
  const [directory,setDirectory]=useState(()=>!isTouchDevice()&&window.innerWidth>=768),[exhibits,setExhibits]=useState(()=>!isTouchDevice()&&window.innerWidth>=768)
  const [minimap,setMinimap]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState('')
  const [loadProgress,setLoadProgress]=useState({progress:0,stage:'Loading world engine'})
  const [recovering,setRecovering]=useState(false),[notice,setNotice]=useState('')
  const noticeWarning=/unavailable|unsupported|not supported|blocked|stop|occupied|clear|before|rotate|closer|away from|path unavailable/i.test(notice)
  const noticeTimer=useRef(null)
  const setStatus=useCallback(message=>{clearTimeout(noticeTimer.current);setNotice(message||'');if(message)noticeTimer.current=setTimeout(()=>setNotice(''),3300)},[])
  useEffect(()=>()=>clearTimeout(noticeTimer.current),[])
  const pull=useRef(null),suppressPullClick=useRef(false),reloadStarted=useRef(false),[pullDistance,setPullDistance]=useState(0)
  const reload=()=>{if(reloadStarted.current)return;reloadStarted.current=true;commands.current?.stop();window.location.reload()}
  const pullStart=e=>{suppressPullClick.current=false;if(e.pointerType==='mouse'||pull.current)return;pull.current={id:e.pointerId,y:e.clientY,x:e.clientX,distance:0};e.currentTarget.setPointerCapture(e.pointerId)}
  const pullMove=e=>{const p=pull.current;if(!p||p.id!==e.pointerId)return;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>8)suppressPullClick.current=true;p.distance=Math.abs(e.clientX-p.x)>70?0:Math.max(0,e.clientY-p.y);setPullDistance(Math.min(80,p.distance))}
  const pullEnd=e=>{const p=pull.current;if(!p||p.id!==e.pointerId)return;pull.current=null;setPullDistance(0);if(e.type!=='pointerup')suppressPullClick.current=true;if(e.type==='pointerup'&&p.distance>=52)reload()}
  const [quality,setQuality]=useState('auto'),[reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const orientationDismissed=!landscapeLocked
  const lockPreference=useRef(landscapeLocked);lockPreference.current=landscapeLocked
  const autoFullscreen=useRef({portrait:isPortrait(),attempted:false,pending:isTouchDevice(),requesting:false})
  const [full,setFull]=useState(false),[copyStatus,setCopyStatus]=useState(''),[welcome,setWelcome]=useState(initial.current==='entrance')
  useEffect(()=>{if(help||(mobile&&portrait&&!orientationDismissed))commands.current?.stop()},[help,mobile,portrait,orientationDismissed])
  const room=transportArea?{name:transport.stationName??(transport.zone==='jet'?'Executive Jet':'City Metro'),tagline:'Coastal transport',description:'Explore the city by rail or air.'}:current==='helicopter'?{name:'Emerald Helicopter',tagline:'Scenic coastal flight',description:'Fly around the city and land on the rooftop.'}:current==='helipad'?{name:'Rooftop Helipad',tagline:'Panoramic terrace',description:'Walk the rooftop and enjoy the coastal view.'}:current==='driving'?{name:'Coastal Supercar Drive',tagline:'Scenic driving loop',description:'Explore the coast on the circular boulevard.'}:current==='jetski'?{name:'Jet Ski Adventure',tagline:'Coastal waters',description:'Steer, accelerate and explore the ocean.'}:current==='beach'?{name:'Puri Golden Beach',tagline:'Explore the beach',description:'Walk to the jetty to ride a jet ski.'}:current==='reception'?{name:'Ground Reception',tagline:'The coastal observatory',description:'Call the lift from the illuminated standing circle.'}:current==='lift'?{name:'Observation Lift',tagline:'A panoramic journey',description:'Watch the coast unfold below.'}:roomById[current]||{name:'Central Corridor',tagline:'Choose a room',description:'All seven rooms connect through the central corridor.'}
  const items=roomItems[current]||[]
  const item=selected&&roomItems[selected.room]?.[selected.index]
  const Icon=item?.icon

  useEffect(()=>{
    const prev=document.body.style.overflow,html=document.documentElement.style.overflow,title=document.title
    document.body.style.overflow='hidden';document.documentElement.style.overflow='hidden'
    document.title='Safik Mahammad | 3D Portfolio'
    const game=container.current
    const tryLandscapeFullscreen=()=>{
      const a=autoFullscreen.current
      if(a.requesting||a.attempted||!a.pending||!isTouchDevice()||!lockPreference.current||!game?.requestFullscreen)return
      if(navigator.userActivation&&!navigator.userActivation.isActive)return
      a.requesting=true
      enterGameFullscreen(game,{landscape:true}).then(result=>{a.attempted=result.fullscreen;a.pending=!result.fullscreen}).catch(()=>{a.attempted=false;a.pending=true}).finally(()=>{a.requesting=false})
    }
    const fn=()=>{const active=Boolean(document.fullscreenElement);setFull(active);if(!active){unlockGameOrientation();autoFullscreen.current.pending=false;autoFullscreen.current.attempted=true}}
    const resizeView=()=>{const p=isPortrait(),a=autoFullscreen.current;setMobile(isTouchDevice());setPortrait(p)
      if(p!==a.portrait){a.portrait=p;if(!document.fullscreenElement&&lockPreference.current){a.attempted=false;a.pending=true}}
      tryLandscapeFullscreen()
    }
    const onGesture=e=>{if(e.target?.closest?.('[data-fullscreen-control]'))return;tryLandscapeFullscreen()}
    const orientationQuery=window.matchMedia('(orientation: portrait)');orientationQuery.addEventListener?.('change',resizeView)
    window.addEventListener('pointerup',onGesture,true);window.addEventListener('click',onGesture,true);window.addEventListener('resize',resizeView);screen.orientation?.addEventListener?.('change',resizeView)
    if(isTouchDevice()&&lockPreference.current)tryLandscapeFullscreen()
    const esc=e=>{if(e.key==='Escape'){setSelected(null);setHelp(false)}}
    document.addEventListener('fullscreenchange',fn);window.addEventListener('keydown',esc)
    return ()=>{
      document.body.style.overflow=prev;document.documentElement.style.overflow=html;document.title=title
      document.removeEventListener('fullscreenchange',fn);window.removeEventListener('keydown',esc)
      window.removeEventListener('pointerup',onGesture,true);window.removeEventListener('click',onGesture,true);window.removeEventListener('resize',resizeView);screen.orientation?.removeEventListener?.('change',resizeView);orientationQuery.removeEventListener?.('change',resizeView);unlockGameOrientation();if(document.fullscreenElement===game)document.exitFullscreen?.().catch(()=>{});clearInterval(tour.current)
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
    const a=autoFullscreen.current;a.pending=false;a.attempted=true
    try{
      if(document.fullscreenElement){unlockGameOrientation();await document.exitFullscreen()}
      else await enterGameFullscreen(container.current,{landscape:mobile&&lockPreference.current})
    }catch{setStatus('Tap to enter fullscreen, or rotate your phone manually.')}
  }
  const landscape=async()=>{
    const a=autoFullscreen.current;if(a.requesting)return
    a.requesting=true
    try{const result=await enterGameFullscreen(container.current,{landscape:true});a.attempted=result.fullscreen;a.pending=!result.fullscreen
      if(!result.locked&&isPortrait())setStatus('Enable auto-rotate and turn your phone sideways.')
    }catch{a.pending=true;a.attempted=false;setStatus('Enable auto-rotate and turn your phone sideways.')}
    finally{a.requesting=false}
  }
  const toggleLandscape=()=>{
    const next=!landscapeLocked;lockPreference.current=next;setLandscapeLocked(next)
    try{localStorage.setItem('odisha-landscape-lock',next?'on':'off')}catch{}
    if(next){autoFullscreen.current.pending=true;autoFullscreen.current.attempted=false;landscape()}
    else{autoFullscreen.current.pending=false;unlockGameOrientation()}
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
    <div ref={container} className="fixed left-0 top-0 z-[1000] isolate overflow-hidden bg-[#122a24] text-white" style={{width:full?'100%':'100vw',height:full?'100%':mobile?'100dvh':'100vh'}} data-testid="portfolio-3d">
      {!error&&<ExperienceCanvas initialRoom={initial.current} commands={commands} onRoom={onRoom} onSelect={onSelect} onError={onError} onReady={onReady} onProgress={setLoadProgress} onRecovering={setRecovering} onStatus={setStatus} onAutoRun={setAutoRun} onBoostRun={setBoostRun} onJourney={setJourney} onSeat={setSeatInfo} onDoor={setDoorInfo} onBeach={setBeach} onTransport={setTransport} reducedMotion={reduced} quality={quality} overlayOpen={!!selected||help||(mobile&&portrait&&!orientationDismissed)}/>}
      {error&&<div className="absolute inset-0 flex items-center justify-center bg-[#122a24] px-6"><div className="max-w-xl text-center">
        <Compass size={54} className="mx-auto text-[#e9c78b]"/><h1 className="mt-4 font-serif text-3xl">{room.name}</h1><p className="mt-3 text-white/75">{room.description}</p>
        <p className="mt-4 text-sm text-[#e9c78b]">Interactive graphics unavailable. Room directory and exhibits remain accessible.</p>
        <button type="button" className={accent+' mt-4 inline-flex items-center gap-2'} onClick={reload}><RefreshCw size={16}/>Reload 3D</button>
      </div></div>}
      {!error&&(!ready||mobile&&portrait&&landscapeLocked)&&<GameLoadingScreen progress={ready?100:loadProgress.progress} stage={ready?'Ready to explore':loadProgress.stage} reduced={reduced} onEnter={ready&&mobile&&portrait&&landscapeLocked?landscape:undefined}/>}

      {recovering&&!error&&<div role="status" className="absolute inset-0 z-40 grid place-items-center bg-[#122a24]/95"><div className="text-center text-[#f8e7c9]"><RefreshCw size={24} className="mx-auto mb-3 motion-safe:animate-spin"/><p className="text-sm">Restoring 3D graphics…</p><button type="button" onClick={reload} className={button+' mt-3'}>Reload now</button></div></div>}
      {mobile&&<div className="absolute top-0 left-1/2 z-50 -translate-x-1/2 select-none touch-none">
        <button type="button" onPointerDown={pullStart} onPointerMove={pullMove} onPointerUp={pullEnd} onPointerCancel={pullEnd} onLostPointerCapture={pullEnd} onClick={e=>{if(e.detail===0||!suppressPullClick.current)reload()}} aria-label="Reload 3D (pull down or tap)" className="flex h-6 w-16 items-start justify-center pt-1 focus-visible:outline-2 focus-visible:outline-white"><span className="h-1 w-9 rounded-full bg-white/70 shadow-sm"/></button>
        {pullDistance>8&&<div className="pointer-events-none absolute left-1/2 top-5 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-[#122a24]/95 px-3 py-1.5 text-xs shadow-lg" style={{transform:'translate(-50%,'+Math.min(44,pullDistance*.6)+'px)'}}><RefreshCw size={14}/>{pullDistance>=52?'Release to reload':'Pull to reload'}</div>}
      </div>}
      <header className={(mobile?"pointer-events-none absolute left-0 right-0 top-0 flex items-center justify-between gap-2 p-2.5":"pointer-events-none absolute left-0 right-0 top-0 flex items-center justify-between gap-2 p-3 sm:p-5")+(ready&&mobile&&portrait&&landscapeLocked?" z-[110]":"")}>

        <div ref={settingsPanel} className="pointer-events-auto relative z-[45] ml-auto">
          <button type="button" className="grid size-10 place-items-center rounded-lg border border-white/20 bg-[#122a24]/95 text-[#f8e7c9] shadow-md hover:bg-[#285146] focus-visible:outline-2 focus-visible:outline-[#f8e7c9]" onClick={()=>setSettingsOpen(v=>!v)} aria-label="Game settings" aria-expanded={settingsOpen} aria-controls="game-settings-menu"><Settings size={19}/></button>
          {settingsOpen&&<nav id="game-settings-menu" aria-label="Game settings menu" className="absolute right-0 top-full mt-1.5 flex w-[132px] flex-col gap-0.5 rounded-xl border border-white/20 bg-[#122a24]/98 p-1.5 shadow-xl">
            <LocationPicker commands={commands} disabled={!ready||Boolean(error)||vehicleActive||beach.regional||beach.vehicleBusy||journey.moving} menuRow={topMenuRow}/>
            <button type="button" className={topMenuRow} onClick={toggleAudio} disabled={!ready} aria-label={soundMuted?"Unmute game sounds":"Mute game sounds"} aria-pressed={soundMuted}>{soundMuted?<VolumeX/>:<Volume2/>}<span>{soundMuted?'Sound off':'Sound on'}</span></button>
            <button type="button" className={topMenuRow} onClick={reload} aria-label="Reload 3D"><RefreshCw/><span>Reload</span></button>
            <button type="button" className={topMenuRow} onClick={()=>{setHelp(v=>!v);setSettingsOpen(false)}} aria-label="Controls and settings"><HelpCircle/><span>Help</span></button>
            <button type="button" className={topMenuRow} data-fullscreen-control onClick={()=>{setSettingsOpen(false);fullscreen()}} aria-label={full?'Exit fullscreen':'Fullscreen'}>{full?<Minimize/>:<Maximize/>}<span>{full?'Exit full':'Fullscreen'}</span></button>
            {mobile&&<button type="button" data-fullscreen-control className={topMenuRow} onClick={toggleLandscape} aria-pressed={landscapeLocked} aria-label="Landscape lock"><Smartphone/><span>Landscape {landscapeLocked?'On':'Off'}</span></button>}
            <Link className={topMenuRow} aria-label="Return to classic portfolio" title="Classic portfolio" to="/"><ArrowLeft/><span>Classic</span></Link>
          </nav>}
        </div>
      </header>

      {(!vehicleActive&&(topFloor||error))&&<div className={mobile?"absolute left-3 top-[120px] max-h-[27vh] w-36 overflow-auto landscape:w-40":"absolute left-3 top-32 max-h-[54vh] w-44 overflow-auto sm:left-5 sm:top-32 sm:w-60"}>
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

      {!vehicleActive&&(topFloor||error)&&items.length>0&&!selected&&<aside className={card+(mobile?' absolute right-3 top-[66px] max-h-[46vh] w-36 overflow-auto p-2':' absolute right-3 top-20 max-h-[53vh] w-36 overflow-auto p-2 sm:right-5 sm:top-24 sm:w-64 sm:p-3')}>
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
        <h2 className="font-serif text-xl">Controls</h2>
        <p className="mt-2 text-sm text-white/80">{beach.helicopter?'W/S fly · A/D turn · R/F climb and descend. Use the landing icon to return and the exit icon once landed.':beach.driving?'W/S accelerate and brake · A/D steer · Space handbrake. On touchscreens, use the four arrow buttons. Tap Exit to stop and get out.':beach.riding?'W/S throttle and brake · A/D steer. On touchscreens, use the four arrow buttons. Tap the anchor to return to the dock.':'Use the mobile joystick, Sprint or Auto Run. On desktop, WASD / arrows move · drag to orbit · E interact · Shift runs · scroll to zoom · Escape stops movement.'}</p>
        {!vehicleActive&&!beach.outside&&!topFloor&&<p className="mt-2 text-xs text-[#e9c78b]">{journey.instruction}</p>}
        <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/> Reduced motion</label>
        <label className="mt-3 flex items-center gap-2 text-sm">Graphics quality <select className="rounded bg-[#285146] p-1" value={quality} onChange={e=>setQuality(e.target.value)}><option value="auto">Auto</option><option value="low">Low</option><option value="high">High</option></select></label>
        <a href="/3d-asset-credits.txt" target="_blank" rel="noreferrer" className="mt-3 block text-xs text-[#e9c78b] underline">3D asset credits</a>
        {topFloor&&<><button className={button+' mt-3'} onClick={startTour}>Start guided tour</button><button className={button+' ml-2 mt-3'} onClick={stopTour}>Stop tour</button></>}
      </aside>}
      {!transportArea&&!topFloor&&!beach.outside&&!beach.helicopter&&ready&&!error&&<div role="status" aria-live="polite" aria-label={journey.title+' — '+journey.instruction} title={journey.instruction} data-testid="lift-status" className={mobile?'pointer-events-none absolute left-1/2 top-[3.5rem] z-10 -translate-x-1/2 min-[700px]:landscape:top-3':'pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2'}>
        <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-[#122a24]/88 px-2.5 py-1.5 shadow-md">
          <ArrowUpDown size={15} className="text-[#e9c78b]"/><span className="text-xs font-semibold tabular-nums">{journey.target||journey.floor}</span>
          {journey.moving?<div className="h-1 w-12 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#e9c78b]" style={{width:Math.max(0,Math.min(100,Math.round(journey.height/ROOF_HEIGHT*100)))+'%'}}/></div>:<span className="border-l border-white/20 pl-2 text-[10px]">Lift</span>}
        </div>
      </div>}
      {ready&&!error&&!transportArea&&!beach.outside&&!beach.helicopter&&journey.action&&<div className="pointer-events-none absolute bottom-14 left-1/2 z-30 -translate-x-1/2 sm:bottom-16">
        {journey.action==='choose'?<section aria-label="Select lift destination" className={card+' pointer-events-auto min-w-[240px] p-2 text-center'}>
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#e9c78b]">Choose destination</p>
          <div className="flex gap-2">{journey.destinations.map(f=><button key={f.id} type="button" className={accent+' flex flex-1 items-center justify-center gap-1.5 !px-3 !py-2 text-xs'} onClick={()=>commands.current?.liftAction(f.id)}><ArrowUp size={15} className={f.id==='G'?'rotate-180':''}/>{f.short}</button>)}</div>
        </section>:<button type="button" className={accent+' pointer-events-auto flex min-w-[170px] items-center justify-center gap-2 rounded-full px-6 py-3 shadow-2xl focus-visible:outline-2'} onClick={()=>commands.current?.liftAction()}><ArrowUp size={19}/>Call lift{!mobile&&<kbd className="rounded border border-black/20 px-1.5 py-0.5 text-[10px]">E</kbd>}</button>}
      </div>}
      {ready&&!error&&!transportArea&&doorInfo&&!journey.action&&!seatInfo?.seated&&<div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 text-center">
        <p className="mb-2 rounded-full bg-[#122a24]/95 px-3 py-1.5 text-xs font-semibold text-white">{doorInfo.title}</p>
        <button type="button" disabled={doorInfo.busy||doorInfo.blocked} className={accent+' pointer-events-auto flex min-w-[170px] items-center justify-center gap-2 rounded-full px-6 py-3 shadow-xl disabled:opacity-50'} onClick={()=>commands.current?.doorAction()}><DoorOpen size={19}/>{doorInfo.busy?(doorInfo.open?'Opening…':'Closing…'):doorInfo.open?'Close glass door':'Open glass door'}{!mobile&&<kbd className="rounded border border-black/20 px-1.5 py-0.5 text-[10px]">E</kbd>}</button>
        {doorInfo.blocked&&<p className="mt-1 rounded bg-[#122a24]/90 px-2 py-1 text-[10px]">Step clear of the doorway.</p>}
      </div>}
      {ready&&!error&&!transportArea&&seatInfo&&!doorInfo&&!journey.action&&<div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 text-center">
        <p className="mb-2 rounded-full bg-[#122a24]/95 px-3 py-1.5 text-xs font-semibold text-white">{seatInfo.label}</p>
        <button type="button" className={accent+' pointer-events-auto flex min-w-[160px] items-center justify-center gap-2 rounded-full px-6 py-3 shadow-xl'} onClick={()=>commands.current?.seatAction()}><Armchair size={18}/>{seatInfo.seated?'Stand up':seatInfo.work?'Sit and work':'Sit down'}{!mobile&&<kbd className="rounded border border-black/20 px-1.5 py-0.5 text-[10px]">E</kbd>}</button>
      </div>}
      {ready&&!error&&!transportArea&&roofFloor&&beach.flightAvailable&&!beach.helicopter&&<button type="button" className={accent+' absolute bottom-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full shadow-xl'} onClick={()=>commands.current?.mountHeli()}>Board helicopter {!mobile&&<kbd className="rounded border border-black/20 px-1.5 text-[10px]">E</kbd>}</button>}
      {ready&&!error&&!transportArea&&beach.helicopter&&mobile&&!help&&!(portrait&&!orientationDismissed)&&<HelicopterControls commands={commands} disabled={beach.flightParking}/>}
      {boostRun&&!vehicleActive&&!reduced&&!help&&<div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true"><style>{`@keyframes saffix-boost-trail{0%{opacity:0;transform:translateX(-35px) scaleX(.45)}35%{opacity:.44}100%{opacity:0;transform:translateX(35px) scaleX(1.3)}}`}</style>{Array.from({length:8},(_,i)=><span key={i} className="absolute h-px w-[clamp(22px,8vw,105px)] bg-gradient-to-r from-transparent via-white/70 to-transparent" style={{top:(12+i*11)+'%',[i%2?'right':'left']:(i%3)*2+'%',animation:'saffix-boost-trail .62s linear infinite',animationDelay:(i*.11)+'s'}}/>)}</div>}
      {mobile&&(!vehicleActive||(transport.zone==='lift'&&!transport.liftTransfer)||(transport.passengerWalking&&!transport.passengerSeated))&&!beach.vehicleBusy&&!error&&ready&&!help&&!selected&&!seatInfo?.seated&&!(portrait&&!orientationDismissed)&&<MobileControls commands={commands} autoRun={autoRun} boostRun={boostRun} boostDisabled={transport.zone==='lift'} disabled={!ready}/>}
      {ready&&!error&&!help&&!['intercity','intercityDriver'].includes(transport.zone)&&<CoastalMap regionalPosition={beach.regional?beach.regionalMap:null} travelMode={beach.helicopter?"air":transport.zone==="jet"?"air":transport.zone==="train"?"rail":"road"} selectedDestination={mapDestination} onDestination={setMapDestination} reducedMotion={reduced} mobile={mobile} compact={transportArea||(!beach.outside&&!beach.helicopter)} stationId={transportArea?transport.stationId:null} currentPlace={beach.regional?beach.regionalDestination??'NH316':transportArea?room.name:!beach.outside&&!beach.helicopter?room.name+' · '+(journey.floor||'G'):null} location={transportArea?(transport.location??beach):beach} disabled={vehicleActive||transportArea||beach.regional} returnToTower={()=>beach.helicopter?commands.current?.parkHeli():commands.current?.returnToTower()} lookAtTower={()=>commands.current?.lookAtTower()}/>}
      {ready&&!error&&beach.regional&&!help&&<RegionalMap controlsOnly beach={beach} commands={commands} selectedDestination={mapDestination} onDestination={setMapDestination} reducedMotion={reduced}/>}
      {ready&&!error&&!transportArea&&vehicleActive&&!help&&!(mobile&&portrait&&!orientationDismissed)&&<VehicleHud beach={beach} commands={commands}/>}
      {ready&&!error&&!transportArea&&beach.outside&&!vehicleActive&&!beach.vehicleBusy&&beach.available&&!beach.availableCar&&<button type="button" onClick={()=>commands.current?.mountSki()} className={accent+' absolute bottom-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full shadow-xl'}><Waves size={17}/>Ride {beach.available} jet ski{!mobile&&<kbd className="rounded border border-black/20 px-1 text-[10px]">E</kbd>}</button>}
      {ready&&!error&&(!transportArea||["street","airport"].includes(transport.zone))&&beach.outside&&!vehicleActive&&!beach.vehicleBusy&&beach.availableCar&&<button type="button" onClick={()=>commands.current?.mountCar()} className={accent+' absolute bottom-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full shadow-xl'}><CarFront size={17}/>Drive {beach.availableCar}{!mobile&&<kbd className="rounded border border-black/20 px-1 text-[10px]">E</kbd>}</button>}
      {ready&&!error&&!transportArea&&!beach.riding&&beach.nearExit&&current==='reception'&&!journey.action&&!seatInfo?.seated&&<button type="button" onClick={()=>commands.current?.toggleBeachDoor()} className={button+' absolute bottom-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 shadow-xl'}><DoorOpen size={16}/>{beach.doorOpen?'Close beach door':'Open beach door'}</button>}
      {mobile&&ready&&!error&&!transportArea&&vehicleActive&&!beach.vehicleBusy&&!beach.exitCarPending&&!beach.helicopter&&!help&&!(portrait&&!orientationDismissed)&&<JetSkiControls commands={commands} vehicle={beach.regional?'regionalCar':beach.driving?'car':'jetski'}/>}

      {!vehicleActive&&!beach.vehicleBusy&&!transportArea&&!beach.regional&&<footer className="absolute bottom-4 right-3 flex items-center gap-2 sm:bottom-5 sm:right-5">
        {ready&&!error&&current==='reception'&&<button type="button" className={accent+' flex items-center gap-1.5 !px-3 !py-2 text-xs'} onClick={()=>commands.current?.exitBeach()}><LogOut size={15}/>Exit to beach</button>}
        {ready&&!error&&beach.outside&&<><button type="button" className={button+' flex items-center gap-1.5'} onClick={()=>commands.current?.goPier()}><Waves size={14}/>Jet skis</button><button type="button" className={button+' flex items-center gap-1.5'} onClick={()=>commands.current?.goGarage()}><CarFront size={14}/>Supercars</button><button type="button" className={button} onClick={()=>commands.current?.returnBeach()}>Reception</button></>}
        {topFloor&&!error&&<button className={button} onClick={()=>commands.current?.interact()}>Interact</button>}
        {(topFloor||roofFloor||current==='reception')&&!error&&<button className={button} onClick={returnToLift}>Lift</button>}
        {roofFloor&&!error&&<button className={button} onClick={()=>commands.current?.goMetro()}>Metro</button>}
        {roofFloor&&!error&&<button className={accent+" !px-3 !py-2 text-xs"} onClick={()=>commands.current?.goHelipad()}>Helicopter</button>}
        {(topFloor||error)&&<button className={button} onClick={()=>visit('entrance')}>Entrance</button>}
      </footer>}
      {ready&&!error&&<TransportHud transport={transport} seatInfo={seatInfo} commands={commands} mobile={mobile} hidden={help||(mobile&&portrait&&!orientationDismissed)}/>}
      {notice&&transport.zone!=='intercityDriver'&&!help&&!error&&<div role="status" title={notice} className="pointer-events-none absolute left-1/2 top-14 z-30 flex max-w-[min(75vw,280px)] -translate-x-1/2 items-center gap-2 rounded-lg border border-white/15 bg-[#122a24]/90 px-2.5 py-2 text-xs text-white shadow-md sm:top-[72px]"><span className="shrink-0 text-[#e9c78b]">{noticeWarning?<AlertCircle size={15} aria-hidden="true"/>:<Navigation size={15} aria-hidden="true"/>}</span><span className={noticeWarning?'':'sr-only'}>{notice}</span></div>}

    </div>
  )
}

