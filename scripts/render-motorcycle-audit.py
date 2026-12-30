"""Render exact exported game asset for offline quality comparison."""
import bpy,sys
from mathutils import Vector
inp,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=inp)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=3;s.render.resolution_x=800;s.render.resolution_y=620;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=out
s.world=bpy.data.worlds.new('Neutral audit lighting');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.38,.42,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.5;s.view_settings.view_transform='AgX'
def area(name,pos,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.65))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,5),850,3,(1,.92,.84));area('Fill',(3,-2,3),500,2.5,(.85,.93,1));area('Rim',(0,3,4),600,2,(.95,.98,1))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.008));floor=bpy.context.object;mat=bpy.data.materials.new('Asphalt neutral');mat.diffuse_color=(.18,.19,.21,1);floor.data.materials.append(mat)
d=bpy.data.cameras.new('Audit camera');c=bpy.data.objects.new('Audit camera',d);s.collection.objects.link(c);s.camera=c;d.type='ORTHO';d.ortho_scale=2.85;c.location=(3,-3.7,1.65);c.rotation_euler=(Vector((0,0,.65))-c.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.render.render(write_still=True)
