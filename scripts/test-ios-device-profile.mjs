import assert from 'node:assert/strict'
import {isAppleMobile,graphicsProfile,boundedPixelRatio} from '../src/three-world/deviceProfile.js'
for(const nav of [{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/605.1.15'}, {userAgent:'iPhone CriOS/140.0'}, {platform:'MacIntel',maxTouchPoints:5}, {userAgent:'iPad'}]){
 assert(isAppleMobile(nav));const p=graphicsProfile(nav)
 assert.equal(p.antialias,false);assert.equal(p.powerPreference,'low-power');assert(p.maxPixels<=450000)
 for(const [w,h] of [[390,844],[844,390],[1024,1366],[1366,1024]])assert(w*h*boundedPixelRatio(w,h,3,p)**2<=450001)
}
for(const nav of [{userAgent:'Android Chrome',maxTouchPoints:5},{platform:'MacIntel',maxTouchPoints:0},{platform:'Win32'}]){
 assert(!isAppleMobile(nav));const p=graphicsProfile(nav);assert(p.antialias);assert.equal(boundedPixelRatio(1920,1080,2,p),2)
}
console.log('PASS: iPhone Safari/Chrome, iPad desktop UA, bounded buffer; Android and desktop unchanged')
