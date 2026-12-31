"""Offline inspection of the existing in-game airport scene. Not a live screenshot."""
import bpy,sys,os,json
from mathutils import Vector
source,out=sys.argv[-2:];os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=source)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=int(os.environ.get('AUDIT_SAMPLES','8'));s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=3
s.render.resolution_x=int(os.environ.get('AUDIT_WIDTH','800'));s.render.resolution_y=int(os.environ.get('AUDIT_HEIGHT','480'));s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX'
s.world=bpy.data.worlds.new('Neutral daylight audit');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.53,.64,.82,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.65
sun=bpy.data.lights.new('Audit sun','SUN');sun.energy=2.6;sun.color=(1,.93,.84);sun.angle=.042;light=bpy.data.objects.new('Audit sun',sun);s.collection.objects.link(light);light.rotation_euler=Vector((.7,.35,-1)).to_track_quat('-Z','Y').to_euler()
d=bpy.data.cameras.new('Inspection camera');c=bpy.data.objects.new('Inspection camera',d);s.collection.objects.link(c);s.camera=c;d.clip_end=10000
views_file=os.path.join(os.path.dirname(source),'views.json')
views=json.load(open(views_file)) if os.path.exists(views_file) else {
 'airport-top':{'eye':[-875,1025,3800],'target':[-875,1025,0],'scale':3200},
 'terminal-eye':{'eye':[41,-43,2],'target':[1,2,9]},
 'terminal-aerial':{'eye':[86,-95,72],'target':[0,0,7],'scale':174},
 'apron-runway':{'eye':[-80,-12,4],'target':[-54,104,1.5]},
 'paving-close':{'eye':[-27,29,1.7],'target':[-30,32,-.12]},
 'terminal-floor':{'eye':[12,-8,1.6],'target':[4,-5,.2]}
}
for name,view in views.items():
 loc,target,scale=view['eye'],view['target'],view.get('scale')
 if os.environ.get('AUDIT_VIEWS') and name not in os.environ['AUDIT_VIEWS'].split(','):continue
 c.location=loc;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler()
 if scale:d.type='ORTHO';d.ortho_scale=scale
 else:d.type='PERSP';d.lens=view.get('lens',30)
 s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True)
