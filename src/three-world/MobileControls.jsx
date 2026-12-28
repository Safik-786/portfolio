import {useEffect,useRef,useState} from 'react'
import {radialStick} from './mobileMovement.js'

function Runner({size=28}){
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="20.4" cy="5.4" r="3" fill="currentColor"/>
    <path d="M17 11l-4 7 7 3 5 8M13 18l-5 7H3M17 11l5 6 6-2M17 11l-6-2-5 5" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}

export default function MobileControls({commands,autoRun,disabled}){
  const pointer=useRef(null),sprintPointer=useRef(null),stick=useRef(null)
  const [knob,setKnob]=useState({x:0,y:0}),[sprint,setSprint]=useState(false)
  const release=()=>{
    pointer.current=null;setKnob({x:0,y:0});commands.current?.joystick(0,0)
  }
  const endSprint=()=>{sprintPointer.current=null;setSprint(false);commands.current?.sprint(false)}
  useEffect(()=>{
    const controls=commands.current
    const reset=()=>{pointer.current=null;sprintPointer.current=null;setKnob({x:0,y:0});setSprint(false);commands.current?.joystick(0,0);commands.current?.sprint(false)}
    const visibility=()=>{if(document.hidden)reset()}
    window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visibility)
    window.addEventListener('orientationchange',reset)
    return ()=>{window.removeEventListener('blur',reset);window.removeEventListener('orientationchange',reset);document.removeEventListener('visibilitychange',visibility);controls?.joystick(0,0);controls?.sprint(false)}
  },[commands])
  const move=e=>{
    if(pointer.current!==e.pointerId||!stick.current)return
    const r=stick.current.getBoundingClientRect(),radius=r.width*.32
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    const v=radialStick(x,y,radius)
    setKnob({x:v.x*radius,y:v.y*radius});commands.current?.joystick(v.x,v.y)
  }
  const finish=e=>{if(pointer.current===e.pointerId)release()}
  const sprintFinish=e=>{if(sprintPointer.current===e.pointerId)endSprint()}
  const toggleAuto=()=>{if(disabled)return;const id=pointer.current;release();if(id!==null&&stick.current?.hasPointerCapture(id))stick.current.releasePointerCapture(id);commands.current?.autoRun(!autoRun)}
  const circle='pointer-events-auto flex touch-none select-none items-center justify-center rounded-full border border-white/65 bg-black/35 text-white shadow-lg backdrop-blur-[2px] active:scale-95 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40'
  return <div className="pointer-events-none absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(clamp(2rem,14vw,9rem),env(safe-area-inset-left))] z-20 flex flex-col-reverse items-start gap-[clamp(24px,13dvh,56px)] select-none" aria-label="Mobile movement controls">
    <div ref={stick} role="group" aria-label="Analog movement joystick" data-testid="mobile-joystick"
      className="pointer-events-auto relative grid size-[112px] touch-none select-none place-items-center rounded-full border border-white/50 bg-black/30 shadow-lg backdrop-blur-[2px] landscape:size-[clamp(80px,27dvh,104px)]"
      onPointerDown={e=>{if(disabled||pointer.current!==null)return;e.preventDefault();pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e)}}
      onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
      <div className="pointer-events-none absolute inset-2 rounded-full border border-white/20"/>
      <span className="pointer-events-none absolute top-1.5 h-2 w-2 rotate-45 border-l border-t border-white/65"/>
      <span className="pointer-events-none absolute bottom-1.5 h-2 w-2 rotate-45 border-r border-b border-white/65"/>
      <span className="pointer-events-none absolute left-1.5 h-2 w-2 rotate-45 border-b border-l border-white/65"/>
      <span className="pointer-events-none absolute right-1.5 h-2 w-2 rotate-45 border-r border-t border-white/65"/>
      <div className="pointer-events-none size-11 rounded-full border border-white/60 bg-white/40 shadow-[0_4px_14px_#0005] backdrop-blur-sm" style={{transform:'translate3d('+knob.x+'px,'+knob.y+'px,0)'}}/>
    </div>
    <div className="pointer-events-none flex items-center gap-[clamp(16px,3vw,28px)]" data-testid="mobile-run-controls">
      <button type="button" disabled={disabled} aria-label={autoRun?'Stop auto run':'Start auto run'} aria-pressed={autoRun} data-testid="auto-run-button" onPointerDown={e=>{e.preventDefault();e.stopPropagation();toggleAuto()}} onClick={e=>{if(e.detail===0)toggleAuto()}}
        className={circle+' size-[58px] landscape:size-[clamp(52px,15dvh,64px)] '+(autoRun?'!border-[#e9c78b] !bg-[#e9c78b] !text-[#122a24]':'')}>
        <span className="flex flex-col items-center gap-0.5"><Runner size={23}/><span className="text-[9px] font-bold leading-none">AUTO</span></span>
      </button>
      <button type="button" disabled={disabled} aria-label="Hold to sprint" aria-pressed={sprint} data-testid="sprint-button"
        className={circle+' size-[54px] '+(sprint?'!border-[#e9c78b] !bg-[#e9c78b] !text-[#122a24]':'')}
        onPointerDown={e=>{if(sprintPointer.current!==null)return;e.preventDefault();sprintPointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);setSprint(true);commands.current?.sprint(true)}}
        onPointerUp={sprintFinish} onPointerCancel={sprintFinish} onLostPointerCapture={sprintFinish}
        onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();setSprint(true);commands.current?.sprint(true)}}}
        onKeyUp={e=>{if(e.key===' '||e.key==='Enter')endSprint()}} onBlur={endSprint}>
        <Runner size={28}/>
      </button>
    </div>
  </div>
}
