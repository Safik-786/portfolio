import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RotateCcw, RotateCw, RefreshCw, Play, Pause, Box, ScanFace } from 'lucide-react'
import { buildAvatar } from './model'
import fallback from '../../assets/hero_character.webp'
import './avatar.css'

const homePosition = new THREE.Vector3(3.55, 2.42, 5)
const homeTarget = new THREE.Vector3(0,1.26,.27)

function disposeScene(scene) {
  const geometries=new Set(),materials=new Set(),textures=new Set()
  scene.traverse(object=>{
    if(object.geometry)geometries.add(object.geometry)
    if(object.material)for(const m of [].concat(object.material))materials.add(m)
  })
  for(const m of materials){
    for(const value of Object.values(m))if(value?.isTexture)textures.add(value)
    m.dispose()
  }
  for(const tex of textures)tex.dispose()
  for(const geo of geometries)geo.dispose()
}

export default function AvatarCanvas(){
  const mount=useRef(null)
  const api=useRef(null)
  const [status,setStatus]=useState('loading')
  const [orbiting,setOrbiting]=useState(false)
  const [faceFocus,setFaceFocus]=useState(false)
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    const host=mount.current
    if(!host)return
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)')
    let renderer,scene,controls,envTarget,resizeObserver,intersectionObserver,raf=0,disposed=false
    let visible=true,rotation=false,faceMode=false,activeMotion=!preference.matches,dirty=true,dragging=false,lastFrame=0
    let avatar
    const canRender=()=>!disposed&&visible&&!document.hidden&&renderer&&controls
    const rasterize=()=>{
      if(!canRender())return
      renderer.render(scene,controls.object)
      dirty=false
    }
    const loop=(now)=>{
      raf=0
      if(!canRender())return
      const step=lastFrame ? Math.min((now-lastFrame)/1000,.05) : 1/30
      // Limit automatic rotation to 30 frames per second. At rest there is no render loop.
      if(rotation&&!dragging&&lastFrame&&now-lastFrame<32){raf=requestAnimationFrame(loop);return}
      lastFrame=now
      const changed=controls.update(step)
      if(changed||dirty||rotation)rasterize()
      if(rotation||dragging||changed||dirty)kick()
    }
    const kick=()=>{
      if(!canRender())return
      if(!raf)raf=requestAnimationFrame(loop)
    }
    const draw=()=>{
      dirty=true
      if(canRender()){controls.update();rasterize()}
    }
    const halt=()=>{if(raf)cancelAnimationFrame(raf);raf=0;lastFrame=0}
    const visibilityChanged=()=>document.hidden?halt():kick()
    const motionChanged=(event)=>{
      activeMotion=!event.matches
      setReduced(event.matches)
      if(event.matches){
        rotation=false;controls.autoRotate=false;controls.enableDamping=false;setOrbiting(false)
        halt();draw()
      }else{controls.enableDamping=true;dirty=true;kick()}
    }
    const contextLost=(e)=>{
      e.preventDefault();halt();setStatus('unavailable');setOrbiting(false)
    }
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
      renderer.setClearColor(0,0)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,window.innerWidth<768?1:1.35))
      renderer.outputColorSpace=THREE.SRGBColorSpace
      renderer.toneMapping=THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure=.93
      renderer.shadowMap.enabled=true
      renderer.shadowMap.autoUpdate=false
      renderer.shadowMap.needsUpdate=true
      renderer.shadowMap.type=THREE.PCFShadowMap
      renderer.domElement.setAttribute('aria-label','Interactive 3D character of Safik sitting on an upholstered chair using a laptop')
      renderer.domElement.setAttribute('role','img')
      renderer.domElement.style.display='block'
      host.appendChild(renderer.domElement)
      renderer.domElement.addEventListener('webglcontextlost',contextLost)
      scene=new THREE.Scene()
      const camera=new THREE.OrthographicCamera(-1.8,1.8,1.8,-1.8,.1,40)
      camera.position.copy(homePosition)
      const pmrem=new THREE.PMREMGenerator(renderer)
      const environment=new RoomEnvironment()
      try{envTarget=pmrem.fromScene(environment,.055);scene.environment=envTarget.texture;scene.environmentIntensity=.31}finally{environment.dispose();pmrem.dispose()}
      const hemisphere=new THREE.HemisphereLight('#fff3e4','#baa18c',1.14);scene.add(hemisphere)
      const key=new THREE.DirectionalLight('#fff2e3',2.05);key.position.set(-3.6,5.8,4.1)
      key.castShadow=true;key.shadow.mapSize.set(window.innerWidth<768?512:1024,window.innerWidth<768?512:1024);key.shadow.camera.left=-2.6;key.shadow.camera.right=2.6;key.shadow.camera.top=3.2;key.shadow.camera.bottom=-2.8;key.shadow.camera.near=.3;key.shadow.camera.far=13;key.shadow.normalBias=.025;key.shadow.bias=-.0002;key.shadow.radius=4;scene.add(key)
      const fill=new THREE.DirectionalLight('#f8eee6',.53);fill.position.set(4,2.8,2);scene.add(fill)
      const rim=new THREE.DirectionalLight('#fff6e6',.95);rim.position.set(0,4,-4);scene.add(rim)
      const floor=new THREE.Mesh(new THREE.PlaneGeometry(15,15),new THREE.ShadowMaterial({color:'#61482e',opacity:.045}))
      floor.rotation.x=-Math.PI/2;floor.position.y=.001;floor.receiveShadow=true;scene.add(floor)
      // A soft radial contact shadow supports the physically lit shadow underneath the seat.
      const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128
      const cx=shadowCanvas.getContext('2d');const gradient=cx.createRadialGradient(64,64,6,64,64,62)
      gradient.addColorStop(0,'rgba(83,57,31,.29)');gradient.addColorStop(.52,'rgba(83,57,31,.13)');gradient.addColorStop(1,'rgba(83,57,31,0)')
      cx.fillStyle=gradient;cx.fillRect(0,0,128,128)
      const shadowTex=new THREE.CanvasTexture(shadowCanvas)
      const contact=new THREE.Mesh(new THREE.PlaneGeometry(3.3,3.3),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}))
      contact.rotation.x=-Math.PI/2;contact.position.set(0,.007,.05);scene.add(contact)
      avatar=buildAvatar();scene.add(avatar.group)
      controls=new OrbitControls(camera,renderer.domElement)
      controls.target.copy(homeTarget)
      controls.enableDamping=activeMotion;controls.dampingFactor=.085
      controls.enablePan=false;controls.enableZoom=false;controls.rotateSpeed=.85
      controls.minPolarAngle=Math.PI*.23;controls.maxPolarAngle=Math.PI*.53
      controls.autoRotate=false;controls.autoRotateSpeed=1.25
      controls.update()
      renderer.domElement.style.touchAction='pan-y'
      const resize=()=>{
        if(disposed)return
        const width=Math.max(host.clientWidth,1),height=Math.max(host.clientHeight,1),aspect=width/height
        const span=faceMode?Math.max(1.12,1.08/aspect):Math.max(3.04,3.32/aspect)
        camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2
        camera.updateProjectionMatrix();renderer.setSize(width,height,false);draw()
      }
      controls.addEventListener('change',()=>{dirty=true;kick()})
      controls.addEventListener('start',()=>{dragging=true;rotation=false;controls.autoRotate=false;setOrbiting(false);host.classList.add('is-grabbing');dirty=true;kick()})
      controls.addEventListener('end',()=>{dragging=false;host.classList.remove('is-grabbing');dirty=true;kick()})
      resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize()
      intersectionObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visible?(dirty=true,kick()):halt()},{threshold:.04})
      intersectionObserver.observe(host)
      document.addEventListener('visibilitychange',visibilityChanged);preference.addEventListener('change',motionChanged)
      api.current={
        rotate:(amount)=>{
          const offset=camera.position.clone().sub(controls.target)
          offset.applyAxisAngle(new THREE.Vector3(0,1,0),amount)
          camera.position.copy(controls.target).add(offset)
          controls.update();draw();kick()
        },
        reset:()=>{rotation=false;faceMode=false;controls.autoRotate=false;camera.position.copy(homePosition);controls.target.copy(homeTarget);controls.update();resize();draw();kick()},
        face:()=>{rotation=false;faceMode=true;controls.autoRotate=false;controls.target.set(0,2.12,-.02);camera.position.copy(controls.target).add(new THREE.Vector3(.3,.16,5));controls.update();resize();draw();kick()},
        orbit:(enabled)=>{rotation=enabled;controls.autoRotate=enabled;draw();kick()}
      }
      draw();setStatus('ready');kick()
    }catch(error){
      console.warn('3D hero preview unavailable:',error)
      setStatus('unavailable')
    }
    return ()=>{
      disposed=true;halt();api.current=null
      document.removeEventListener('visibilitychange',visibilityChanged);preference.removeEventListener('change',motionChanged)
      resizeObserver?.disconnect();intersectionObserver?.disconnect();controls?.dispose()
      if(scene)disposeScene(scene);envTarget?.dispose()
      if(renderer){renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}
    }
  },[attempt])
  const rotate=useCallback(amount=>{api.current?.orbit(false);setOrbiting(false);api.current?.rotate(amount)},[])
  function reset(){api.current?.reset();setOrbiting(false);setFaceFocus(false)}
  function focusFace(){if(faceFocus)reset();else{api.current?.face();setOrbiting(false);setFaceFocus(true)}}
  function toggleOrbit(){api.current?.orbit(!orbiting);setOrbiting(!orbiting)}
  return <div className="hero-avatar3d">
    <div className="avatar3d-stage">
      {status!=='ready'&&<img src={fallback} alt="Illustration of a developer seated with a laptop" className="avatar3d-fallback"/>}
      <div ref={mount} data-avatar-state={status} className={'avatar3d-canvas '+(status==='ready'?'avatar3d-visible':'')}/>
      {status==='ready'&&<span className="avatar3d-label"><Box size={13} strokeWidth={1.7}/> Live 3D</span>}
      {status==='loading'&&<span className="avatar3d-label">Loading 3D model…</span>}
    </div>
    {status==='ready'?<div className="avatar3d-controls" role="group" aria-label="Rotate 3D avatar">
      <button type="button" title="Rotate left" aria-label="Rotate avatar left" onClick={()=>rotate(-Math.PI/4)}><RotateCcw size={17}/></button>
      <button type="button" title="Rotate right" aria-label="Rotate avatar right" onClick={()=>rotate(Math.PI/4)}><RotateCw size={17}/></button>
      {!reduced&&<button type="button" className="avatar3d-orbit" aria-pressed={orbiting} aria-label={orbiting?'Pause rotation':'Start 360 degree rotation'} onClick={toggleOrbit}>{orbiting?<Pause size={16}/>:<Play size={16}/>} 360°</button>}
      <button type="button" title="Inspect face" aria-label="Inspect character face" aria-pressed={faceFocus} onClick={focusFace}><ScanFace size={17}/></button>
      <button type="button" title="Reset view" aria-label="Reset avatar view" onClick={reset}><RefreshCw size={16}/></button>
      <span className="avatar3d-hint">Drag to rotate</span>
    </div>:status==='unavailable'?<div className="avatar3d-fallback-note">3D unavailable on this device. <button type="button" onClick={()=>{setStatus('loading');setAttempt(n=>n+1)}}>Retry 3D</button></div>:<div className="avatar3d-controls avatar3d-loading">Preparing interactive avatar…</div>}
  </div>
}
