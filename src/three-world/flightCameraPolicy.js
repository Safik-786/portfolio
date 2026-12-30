// Render-only virtual world view distances (metres in the compressed game).
// Keep the camera clipping plane beyond the completed fog transition so
// aerial terrain fades into the sky instead of abruptly clipping at 1450.
export const FLIGHT_VIEW_RANGES=Object.freeze({
 ground:Object.freeze({far:1450}),
 regionalFoot:Object.freeze({far:1450,nearFog:110,farFog:950}),
 regionalFlight:Object.freeze({far:2850,nearFog:280,farFog:2500}),
 localFlight:Object.freeze({far:1840,nearFog:230,farFog:1600})
})
export function applyFlightViewRange(camera,fog,mode='ground'){
 const profile=FLIGHT_VIEW_RANGES[mode]??FLIGHT_VIEW_RANGES.ground
 if(camera.far!==profile.far){camera.far=profile.far;camera.updateProjectionMatrix()}
 if(Number.isFinite(profile.nearFog)&&fog){fog.near=profile.nearFog;fog.far=profile.farFog}
 return profile
}
