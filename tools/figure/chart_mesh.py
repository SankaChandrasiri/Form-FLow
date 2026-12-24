"""Full-detail standing body for the muscle diagram: SEX=m|f KEEP=1 python3 chart_mesh.py out.pkl"""
import sys
EY=1.536
src=open('pack.py').read();exec(src[:src.index("ao=export(")])
ALL=[]
for p in PARTS:
    if not len(p['f']): continue
    v=p['v'].copy();w=p.get('w',{});s=p['s'];j=W[s]
    if 'el' in w: # turn the hands toward the thighs and relax the fingers
        ax=nz(j['wr']-j['el']);sx=1 if s=='left' else -1
        q=apply(dict(p),dict(R={s:dict(wr=Rot.identity(),tw=Rot.from_rotvec(-ax*np.radians(-58)*sx),el=Rot.from_rotvec(np.array([-1,0,0])*np.radians(10)),stw=Rot.identity(),ssw=Rot.identity(),sh=Rot.identity(),scap=Rot.identity()),'spine':[(a,c,Rot.identity()) for a,c in SP]},C=np.zeros(3),root=Rot.identity(),p=np.zeros(3),curl=.22));v=q
    g=p['g'];n=p['name'];grp=np.full(len(v),gi(g))
    if g=='lats': grp[(p['v'][:,1]<1.10)&(np.abs(p['v'][:,0])<.072)]=GR.index('lowerBack')
    if g=='obliques': grp[(np.abs(p['v'][:,0])<.070)&(p['v'][:,2]>.10)]=GR.index('abs')
    if g=='serratus': grp[:]=0
    sh=np.zeros(len(v))
    if g in('abs','obliques') and 'linea' not in n: # abdominals: midline, outer edge and three tendon bands pressed in, blocks raised
        o=p['v'];x,y,z=o.T;ax=np.abs(x);fr=z>.10;edge=.066-.040*(1-sm(y,.845,.97))-.004*sm(y,1.06,1.13);in1=sm(y,.835,.88)*(1-sm(y,1.125,1.16))*fr
        wa=1-sm(ax,edge-.004,edge+.004);grp=np.where(fr&(y>.80)&(y<1.22),np.where(ax<edge,GR.index('abs'),GR.index('obliques')),grp)
        ga=lambda d,s:np.exp(-(d/s)**2);dep=.0032*ga(ax-edge,.0055)*in1+.0022*ga(ax,.006)*in1;blk=np.zeros(len(v))
        for i,h in enumerate((.992,1.055,1.114)):
            dy=y+ax*ax*2.6-(h+(.0025 if i!=1 else -.003)*np.sign(x));dep+=.0036*ga(dy,.0058)*in1*wa;blk+=ga(dy-.030,.017)*ga(ax-edge*.5,.022)*in1*wa
        v=v.copy();k=1.35*(.0030*blk-dep);v[:,2]+=k;v[:,0]+=np.sign(x)*k*.3;sh=np.clip(dep/.0036,0,1)
    ALL.append(dict(name=n,sh=sh,v=v,f=p['f'],nn=None if 'el' in w else p.get('nn'),ten=p['ten'],uv=p['uv'],grp=grp,kind=g))
hd=[a for a in ALL if a['kind']=='skinhead'][0]['v'];import trimesh
for sx in(1,-1):
    q=hd[(np.abs(hd[:,0]-sx*.0355)<.012)&(np.abs(hd[:,1]-EY)<.012)&(hd[:,2]>.10)];c=np.array([sx*.0355,EY,np.quantile(q[:,2],.9)-.0135]);e=trimesh.creation.icosphere(subdivisions=3,radius=.0135);nv=len(e.vertices)
    ALL.append(dict(name='eye',sh=np.zeros(nv),v=np.asarray(e.vertices)+c,f=np.asarray(e.faces),nn=None,ten=np.full(nv,-1.),uv=np.zeros((nv,2)),grp=np.full(nv,1),kind='eye'))
pickle.dump((GR,ALL),open(sys.argv[1],'wb'));print(len(ALL),sum(len(a['f']) for a in ALL),[a['name'] for a in ALL if a['kind']=='skinhead'])
