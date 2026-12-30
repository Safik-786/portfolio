"""Blender-only audit render from the exact runtime-skinned static GLB."""
import bpy, sys, math, os
from mathutils import Vector
source,out,view = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=3
scene.render.resolution_x=720;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath=out
scene.world=bpy.data.worlds.new('Neutral portrait studio')
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.36,.40,.46,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.38
scene.view_settings.view_transform='AgX'
def area(name,pos,look,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(look)-o.location).to_track_quat('-Z','Y').to_euler()
area('Large key',(-1.5,-2.4,2.8),(0,-.08,1.45),210,1.6,(1,.91,.83))
area('Neutral fill',(1.5,-1.8,2.3),(0,-.08,1.45),130,1.8,(.86,.93,1))
area('Hair edge',(0,1.3,2.65),(0,-.02,1.65),185,1.3,(.95,.97,1))
# Actual model, neutral comparison backdrop; no live game lighting changes.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012))
floor=bpy.context.object;floor.name='Studio ground';mt=bpy.data.materials.new('Slate neutral');mt.diffuse_color=(.12,.145,.18,1);floor.data.materials.append(mt)
camera_data=bpy.data.cameras.new('Comparison camera');camera=bpy.data.objects.new('Comparison camera',camera_data);scene.collection.objects.link(camera);scene.camera=camera
camera_data.type='ORTHO';camera_data.lens=55
if view=='front':
 camera.location=(0,-2.05,1.69);target=(0,-.08,1.66);camera_data.ortho_scale=.385
elif view=='threequarter':
 camera.location=(.88,-1.9,1.72);target=(0,-.08,1.655);camera_data.ortho_scale=.39
else:
 camera.location=(.35,-4,1.5);target=(0,-.05,.92);camera_data.ortho_scale=2.08
camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.render.render(write_still=True)
