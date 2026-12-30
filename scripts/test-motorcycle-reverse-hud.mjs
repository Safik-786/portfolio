import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:VehicleHud}=await vite.ssrLoadModule('/src/three-world/VehicleHud.jsx')
 const {default:JetSkiControls}=await vite.ssrLoadModule('/src/three-world/JetSkiControls.jsx')
 const commands={current:{}},render=(beach)=>renderToStaticMarkup(createElement(VehicleHud,{beach,commands}))
 for(const bikeStyle of ['sport','classic','naked']){
  const base={driving:true,motorcycle:true,bikeStyle,rpm:1300}
  assert.match(render({...base,speed:0,gear:'N'}),/data-testid="vehicle-gear-value">N<\//)
  assert.match(render({...base,speed:3,gear:'R'}),/data-testid="vehicle-gear-value">R<\//)
  assert.match(render({...base,speed:3,gear:'R',regional:true,regionalFreeDrive:true}),/aria-label="Dismount motorcycle"/)
 }
 assert.match(renderToStaticMarkup(createElement(JetSkiControls,{commands,vehicle:'motorcycle'})),/aria-label="Brake \/ walk backward"/)
 assert.match(renderToStaticMarkup(createElement(JetSkiControls,{commands,vehicle:'car'})),/aria-label="Brake \/ reverse"/)
 assert.match(render({driving:true,speed:20,gear:'R',rpm:1700}),/data-testid="vehicle-gear-value">R<\//)
 console.log('PASS actual VehicleHud neutral/reverse, regional dismount, touch reverse controls and car reverse')
}finally{await vite.close()}
