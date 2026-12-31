// iPadOS may identify itself as desktop macOS. All iOS browsers use
// constrained mobile graphics settings, including in-app browsers.
export function isAppleMobile(nav=globalThis.navigator){
 return Boolean(nav&&(/iPhone|iPad|iPod/i.test(nav.userAgent||'')||
  (/Mac/i.test(nav.platform||nav.userAgent||'')&&(nav.maxTouchPoints||0)>1)))
}
export function graphicsProfile(nav=globalThis.navigator){
 return isAppleMobile(nav)?{ios:true,antialias:false,powerPreference:'low-power',maxPixels:450000,reflectionSize:64,warmViews:1}:
  {ios:false,antialias:true,powerPreference:'high-performance',maxPixels:Infinity,reflectionSize:128,warmViews:4}
}
export function boundedPixelRatio(w,h,ratio,profile){
 return Math.min(ratio,Math.sqrt(profile.maxPixels/Math.max(1,w*h)))
}
