"""Packs the posed-ready figure for the app: SEX=m|f KEEP=.. python3 pack.py out.json"""
import sys,os,json,zlib,base64
from pose import *
from export import export
SEXF=FEM
if SEXF:
    from extras import outfit; PARTS+=outfit()
def fillers():
    """smooth strips of ligament just under the surface, where the scan leaves narrow dark gaps: along the spine, and over the pubic bone and tail bone"""
    T=[p for p in PARTS if p['g'] in('traps','upperBack','lats','lowerBack','neck','glutes') and len(p['f'])];TV=np.vstack([p['v'] for p in T]);out=[]
    q=TV[(np.abs(TV[:,0])<.026)&(TV[:,2]<.085)];ys=np.linspace(.875,1.515,90);z=[]
    for y in ys:
        k=np.abs(q[:,1]-y)<.012;z.append(np.quantile(q[k,2],.12) if k.sum()>5 else np.nan)
    z=np.array(z);k=np.isnan(z);z[k]=np.interp(ys[k],ys[~k],z[~k]);from scipy.ndimage import gaussian_filter1d;z=gaussian_filter1d(z,2.5);xs=np.linspace(-1,1,7);V=[];Fc=[]
    for y,zz in zip(ys,z):
        w=.010+.010*(1-sm(y,.90,.96))
        for x in xs: V.append([x*w,y,zz-.0012+.0075*x*x])
    for i in range(len(ys)-1):
        for j in range(6): a,b=i*7+j,i*7+j+1;c,d=a+7,b+7;Fc+=[[a,b,c],[b,d,c]]
    V=np.array(V);Fc=np.array(Fc);n=np.cross(V[Fc[0,1]]-V[Fc[0,0]],V[Fc[0,2]]-V[Fc[0,0]]);Fc=Fc if n[2]<0 else Fc[:,::-1];out.append(('spine ligament',V,Fc))
    hb=np.vstack([p['v'] for p in PARTS if 'hip bone' in p['name']]);m=hb[(np.abs(hb[:,0])<.022)&(hb[:,2]>.06)];c=np.array([0,m[:,1].mean(),np.quantile(m[:,2],.97)-.016]);print('pubis',c.round(3))
    import trimesh;e=trimesh.creation.icosphere(subdivisions=3);out.append(('pubic ligament',e.vertices*[.040,.030,.018]+c,np.asarray(e.faces)))
    from scipy.spatial import cKDTree
    KS=('hea','nek','tho','lum');SW=np.vstack([np.stack([np.broadcast_to(p['w'].get(k,0.),len(p['v'])) for k in KS],1) for p in T]);tr=cKDTree(TV);R=[]
    for n,v,f in out:
        d,i=tr.query(v,24);W8=SW[i].mean(1) if 'spine' in n else np.zeros((len(v),4));R.append(dict(id=n,name=n,g='bone',s='left',v=np.asarray(v,float),f=f,ten=np.full(len(v),-1.),uv=np.zeros((len(v),2)),w={k:W8[:,j] for j,k in enumerate(KS)}))
    return R
PARTS+=fillers()
GR=['none','skin','bone','cloth','hair','chest','frontDelt','sideDelt','rearDelt','traps','upperBack','lats','biceps','triceps','forearms','abs','obliques','lowerBack','glutes','hipFlexors','quads','hamstrings','adductors','calves']
gi=lambda g:GR.index(g) if g in GR else {'biceps2':12,'sartorius':19,'skinhead':1,'skinhand':1,'skinfoot':1}.get(g,0)
ao=export(PARTS,'/tmp/x.json',lambda p:[1,1,1])
o=0;keepf=0;tot=0
for p in PARTS:
    n=len(p['v']);p['ao']=ao[o:o+n];p['ao']=np.maximum(p['ao'],.82 if p['g']=='cloth' else .7) if p['g']=='cloth' or 'ligament' in p['id'] else p['ao'];o+=n;tot+=len(p['f'])
    if not p['g'].startswith('skin') and p['g'] not in('cloth','hair') and 'iliotibial' not in p['name']: p['f']=p['f'][(p['ao'][p['f']]>.035).any(1)]
    u=np.unique(p['f']);m=np.full(n,-1);m[u]=np.arange(len(u));p['u']=u;p['f2']=m[p['f']];keepf+=len(p['f'])
print('faces',tot,'->',keepf)
SL=dict(arm=['wr','tw','el','stw','sh','scap','tho','lum'],tor=['tail','stw','sh','scap','hea','nek','tho','lum'],leg=['ank','knee','hip','-','hea','nek','tho','lum'])
V,Nn,U,Wt,M,Bv,F=[],[],[],[],[],[],[];mus=[];hands=[];o=0
for p in PARTS:
    if not len(p['f']): continue
    v,u=p['v'],p['u'];w=p['w'];kind='leg' if 'hip' in w else 'arm' if 'el' in w else 'tor';k={'leg':0,'arm':2,'tor':4}[kind]+(p['s']=='right')
    if p['name']=='ponytail': w=dict(w,tail=sm(np.linalg.norm(v-np.array([0,1.592,.008]),axis=1),.0,.10))
    WW=np.stack([np.broadcast_to(w.get(q,0.),len(v)) for q in SL[kind]],1)
    f=p['f'];fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);nn=np.zeros_like(v);[np.add.at(nn,f[:,i],fn) for i in range(3)];nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12;nn=p.get('nn',nn)
    g=np.full(len(v),gi(p['g']))
    if p['g']=='lats': g[(v[:,1]<1.10)&(np.abs(v[:,0])<.072)]=GR.index('lowerBack')
    if p['g']=='obliques': g[(np.abs(v[:,0])<.070)&(v[:,2]>.10)]=GR.index('abs')
    if p['g'] in('serratus',): g[:]=0
    b=np.zeros_like(v);mi=255
    if p['g'] in BULGE and len(v)>=40:
        I=ends(p);c0=np.array([v[i].mean(0) for i in I]);t=p['uv'][:,1];ti=np.array([t[i].mean() for i in I]);cen=np.c_[[np.interp(t,ti,c0[:,a]) for a in range(3)]].T
        uu=(t-t.min())/(np.ptp(t)+1e-9);b=np.clip((v-cen)*(np.sin(np.pi*uu)**.7)[:,None],-.1,.1);mi=len(mus)
        if 'Delt' in p['g']: # flattened toward the upper-arm bone as the arm rises, instead of arching into a peak
            j=W[p['s']];_,q=seg(v,j['sh'],j['el']);b=np.clip((v-q)*(np.sin(np.pi*uu)**.7)[:,None],-.1,.1)
        mus.append(dict(k=k,g=int(gi(p['g'])),p=c0.round(4).tolist(),w=[WW[i].mean(0).round(3).tolist() for i in I]))
    if p['g']=='skinhand':
        s=p['s'];q=apply(dict(p,w={}|{a:0*p['w']['lum'] for a in('lum','tho','nek','hea')}),dict(R={s:{},'spine':[(a,c,Rot.identity()) for a,c in SP]},C=np.zeros(3),root=Rot.identity(),p=np.zeros(3),curl=1.))
        gn=np.zeros_like(v);fn=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]);[np.add.at(gn,f[:,i],fn) for i in range(3)];gn/=np.linalg.norm(gn,axis=1,keepdims=True)+1e-12
        hands.append(dict(start=o,n=len(u),pos=q[u],nor=gn[u]))
    V.append(v[u]);Nn.append(nn[u]);U.append(p['uv'][u]);Wt.append(WW[u]);Bv.append(b[u])
    isM=p['ten'][u]>-.5;M.append(np.c_[np.full(len(u),k),g[u],np.full(len(u),mi),(p['ao'][u]*255).round()]);
    Bv[-1]=np.c_[Bv[-1],np.where(isM,np.clip(p['ten'][u],0,1),-1)];F.append(p['f2']+o);o+=len(u)
V=np.vstack(V);lo,hi=V.min(0)-.12,V.max(0)+.12
def enc(a,t):
    a=np.ascontiguousarray(a.astype(t));w=a.reshape(len(a),-1);ut={1:np.uint8,2:np.uint16,4:np.uint32}[w.dtype.itemsize];w=w.view(ut);d=w.copy();d[1:]=w[1:]-w[:-1]
    pl=d.T.copy().view(np.uint8).reshape(-1,w.dtype.itemsize).T.copy();return dict(t=t,n=len(a),c=w.shape[1],b=base64.b64encode(zlib.compress(pl.tobytes(),9)[2:-4]).decode())
q16=lambda v:((v-lo)/(hi-lo)*65535).round()
Uv=np.vstack(U);us=np.abs(Uv).max(0)+1e-6;Fi=np.vstack(F).reshape(-1)
js={s:dict((k,[float(x) for x in v]) for k,v in j.items() if k in('hip','knee','ankle','sh','el','wr','sc','pn','hd')) for s,j in W.items()}
for s in W:
    h=[p for p in PARTS if p['name']==s+' foot'][0]['v'];a=W[s]['ankle'];q=h[h[:,2]>np.quantile(h[:,2],.7)].mean(0);js[s]['fy']=float(np.arctan2(q[0]-a[0],q[2]-a[2]))
out=dict(groups=GR,lo=lo.tolist(),hi=hi.tolist(),us=us.tolist(),pos=enc(q16(V),'<u2'),nor=enc((np.vstack(Nn)*127).round(),'<i1'),uv=enc((Uv/us*32767).round(),'<i2'),
 w=enc((np.vstack(Wt)*255).round(),'<u1'),misc=enc(np.vstack(M),'<u1'),bul=enc(np.c_[np.vstack(Bv)[:,:3]*1270,np.vstack(Bv)[:,3]*127].round(),'<i1'),idx=enc(Fi,'<u4' if len(V)>65535 else '<u2'),
 hands=[dict(start=h['start'],n=h['n'],pos=enc(q16(h['pos']),'<u2'),nor=enc((h['nor']*127).round(),'<i1')) for h in hands],mus=mus,j=js,sp=[[k,c.tolist()] for k,c in SP])
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'));print('verts',len(V),'tris',len(Fi)//3,'muscles',len(mus),'KB',os.path.getsize(sys.argv[1])//1024)
