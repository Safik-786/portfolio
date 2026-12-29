// Expanded passenger rolling-stock envelope. Original wheel gauge and door
// centre chainages are retained; platform edges follow the new body width.
export const METRO_COACH_BASE_HALF=1.48
export const METRO_COACH_HALF=1.68
export const METRO_COACH_X_SCALE=METRO_COACH_HALF/METRO_COACH_BASE_HALF
export const METRO_CABIN_FLOOR=.95
export const METRO_CABIN_THRESHOLD=METRO_COACH_HALF-.09
export const METRO_PLATFORM_GAP=.08
export const METRO_CABIN_Y=y=>y<=1.75?y:1.75+(y-1.75)*2.10
export const METRO_WALK_PACE=2.8
export const METRO_RUN_PACE=5
