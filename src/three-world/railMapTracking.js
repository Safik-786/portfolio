// HUD equality must use the actual moving position, not just journey
// chainage: a visitor walking around a terminal has unchanged train distance.
export const mapHudKey=p=>p?{x:Math.round(p.x??0),z:Math.round(p.z??0),heading:Math.round((p.heading??0)*24),distance:Math.round(p.distance??0)}:null
