"""Studio render of the muscle diagram (needs `pip install bpy`). python3 chart_render.py body.pkl outdir [height] [samples] [test]"""
import bpy, sys, pickle, numpy as np, math, os
GR,ALL=pickle.load(open(sys.argv[1],'rb'));OUT=sys.argv[2];H=int(sys.argv[3]) if len(sys.argv)>3 else 1200;SPP=int(sys.argv[4]) if len(sys.argv)>4 else 96;TEST=len(sys.argv)>5
os.makedirs(OUT,exist_ok=True);bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
V=np.vstack([a['v'] for a in ALL]);o=0;F=[]
for a in ALL: F.append(a['f']+o);o+=len(a['v'])
F=np.vstack(F);G=np.concatenate([a['grp'] for a in ALL]);T=np.concatenate([a['ten'] for a in ALL]);UV=np.vstack([a['uv'] for a in ALL]);UV=UV+np.repeat(np.arange(len(ALL))*3.17,[len(a['v']) for a in ALL])[:,None]
B=np.c_[V[:,0],-V[:,2],V[:,1]]  # Blender: Z up, facing -Y
me=bpy.data.meshes.new('b');me.from_pydata(B.tolist(),[],F.tolist());me.update()
def attr(n,t,d):
    a=me.attributes.new(n,t,'POINT');a.data.foreach_set('vector' if t=='FLOAT_VECTOR' else 'value',np.asarray(d,np.float32).ravel())
attr('ten','FLOAT',np.clip(T,-1,1));attr('fuv','FLOAT_VECTOR',np.c_[UV,np.zeros(len(UV))]);SH=np.concatenate([a['sh'] for a in ALL]);attr('groove','FLOAT',SH);attr('sel','FLOAT',np.zeros(len(V)))
ob=bpy.data.objects.new('b',me);sc.collection.objects.link(ob);me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
def mat(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;n.nodes.clear();return m,n
m,n=mat('body');N=n.nodes;L=n.links
def nd(t,**k):
    x=N.new(t)
    for a,b in k.items(): setattr(x,a,b)
    return x
out=nd('ShaderNodeOutputMaterial');bs=nd('ShaderNodeBsdfPrincipled');L.new(bs.outputs[0],out.inputs[0])
at=lambda s:nd('ShaderNodeAttribute',attribute_name=s)
def math_(op,a,b=None,c=None):
    x=nd('ShaderNodeMath',operation=op)
    for i,q in enumerate((a,b,c)):
        if q is None: continue
        if isinstance(q,(int,float)): x.inputs[i].default_value=q
        else: L.new(q,x.inputs[i])
    return x.outputs[0]
def mix(f,a,b):
    x=nd('ShaderNodeMix',data_type='RGBA')
    for s,q in ((x.inputs[0],f),(x.inputs[6],a),(x.inputs[7],b)):
        if isinstance(q,(int,float)): s.default_value=q
        elif isinstance(q,tuple): s.default_value=(*q,1)
        else: L.new(q,s)
    return x.outputs[2]
ten=at('ten').outputs['Fac'];col=nd('ShaderNodeVertexColor' if False else 'ShaderNodeAttribute',attribute_name='col').outputs['Color']
isM=math_('GREATER_THAN',ten,-.5);tt=math_('MULTIPLY',nd('ShaderNodeClamp').outputs[0],1.0);cl=N[-1] if False else None
c2=nd('ShaderNodeClamp');L.new(ten,c2.inputs[0]);tt=c2.outputs[0]
mp=nd('ShaderNodeMapping');mp.inputs['Scale'].default_value=(520,9,1);L.new(at('fuv').outputs['Vector'],mp.inputs['Vector'])
nz=nd('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=1;nz.inputs['Detail'].default_value=3;L.new(mp.outputs[0],nz.inputs['Vector'])
fib=math_('MULTIPLY',math_('SUBTRACT',nz.outputs[0],.5),isM);fib=math_('MULTIPLY',fib,math_('SUBTRACT',1.,math_('MULTIPLY',tt,.8)))
hs=nd('ShaderNodeHueSaturation');L.new(col,hs.inputs['Color']);L.new(math_('ADD',1.,math_('MULTIPLY',fib,.42)),hs.inputs['Value'])
c=mix(math_('MULTIPLY',math_('MULTIPLY',tt,isM),.80),hs.outputs[0],(.80,.79,.775))
ao=nd('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.018;ao.samples=8;aod=math_('POWER',ao.outputs['AO'],1.1)
mu=nd('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');mu.inputs[0].default_value=1;L.new(c,mu.inputs[6]);aod=math_('MULTIPLY',aod,math_('SUBTRACT',1.,math_('MULTIPLY',at('groove').outputs['Fac'],.38)));L.new(mix(aod,(.42,.40,.46),(1,1,1)),mu.inputs[7]);L.new(mu.outputs[2],bs.inputs['Base Color'])
bp=nd('ShaderNodeBump');bp.inputs['Strength'].default_value=.30;bp.inputs['Distance'].default_value=.0011;L.new(fib,bp.inputs['Height']);L.new(bp.outputs[0],bs.inputs['Normal'])
bs.inputs['Roughness'].default_value=.44;bs.inputs['Subsurface Weight'].default_value=.10;bs.inputs['Subsurface Radius'].default_value=(.012,.005,.003);bs.inputs['Coat Weight'].default_value=.10;bs.inputs['Coat Roughness'].default_value=.25
me.materials.append(m)
m2,n2=mat('mask');e=n2.nodes.new('ShaderNodeEmission');a2=n2.nodes.new('ShaderNodeAttribute');a2.attribute_name='sel';o2=n2.nodes.new('ShaderNodeOutputMaterial');n2.links.new(a2.outputs['Fac'],e.inputs[0]);n2.links.new(e.outputs[0],o2.inputs[0])
ca=me.color_attributes.new('col','FLOAT_COLOR','POINT')
BASE={'none':(.62,.635,.68),'skin':(.70,.71,.745),'bone':(.80,.795,.78),'cloth':(.20,.27,.46),'hair':(.10,.085,.085)}
MUS=[g for g in GR if g not in BASE]
def paint(c):
    C=np.ones((len(V),4),np.float32)
    for i,g in enumerate(GR): C[G==i,:3]=BASE.get(g,c or BASE['none'])
    ca.data.foreach_set('color',C.ravel())
def light(n,loc,tgt,size,pw,col=(1,1,1)):
    d=bpy.data.lights.new(n,'AREA');d.size=size;d.energy=pw;d.color=col;q=bpy.data.objects.new(n,d);q.location=loc;import mathutils
    q.rotation_euler=(mathutils.Vector(tgt)-mathutils.Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(q);return q
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.80,.86,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.38
Ls=[light('key',(-1.7,-2.4,2.7),(0,0,1.05),1.1,95,(1,.975,.95)),light('fill',(2.4,-2.2,1.0),(0,0,.95),2.2,22,(.86,.92,1)),light('rimL',(-1.9,1.7,2.0),(0,0,1.0),.8,85,(.80,.88,1)),light('rimR',(1.9,1.7,1.7),(0,0,1.0),.8,95,(.80,.88,1))]
cam=bpy.data.cameras.new('c');cam.type='PERSP';cam.lens=135;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
top,wid=V[:,1].max(),np.abs(V[:,0]).max();AR=(2*wid+.05)/(top+.05);dist=11.;cam.sensor_fit='VERTICAL';cam.sensor_height=135*(top+.05)/dist
co.location=(0,-dist,top/2);co.rotation_euler=(math.pi/2,0,0)
sc.render.engine='CYCLES';sc.cycles.samples=SPP;sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE';sc.cycles.max_bounces=4;sc.render.film_transparent=True;sc.render.resolution_y=H;sc.render.resolution_x=int(H*AR)//2*2
sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.cycles.use_adaptive_sampling=True
def shot(p): sc.render.filepath=os.path.join(OUT,p+'.png');bpy.ops.render.render(write_still=True)
rot=lambda b:setattr(ob,'rotation_euler',(0,0,math.pi if b else 0))
MAIN=(.80,.072,.032);HELP=(.90,.36,.20)
if TEST:
    C=np.ones((len(V),4),np.float32)
    for i,g in enumerate(GR): C[G==i,:3]=BASE.get(g,MAIN if g in('glutes','hamstrings','lowerBack','abs') else HELP if g in('quads','lats','forearms','traps') else BASE['none'])
    ca.data.foreach_set('color',C.ravel())
    for b in(0,1)[:int(os.environ.get('N','2'))]: rot(b);shot(f't{b}')
    sys.exit()
for b in(0,1):
    rot(b)
    for k,c in(('body',None),('main',MAIN),('help',HELP)): paint(c);shot(f'{k}{b}')
me.materials[0]=m2;sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.film_transparent=False;w.node_tree.nodes['Background'].inputs[1].default_value=0;sc.view_settings.view_transform='Raw'
at_=me.attributes['sel'];tv=np.zeros(len(F),int)
for b in(0,1):
    rot(b)
    for g in MUS: at_.data.foreach_set('value',(G==GR.index(g)).astype(np.float32));me.update();shot(f'mask_{g}{b}')
