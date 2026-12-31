import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {HOLD_KEYS,isHoldKey,keyAction,keyboardMode,KEYBOARD_GROUPS,createGameKeydown} from '../src/three-world/keyboardControls.js'
import {movementInput,WALK_SPEED,SPRINT_SPEED,BOOST_SPEED} from '../src/three-world/mobileMovement.js'
const zero={x:0,y:0}
assert.equal(keyboardMode({car:true,regionalFoot:true}),'regionalFoot')
assert.equal(keyboardMode({intercity:{isPrivate:true}}),'privateRail')
assert.equal(keyboardMode({intercity:{foot:{code:'SIL'}}}),'intercityFoot')
assert.equal(keyboardMode({intercity:{}}),'intercityPassenger')
assert.equal(keyboardMode({zone:'train',passengerWalking:true}),'metroPassenger')
assert.equal(keyboardMode({zone:'train'}),'metroDriver')
assert.equal(keyboardMode({zone:'jet'}),'jet')
assert.equal(keyAction('b','walk'),'boost');assert.equal(keyAction('t','walk'),'autoRun')
for(const mode of ['car','heli','ski','jet','privateRail','metroDriver','lift'])assert.equal(keyAction('b',mode),null,mode+' cannot activate foot boost')
assert.equal(keyAction('h','privateRail'),'horn');assert.equal(keyAction('h','metroDriver'),'horn')
assert.equal(keyAction('c','privateRail'),'camera');assert.equal(keyAction('g','metroDriver'),'metroDoors');assert.equal(keyAction('n','metroDriver'),'skipStation')
assert.equal(keyAction('n','metroPassenger'),null);assert.equal(keyAction('u','privateRail'),'turnTrain');assert.equal(keyAction('j','intercityPassenger'),'startJourney')
assert.equal(keyAction('x','car'),'exit');assert.equal(keyAction('p','heli'),'park');assert.equal(keyAction('o','car'),'roof')
assert.equal(keyAction('1','lift'),'floor1');assert.equal(keyAction('3','car'),null);assert.equal(keyAction('l','walk'),'lift')
for(const k of HOLD_KEYS)assert(isHoldKey(k));assert(!isHoldKey('b'))
assert.deepEqual(movementInput(new Set(['w']),zero,false,false),{forward:1,side:0,speed:WALK_SPEED})
assert.equal(movementInput(new Set(['w','shift']),zero,false,false).speed,SPRINT_SPEED)
assert.equal(movementInput(new Set(),zero,true,false).forward,1)
assert.equal(movementInput(new Set(),zero,true,true).speed,BOOST_SPEED)
assert.equal(movementInput(new Set(['d']),zero,false,true).speed,BOOST_SPEED)
// Exercise exactly the runtime browser handler with mock physical events.
let mode='walk',overlay=false,actions=[],held=[],escapes=0
const keydown=createGameKeydown({getMode:()=>mode,overlayOpen:()=>overlay,onAction:a=>actions.push(a),onHold:k=>held.push(k),onOverlayEscape:()=>escapes++})
const event=(key,extra={})=>{const e={key,prevented:false,preventDefault(){this.prevented=true},...extra};keydown(e);return e}
assert(event('B').prevented);event('b',{repeat:true});event('T');event('w');event('ArrowUp');event('Shift')
assert.deepEqual(actions,['boost','autoRun']);assert.deepEqual(held,['w','arrowup','shift'])
mode='privateRail';event('B');event('H');event('C');event(' ');event('U');assert.deepEqual(actions,['boost','autoRun','horn','camera','turnTrain']);assert.equal(held.at(-1),' ')
mode='metroDriver';event('N');event('G');assert.deepEqual(actions.slice(-2),['skipStation','metroDoors'])
mode='walk';overlay=true;event('B');event('W');event('Escape');assert.equal(escapes,1);assert.equal(actions.at(-1),'metroDoors');assert.equal(held.at(-1),' ')
overlay=false;assert(!event('w',{ctrlKey:true}).prevented);assert(!event('B',{target:{closest:()=>({})}}).prevented);assert(!event(' ',{target:{closest:s=>s.includes('button')?{}:null}}).prevented)
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:KeyboardHelp}=await vite.ssrLoadModule('/src/three-world/KeyboardHelp.jsx')
 const {default:MobileControls}=await vite.ssrLoadModule('/src/three-world/MobileControls.jsx')
 const {default:TransportHud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx')
 const commands={current:{}}
 const help=renderToStaticMarkup(createElement(KeyboardHelp));assert.match(help,/Desktop keyboard shortcuts/)
 for(const g of KEYBOARD_GROUPS){assert(help.includes(g.title.replace('&','&amp;')));for(const [,description] of g.rows)assert(help.includes(description.replace('&','&amp;')),description)}
 for(const k of ['B','T','Shift','H','N','Space','R','F'])assert.match(help,new RegExp('>'+k+'</kbd>'))
 const desktop=renderToStaticMarkup(createElement(MobileControls,{commands,desktop:true,autoRun:true,boostRun:true}))
 assert.match(desktop,/Desktop movement controls/);assert.match(desktop,/auto-run-button/);assert.match(desktop,/boost-run-button/);assert.doesNotMatch(desktop,/mobile-joystick/);assert.match(desktop,/AUTO · T/);assert.match(desktop,/BOOST · B/)
 const mobile=renderToStaticMarkup(createElement(MobileControls,{commands,desktop:false}));assert.match(mobile,/mobile-joystick/)
 const privateRail=renderToStaticMarkup(createElement(TransportHud,{transport:{zone:'intercityDriver',intercityTotal:16800,intercityDistance:0,intercityPhase:'moving'},commands,mobile:false}));assert.match(privateRail,/rail-brake-pedal-icon/);assert.match(privateRail,/Train power/);assert.match(privateRail,/Sound train horn/)
 const metro=renderToStaticMarkup(createElement(TransportHud,{transport:{zone:'train',role:'driver',stage:'moving',metroPower:.625,metroBraking:true,speed:42,stopDistance:230,nextName:'Puri Golden Beach'},commands,mobile:false}));assert.match(metro,/Accelerate train/);assert.match(metro,/Brake train/);assert.match(metro,/rail-brake-pedal-icon/);assert.match(metro,/rail-horn-icon/);assert.match(metro,/Sound metro horn/);assert.match(metro,/aria-label="Brake train" aria-pressed="true"/);assert.match(metro,/value="0.625"/);assert.match(metro,/42 km\/h/);assert.match(metro,/Puri Golden Beach/)
 const passenger=renderToStaticMarkup(createElement(TransportHud,{transport:{zone:'train',role:'passenger',stage:'moving'},commands,mobile:true}));assert.doesNotMatch(passenger,/rail-brake-pedal-icon|Sound metro horn|Metro power/)
}finally{await vite.close()}
console.log('PASS: context-aware desktop controls and real help/HUD components, sprint vs boost, all movement aliases, desktop train power and brake, mobile joystick preserved')
