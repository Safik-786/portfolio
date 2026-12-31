// Single source for desktop gameplay actions and the help reference.
export const HOLD_KEYS=Object.freeze(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ','r','f'])
const holdKeys=new Set(HOLD_KEYS)
export const isHoldKey=key=>holdKeys.has(key)
export function keyAction(key,mode){
 const onFoot=['walk','street','regionalFoot','intercityFoot','metroPassenger','intercityPassenger','lift'].includes(mode)
 switch(key){
 case 'e':return 'interact'
 case 'escape':return 'stop'
 case 'b':return onFoot&&mode!=='lift'?'boost':null
 case 't':return onFoot?'autoRun':null
 case 'c':return ['heli','jet','lift','metroPassenger','metroDriver','privateRail','intercityPassenger'].includes(mode)?'camera':null
 case 'h':return ['privateRail','metroDriver'].includes(mode)?'horn':null
 case 'g':return mode==='metroDriver'?'metroDoors':mode==='walk'?'door':null
 case 'n':return mode==='metroDriver'?'skipStation':mode==='privateRail'?'continueTrain':null
 case 'j':return mode==='intercityPassenger'?'startJourney':null
 case 'u':return mode==='privateRail'?'turnTrain':null
 case 'm':return mode==='privateRail'?'switchRailRoute':null
 case 'o':return mode==='car'?'roof':null
 case 'p':return ['car','ski','heli','jet'].includes(mode)?'park':null
 case 'x':return ['car','ski','heli','jet','lift','metroPassenger','metroDriver','privateRail','intercityPassenger','intercityFoot','regionalFoot'].includes(mode)?'exit':null
 case 'l':return ['walk','street'].includes(mode)?'lift':null
 case '1':case '2':case '3':case '4':return ['walk','lift','regionalFoot'].includes(mode)?'floor'+key:null
 default:return null
 }
}
export function keyboardMode({intercity,regionalFoot,car,ski,heli,zone,passengerWalking}){
 if(intercity)return intercity.foot?'intercityFoot':intercity.isPrivate?'privateRail':'intercityPassenger'
 if(regionalFoot)return 'regionalFoot'
 if(car)return 'car';if(ski)return 'ski';if(heli)return 'heli'
 if(zone==='train')return passengerWalking?'metroPassenger':'metroDriver'
 if(zone==='lift'||zone==='jet')return zone
 return zone?'street':'walk'
}
// Browser and overlay policy shared by runtime and regression tests. Discrete
// actions must not repeat when a key is held, nor intercept OS/browser chords.
export function createGameKeydown({getMode,overlayOpen,onAction,onHold,onOverlayEscape}){
 return e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return
  const k=e.key.toLowerCase()
  if(overlayOpen()){if(k==='escape')onOverlayEscape();return}
  if(k===' '&&e.target?.closest?.('button,a,[role=button]'))return
  const action=keyAction(k,getMode())
  if(action){if(k!=='escape')e.preventDefault();if(!e.repeat)onAction(action);return}
  if(!isHoldKey(k))return
  if(k!=='shift')e.preventDefault();onHold(k)
 }
}
export const KEYBOARD_GROUPS=Object.freeze([
 {title:'Walking & exploring',rows:[[['W','A','S','D'],'Move'],[['↑','←','↓','→'],'Alternative movement'],[['Shift'],'Hold to sprint'],[['B'],'Toggle boost run'],[['T'],'Toggle auto-run'],[['E'],'Interact, sit, stand or board nearby'],[['G'],'Open / close nearby world door'],[['L'],'Go to lift / call tower lift'],[['1','2','3','4'],'Choose lift floor when available']]},
 {title:'Camera & navigation',rows:[[['Mouse drag'],'Look around / orbit'],[['Mouse wheel'],'Zoom on foot'],[['Left click'],'Walk to an accessible spot / select exhibit'],[['C'],'Switch available cockpit / passenger / lift view'],[['Esc'],'Stop or close help / exhibit'],[['?'],'Open keyboard help'],[['Tab','Enter'],'Focus and activate other HUD buttons']]},
 {title:'Car & jet ski',rows:[[['W','↑'],'Accelerate'],[['S','↓'],'Brake / reverse (car)'],[['A','D'],'Steer left / right'],[['←','→'],'Alternative steering'],[['Space'],'Car handbrake'],[['O'],'Toggle convertible roof (if equipped)'],[['P'],'Park / return to dock (where available)'],[['X'],'Exit car safely / dock ski']]},
 {title:'Metro & railway',rows:[[['W','↑'],'Driver power'],[['S','↓'],'Driver brake'],[['Space'],'Train / metro driver brake'],[['G'],'Metro driver doors / depart'],[['N'],'Skip next metro station / continue private train at BBS'],[['H'],'Train / metro horn'],[['U'],'Turn private train at terminal'],[['M'],'Switch / queue short or long private rail route'],[['J'],'Start passenger railway journey'],[['E'],'Nearby seat, boarding or ticket gate'],[['X'],'Exit when stopped / permitted']]},
 {title:'Helicopter & private jet · game controls',rows:[[['W','S'],'Helicopter forward/backward or jet power increase/decrease'],[['A','D'],'Turn helicopter / bank or steer jet'],[['R','F'],'Pitch up / down (climb / descend)'],[['Space'],'Helicopter climb / jet ground brake'],[['C'],'Cockpit / exterior view'],[['P'],'Local return / regional autopilot on or off'],[['X'],'Exit when safely parked']]}
])
