import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {MemoryRouter} from 'react-router-dom'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null},appType:'custom'})
try{
 for(const [page,alt,heading] of [
  ['ProjectsPage','MD Safik sketching UI wireframes','Thoughtful builds crafted as a'],
  ['RoadmapPage','Safik planning his next steps','Every milestone shapes'],
  ['ContactPage','Safik at his studio on a phone call','Let’s build']
 ]){
  const {default:Page}=await vite.ssrLoadModule('/src/pages/'+page+'.jsx')
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(Page)))
  const hero=html.slice(0,html.indexOf('</section>'))
  assert(hero.includes('order-1 lg:order-2')||hero.includes('order-1 flex items-center justify-center lg:order-2'),'image first on small screens: '+page)
  assert(hero.includes('order-2 lg:order-1')||hero.includes('order-2 space-y-4 text-left lg:order-1'),'copy left on desktop: '+page)
  assert(hero.includes('hidden md:block')||hero.includes('hidden max-w-xl text-sm leading-relaxed text-[#3d5a50] md:block'),'mobile-only description hidden: '+page)
  assert(hero.includes(alt)&&hero.includes(heading),'actual responsive hero has image and heading')
  assert(hero.includes('bg-[#F8E7C9]/95'),'champagne hero: '+page)
 }
 console.log('Projects, Roadmap and Contact: real rendered hero markup, image-first mobile order, desktop description and heading retained PASS')
}finally{await vite.close()}
