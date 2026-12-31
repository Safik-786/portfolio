import {Object3D,Scene} from 'three'

// Explicit scene updates still include hidden nodes for physics and picking.
// During automatic render traversal, refresh newly visible branches in full.
function updateVisible(node){
  if(!node.visible)return
  // Preserve custom traversal (e.g. skeleton and camera updates).
  if(node.updateMatrixWorld!==Object3D.prototype.updateMatrixWorld){
    node.updateMatrixWorld(true)
    return
  }
  node.updateWorldMatrix(false,false,true)
  for(const child of node.children)updateVisible(child)
}

export class WorldScene extends Scene{
  updateMatrixWorld(force){
    if(force!==undefined)return super.updateMatrixWorld(force)
    this.updateWorldMatrix(false,false,true)
    for(const child of this.children)updateVisible(child)
  }
}
