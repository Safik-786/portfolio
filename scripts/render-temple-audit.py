"""Offline inspection of the existing in-game temple architecture. Not a live screenshot."""
import bpy,sys,os
from mathutils import Vector
source,out=sys.argv[-2:];os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=source)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=16;s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=3
s.render.resolution_x=1000;s.render.resolution_y=800;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX'
s.world=bpy.data.worlds.new('Neutral daylight audit');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.53,.64,.82,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.65
sun=bpy.data.lights.new('Audit sun','SUN');sun.energy=2.6;sun.color=(1,.93,.84);sun.angle=.042;light=bpy.data.objects.new('Audit sun',sun);s.collection.objects.link(light);light.rotation_euler=Vector((.7,.35,-1)).to_track_quat('-Z','Y').to_euler()
d=bpy.data.cameras.new('Inspection camera');c=bpy.data.objects.new('Inspection camera',d);s.collection.objects.link(c);s.camera=c;d.clip_end=10000
for name,loc,target,scale in [
 ('temple-top',(0,0,240),(0,0,0),205),
 ('temple-gate',(24,-107,6),(0,-18,18),None),
 ('temple-courtyard',(24,-35,1.8),(0,-8,12),None),
 ('temple-side',(52,5,3),(0,0,16),None),
 ('stone-close',(13,-28,2.2),(6,-16,2.7),None),
 ('gate-close',(7,-88,2.2),(4,-82,3.0),None)
]:
 if os.environ.get('AUDIT_VIEWS') and name not in os.environ['AUDIT_VIEWS'].split(','):continue
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler()
 if scale:d.type='ORTHO';d.ortho_scale=scale
 else:d.type='PERSP';d.lens=30
 s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True)
