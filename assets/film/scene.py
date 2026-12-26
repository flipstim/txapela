"""Opening shot of Txapela, rendered with Blender's Python module (pip install bpy).

Run from the root of the repository, after `out/pilotari.glb` has been built:
    python3 assets/film/scene.py 0-92 960 14 out/film
Arguments: first-last frame, width, samples, output folder, optional frame step.
It needs Cinzel Bold as a TTF file in out/cinzel700.ttf.
The frames are then graded and encoded to assets/opening.mp4 (24 fps, 1280x720, H.264).
"""
import bpy,sys,math,random,numpy as np
from mathutils import Vector,Matrix
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
FR=[int(v) for v in A[0].split('-')];SX=int(A[1]);SMP=int(A[2]);OUT=A[3]
random.seed(4);np.random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.data.collections;L=S.collection.objects.link
N=92
def mat(name,build):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');build(t,o);return m
def nd(t,k,**kw):
    n=t.nodes.new(k)
    for a,b in kw.items():
        if a in n.inputs: n.inputs[a].default_value=b
        else: setattr(n,a,b)
    return n
def pbr(name,col,rough=.6,bump=None,sheen=0,spec=.5,noise=None,metal=0,coat=0):
    def b(t,o):
        p=nd(t,'ShaderNodeBsdfPrincipled',Roughness=rough,Metallic=metal);p.inputs['Base Color'].default_value=(*col,1);p.inputs['Specular IOR Level'].default_value=spec
        if sheen:p.inputs['Sheen Weight'].default_value=sheen;p.inputs['Sheen Roughness'].default_value=.35;p.inputs['Sheen Tint'].default_value=(.75,.8,1,1)
        if coat:p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.25
        tc=nd(t,'ShaderNodeTexCoord')
        if noise:
            sc,stretch,c2,contrast=noise;mp=nd(t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;n=nd(t,'ShaderNodeTexNoise',Scale=sc,Detail=9,Roughness=.62);r=nd(t,'ShaderNodeValToRGB');r.color_ramp.elements[0].position=.5-contrast;r.color_ramp.elements[1].position=.5+contrast
            r.color_ramp.elements[0].color=(*col,1);r.color_ramp.elements[1].color=(*c2,1);t.links.new(tc.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],n.inputs['Vector']);t.links.new(n.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],p.inputs['Base Color'])
        if bump:
            prev=None
            for sc,st,ds in bump:
                n=nd(t,'ShaderNodeTexNoise',Scale=sc,Detail=8,Roughness=.6);t.links.new(tc.outputs['Object'],n.inputs['Vector']);bp=nd(t,'ShaderNodeBump',Strength=st,Distance=ds);t.links.new(n.outputs[0],bp.inputs['Height'])
                if prev:t.links.new(prev.outputs[0],bp.inputs['Normal'])
                prev=bp
            t.links.new(prev.outputs[0],p.inputs['Normal'])
        t.links.new(p.outputs[0],o.inputs[0])
    return mat(name,b)
def emit(name,col,s):
    def b(t,o):
        e=nd(t,'ShaderNodeEmission',Strength=s);e.inputs[0].default_value=(*col,1);t.links.new(e.outputs[0],o.inputs[0])
    return mat(name,b)
def mesh(name,v,f,m,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,q)) for q in v],[],f);me.update();o=bpy.data.objects.new(name,me);L(o)
    if m:me.materials.append(m)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def box(name,c,s,m,rz=0):
    x,y,z=[q/2 for q in s];v=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)];o=mesh(name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,False);o.location=c;o.rotation_euler[2]=rz;return o
# ---- ground: worn court floor with a painted line
floor=pbr('floor',(.075,.068,.062),.62,[(1.6,.35,.12),(14,.5,.03),(90,.35,.006)],spec=.45,noise=(1.1,(1,1,1),(.19,.172,.15),.16))
mesh('floor',[(-90,-20,0),(90,-20,0),(90,80,0),(-90,80,0)],[(0,1,2,3)],floor,False)
paint=pbr('paint',(.62,.58,.5),.7,[(9,.5,.03),(70,.4,.006)],noise=(7,(1,1,1),(.3,.27,.23),.07))
o=mesh('line',[(-90,1.9,.004),(90,1.9,.004),(90,2.55,.004),(-90,2.55,.004)],[(0,1,2,3)],paint,False);o.rotation_euler[2]=-.16
# ---- fronton far behind, thrown out of focus
wall=pbr('wall',(.4,.32,.22),.9,noise=(.1,(1,1,.4),(.2,.155,.105),.22));red=pbr('red',(.35,.05,.03),.8)
box('frontis',(2,62,10),(40,2,20),wall);box('chapa',(2,60.9,1),(40,.4,2),red);box('left',(-40,60,5),(30,2,10),wall)
v=[(2+11*math.cos(a),61.9,20+3.4*math.sin(a)) for a in np.linspace(0,math.pi,24)];mesh('ped',v+[(2,61.9,20)],[tuple(range(24))],wall,False)
win=emit('win',(1,.5,.16),26);cw=emit('cw',(.5,.7,1),12)
for i in range(26):      # village lights, pure bokeh
    side=random.choice((-1,1));x=side*random.uniform(27,72);bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=random.uniform(.18,.5),location=(x,random.uniform(70,105),random.uniform(3,30)));bpy.context.object.data.materials.append(cw if i%6==0 else win)
lamps=[]
bulb=emit('bulb',(1,.86,.62),160)
for x,y,z in((-19,50,20),(24,54,21.5)):
    for d in(-1.9,0,1.9):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.6,location=(x+d*.5,y+d*.4,z));bpy.context.object.data.materials.append(bulb)
# ---- pilotari waiting in the depth of field
def pilotari(x,y,rot,frame,sash):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath='out/pilotari.glb');new=[q for q in bpy.data.objects if q not in before]
    arm=[q for q in new if q.type=='ARMATURE'];root=[q for q in new if q.parent is None]
    for r in root:r.location=(x,y,0);r.scale=(6.3,)*3;r.rotation_mode='XYZ';r.rotation_euler=(0 if r.type=='ARMATURE' else 0,0,rot)
    for q in new:
        if q.type=='MESH':
            for s in q.material_slots:
                n=s.material.name
                s.material=pbr('g'+n,sash if 'Gerriko' in n or 'Accent' in n else (.6,.57,.5) if 'Shirt' in n else (.5,.45,.38),.8)
    return new
pilotari(-7.2,40,math.pi*.9,0,(.5,.03,.02));pilotari(9.4,43,math.pi*1.15,0,(.03,.12,.5))
# ---- txapela: felt beret, embroidered for the champion
prof=[(0,.60),(.25,.6),(.6,.595),(1.0,.58),(1.3,.54),(1.48,.48),(1.57,.40),(1.56,.31),(1.46,.24),(1.28,.19),(1.05,.15),(.92,.11),(.9,.02),(.86,.0),(.84,.1),(.9,.17),(1.2,.24),(1.4,.33),(0,.4)]
seg=160;V=[];F=[]
from numpy import interp
pts=[];P=np.array(prof);d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];u=np.linspace(0,d[-1],90);P=np.c_[np.interp(u,d,P[:,0]),np.interp(u,d,P[:,1])]
for _ in range(4):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
for r,z in P:
    for k in range(seg):
        a=k/seg*2*math.pi;top=max(0,(z-.3)/.3);fold=.03*math.sin(3*a+.6)+.02*math.sin(5*a+2)+.012*math.sin(11*a);w=r/1.57
        V.append((r*(1+.025*math.sin(2*a+.3))*math.cos(a),r*math.sin(a)*(1+.02*math.sin(3*a)),z+top*(fold*w-.1*w*max(0,math.cos(a+1.9))*w)))
for i in range(len(P)-1):
    for k in range(seg):F.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
felt=pbr('felt',(.0022,.0022,.0032),1,[(2.2,.12,.05),(120,.55,.006),(420,.7,.003)],sheen=.3,spec=.08)
B=mesh('beret',V,F,felt);sb=B.modifiers.new('s','SUBSURF');sb.levels=sb.render_levels=2;B.shadow_terminator_geometry_offset=.2;B.location=(1.15,.35,0);B.rotation_euler=(.0,-.03,.25)
bpy.ops.mesh.primitive_cone_add(radius1=.045,radius2=.03,depth=.22,location=(0,0,.68));st=bpy.context.object;st.parent=B;st.rotation_euler=(.25,.2,0);st.data.materials.append(felt)
gold=pbr('gold',(.83,.5,.13),.34,[(130,.5,.01)],metal=.85)
font=bpy.data.fonts.load('out/cinzel700.ttf')
kt=int(np.argmax(P[:,0]))
def ztop(r_,a):
    z=float(np.interp(r_,P[:kt+1,0],P[:kt+1,1]));top=max(0,(z-.3)/.3);w=r_/1.57;return z+top*((.03*math.sin(3*a+.6)+.02*math.sin(5*a+2)+.012*math.sin(11*a))*w-.1*w*w*max(0,math.cos(a+1.9)))
def arc(txt,rad,z,size,a0):   # letters stitched one by one around the front of the crown
    wd=[];cs=[]
    for ch in txt:
        c=bpy.data.curves.new('t','FONT');c.body=ch;c.font=font;c.size=size;c.extrude=.003;c.bevel_depth=.007;c.align_x='CENTER';o=bpy.data.objects.new('t',c);L(o);bpy.context.view_layer.update();wd.append(o.dimensions.x+size*.13 if ch!=' ' else size*.4);cs.append(o);c.materials.append(gold)
    tot=sum(wd);x=-tot/2
    for w,o in zip(wd,cs):
        a=a0+(x+w/2)/rad;x+=w;o.parent=B
        tilt=math.atan2(ztop(rad-.04,a)-ztop(rad+.1,a),.14);tilt+=.2;z=ztop(rad,a)+.03;R=Matrix.Rotation(a+math.pi/2,4,'Z')@Matrix.Rotation(tilt,4,'X');o.matrix_local=Matrix.Translation((rad*math.cos(a),rad*math.sin(a),z))@R
arc('TXAPELDUN',1.27,.532,.33,-math.pi/2-.42)
# embroidered cord around the edge
c=bpy.data.curves.new('cord','CURVE');c.dimensions='3D';sp=c.splines.new('POLY');n=220;sp.points.add(n-1);sp.use_cyclic_u=True
k0=int(np.argmax(P[:,0]))
for i in range(n):
    q=V[k0*seg+int(i/n*seg)%seg];r=1.004;sp.points[i].co=(q[0]*r,q[1]*r,q[2],1)
c.bevel_depth=.016;o=bpy.data.objects.new('cord',c);L(o);o.parent=B;c.materials.append(gold)
# ---- pala
out=[];
for t in np.linspace(0,1,60):
    y=t*5.0;w=np.interp(t,[0,.03,.3,.42,.6,.8,.93,.985,1],[.12,.15,.145,.2,.42,.56,.5,.28,.02]);out.append((w,y))
poly=out+[(-a,b) for a,b in out[::-1]];n=len(poly)
c=bpy.data.curves.new('pala','CURVE');c.dimensions='2D';c.fill_mode='BOTH';sp=c.splines.new('POLY');sp.points.add(n-1);sp.use_cyclic_u=True
for i,(a,b) in enumerate(poly):sp.points[i].co=(a,b,0,1)
c.extrude=.07;c.bevel_depth=.045;c.bevel_resolution=4
wood=pbr('wood',(.2,.085,.03),.36,[(30,.12,.01)],noise=(2.2,(9,.55,3),(.46,.235,.09),.13),coat=.35)
pala=bpy.data.objects.new('pala',c);L(pala);c.materials.append(wood);pala.location=(-3.35,.55,.16);pala.rotation_euler=(.075,.05,-1.22)
bpy.ops.object.select_all(action='DESELECT')
tape=pbr('tape',(.42,.38,.31),.95,[(40,.8,.02)])
for i in range(17):
    bpy.ops.mesh.primitive_torus_add(major_radius=.158,minor_radius=.05,major_segments=28,minor_segments=8,location=(0,.12+i*.083,0),rotation=(math.pi/2,0,0));q=bpy.context.object;q.scale=(1,.78,1);q.parent=pala;q.rotation_euler=(math.pi/2+.06,0,0);q.data.materials.append(tape);bpy.ops.object.shade_smooth()
# ---- pelota: goatskin panels, sunken seam, hand stitches
R0=.36
def seam(t,b=.4):
    a=1-b;x=a*np.cos(t)+b*np.cos(3*t);y=a*np.sin(t)-b*np.sin(3*t);z=2*np.sqrt(a*b)*np.sin(2*t);q=np.stack([x,y,z],-1);return q/np.linalg.norm(q,axis=-1,keepdims=True)
sc=seam(np.linspace(0,2*np.pi,900,endpoint=False))
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7,radius=1);ball=bpy.context.object;me=ball.data;co=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);co/=np.linalg.norm(co,axis=1,keepdims=True)
dd=np.empty(len(co))
for i in range(0,len(co),4000):dd[i:i+4000]=np.arccos(np.clip(co[i:i+4000]@sc.T,-1,1)).min(1)
h=1-.05*np.exp(-(dd/.03)**2)+.014*np.exp(-((dd-.085)/.045)**2)
lump=sum(.006*np.sin(co@v*f+p) for v,f,p in((np.array([1,.4,.2]),4,0),(np.array([.2,1,-.5]),6,1),(np.array([-.3,.5,1]),9,2)))
co=co*(h+lump)[:,None]*R0;me.vertices.foreach_set('co',co.ravel());me.update();bpy.ops.object.shade_smooth()
me.materials.append(pbr('skin',(.52,.36,.2),.5,[(5,.2,.03),(38,.55,.012),(150,.45,.004)],spec=.4,noise=(3.4,(1,1,1),(.78,.64,.45),.2),coat=.12))
thread=pbr('thread',(.26,.13,.055),.8);n=124
for i in range(n):
    t=2*math.pi*i/n;p=seam(np.array(t));p2=seam(np.array(t+.02));tg=Vector(p2-p).normalized();nn=Vector(p);side=nn.cross(tg).normalized();sl=(side+tg*.28*(1 if i%2 else -1)).normalized()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=1);q=bpy.context.object;q.data.materials.append(thread);q.parent=ball;x=sl;y=nn.cross(x);q.matrix_local=Matrix.Translation(nn*R0*.985)@Matrix((x,y,nn)).transposed().to_4x4()@Matrix.Diagonal((.026,.0062,.008,1));bpy.ops.object.shade_smooth()
# the ball rolls in and settles against the beret's side
x1,y1=-.62,-1.05;ax=Vector((.35,1,0)).normalized();ball.rotation_mode='QUATERNION';from mathutils import Quaternion
base=Quaternion((.62,.36,.52,-.44)).normalized()
def pos(f):
    t=min(1,max(0,(f-2)/62));e=1-(1-t)**2.6;return -5.2*(1-e)
for f in range(0,N+1,2):
    s=pos(f);ball.location=(x1+s*.96,y1+s*-.28,R0*.985);ball.rotation_quaternion=Quaternion(Vector((-.28,-.96,0)).normalized()*-1,(s)/R0*-1)@base
    ball.keyframe_insert('location',frame=f);ball.keyframe_insert('rotation_quaternion',frame=f)
# ---- light
def area(name,loc,to,size,col,e):
    l=bpy.data.lights.new(name,'AREA');l.size=size;l.color=col;l.energy=e;o=bpy.data.objects.new(name,l);L(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return l
def spot(name,loc,to,ang,col,e,size=.35,blend=.9):
    l=bpy.data.lights.new(name,'SPOT');l.spot_size=math.radians(ang);l.spot_blend=blend;l.shadow_soft_size=size;l.color=col;l.energy=e;o=bpy.data.objects.new(name,l);L(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return l
key=spot('key',(-7.5,10,8.5),(.2,-.4,.2),30,(1,.7,.4),23000,.45);rim=area('rim',(8,7,4),(1,0,.3),1.2,(1,.62,.32),900);cold=area('cold',(6,-8,4),(.6,0,.3),5,(.3,.5,1),75)
far=spot('far',(1.5,46,15),(1.5,62,7),78,(1,.62,.3),17000,1,1);far2=spot('far2',(1.5,58,19),(1.5,40,0),70,(1,.7,.4),16000,1,1)
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.012,.026,.075,1);W.node_tree.nodes['Background'].inputs[1].default_value=.4
ign=[(0,0),(9,0),(11,.75),(13,.08),(17,.05),(19,.9),(21,.3),(26,.62),(42,1)]
def anim(l,e,dl=0,floor_=0):
    for f,v in ign:l.energy=e*max(v,floor_);l.keyframe_insert('energy',frame=f+dl)
anim(key,key.energy);anim(rim,rim.energy,4);anim(far,far.energy,2,.04);anim(far2,far2.energy,3,.03)
bn=bulb.node_tree.nodes['Emission'].inputs['Strength']
for f,v in ign:bn.default_value=160*max(v,.015);bn.keyframe_insert('default_value',frame=f+1)
# light shaft: soft additive cone, no volume needed
def shaft(t,o):
    tc=nd(t,'ShaderNodeTexCoord');sp=nd(t,'ShaderNodeSeparateXYZ');lw=nd(t,'ShaderNodeLayerWeight',Blend=.5);t.links.new(tc.outputs['Generated'],sp.inputs[0])
    n=nd(t,'ShaderNodeTexNoise',Scale=2.2,Detail=4);t.links.new(tc.outputs['Generated'],n.inputs['Vector'])
    a=nd(t,'ShaderNodeMath',operation='SUBTRACT');a.inputs[0].default_value=1;t.links.new(lw.outputs['Facing'],a.inputs[1]);p=nd(t,'ShaderNodeMath',operation='POWER');p.inputs[1].default_value=2.4;t.links.new(a.outputs[0],p.inputs[0])
    m=nd(t,'ShaderNodeMath',operation='MULTIPLY');t.links.new(p.outputs[0],m.inputs[0]);t.links.new(sp.outputs['Z'],m.inputs[1]);m2=nd(t,'ShaderNodeMath',operation='MULTIPLY');t.links.new(m.outputs[0],m2.inputs[0]);t.links.new(n.outputs[0],m2.inputs[1])
    g=nd(t,'ShaderNodeMath',operation='MULTIPLY',name='gain');g.name='gain';t.links.new(m2.outputs[0],g.inputs[0]);e=nd(t,'ShaderNodeEmission');e.inputs[0].default_value=(1,.75,.45,1);t.links.new(g.outputs[0],e.inputs[1]);tr=nd(t,'ShaderNodeBsdfTransparent');ad=nd(t,'ShaderNodeAddShader');t.links.new(e.outputs[0],ad.inputs[0]);t.links.new(tr.outputs[0],ad.inputs[1]);t.links.new(ad.outputs[0],o.inputs[0])
sm=mat('shaft',shaft);bpy.ops.mesh.primitive_cone_add(vertices=96,radius1=4.6,radius2=.5,depth=16,end_fill_type='NOTHING');co_=bpy.context.object;co_.data.materials.append(sm);bpy.ops.object.shade_smooth()
a=Vector((-9.5,14,11));b=Vector((1,-.5,-.8));co_.location=(a+b)/2;co_.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler();co_.visible_shadow=False;co_.visible_diffuse=False;co_.visible_glossy=False
gi=sm.node_tree.nodes['gain'].inputs[1]
for f,v in ign:gi.default_value=.8*v;gi.keyframe_insert('default_value',frame=f)
# dust in the beam
dm=emit('dust',(1,.78,.5),2.4);me_=None;bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1);d0=bpy.context.object;d0.data.materials.append(dm)
dn=dm.node_tree.nodes['Emission'].inputs['Strength']
for f,v in ign:dn.default_value=2.6*v;dn.keyframe_insert('default_value',frame=f)
for i in range(210):
    o=d0 if i==0 else bpy.data.objects.new('d',d0.data)
    if i:L(o)
    near=i%6==0;p=Vector((random.uniform(-4,4.5),random.uniform(-4.6,-2.2) if near else random.uniform(-2,9),random.uniform(.1,3.6)));o.scale=(random.uniform(.004,.0105),)*3;o.location=p;o.keyframe_insert('location',frame=0);o.location=p+Vector((random.uniform(.1,.9),random.uniform(-.3,.3),random.uniform(-.35,.45)));o.keyframe_insert('location',frame=N);o.visible_shadow=False
# ---- camera
cam=bpy.data.cameras.new('cam');co=bpy.data.objects.new('cam',cam);L(co);S.camera=co;cam.lens=52;cam.sensor_width=36;cam.dof.use_dof=True;cam.dof.aperture_fstop=.42;cam.dof.aperture_blades=7
tg=bpy.data.objects.new('tg',None);L(tg);co.constraints.new('TRACK_TO').target=tg;foc=bpy.data.objects.new('foc',None);L(foc);cam.dof.focus_object=foc
for f,cp,tp,fp in((0,(-1.9,-8.6,.72),(-.3,0,1.12),(-1.6,-1.2,.3)),(60,(-1.0,-7.9,.92),(.1,0,1.08),(-.5,-1.15,.4)),(N,(-.55,-7.35,1.05),(.3,0,1.05),(.75,-1.0,.45))):
    for o,p in((co,cp),(tg,tp),(foc,fp)):o.location=p;o.keyframe_insert('location',frame=f)
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=SMP;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.09;S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.max_bounces=4;S.cycles.diffuse_bounces=2;S.cycles.glossy_bounces=2;S.cycles.transparent_max_bounces=6;S.cycles.caustics_reflective=False;S.cycles.caustics_refractive=False;S.cycles.sample_clamp_indirect=4
S.render.resolution_x=SX;S.render.resolution_y=int(SX*9/16);S.render.fps=24;S.render.use_motion_blur=True;S.render.motion_blur_shutter=.5;S.render.use_persistent_data=True
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Punchy' if 'AgX - Punchy' in [i.name for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['look'].enum_items] else S.view_settings.look
S.view_settings.exposure=.15;S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=95
S.frame_start=0;S.frame_end=N
step=int(A[4]) if len(A)>4 else 1
import time
for f in range(FR[0],FR[-1]+1,step):
    t=time.time();S.frame_set(f);S.render.filepath=f'{OUT}/f{f:03d}.jpg';bpy.ops.render.render(write_still=True);print('frame',f,round(time.time()-t,1),flush=True)
