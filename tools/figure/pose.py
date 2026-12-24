from rig import *
import pickle
DROP={'skin','face','handfoot'}
def isdrop(p):
    n=p['name']
    if p['g'] in DROP: return True
    if p['g']=='bone' and any(k in n for k in('phalanx','metacarpal','metatarsal','cuneiform','cuboid','navicular','scaphoid','lunate','triquetral','pisiform','trapez','capitate','hamate','frontal bone','parietal','occipital','temporal','sphenoid','ethmoid','nasal','maxilla','zygomatic','eyeball','ear','calcaneus','mandible','hyoid')): return True
    return False
import os
FEM=os.environ.get('SEX')=='f'
PARTS=[p for p in P if not isdrop(p)]+pickle.load(open('skin.pkl','rb'))
if os.path.exists('hidden.pkl'): 
    H=pickle.load(open('hidden.pkl','rb'));PARTS=[p for p in PARTS if p['name'] not in H]
from scipy.spatial import cKDTree
KEEP=float(os.environ.get('KEEP','1'))
FINE=lambda g:1 if g in('bone','skin','face','handfoot') or g.startswith('skin') else 3
def lite(p):
    k=max(KEEP,.8) if p['g']=='lats' or 'teres' in p['name'] else max(KEEP,.6) if p['g'].startswith('skin') or 'iliotibial' in p['name'] or 'Delt' in p['g'] else KEEP
    k/=1 if 'iliotibial' in p['name'] else FINE(p['g']);p=dict(p,hv=p['v'],hf=p['f'])
    if k>=1 or len(p['f'])<200: return p
    v,f=fast_simplification.simplify(p['v'].astype(np.float32),p['f'].astype(np.int32),target_count=int(max(160,len(p['f'])*k)))
    i=cKDTree(p['v']).query(v)[1];return dict(p,v=v.astype(float),f=f,ten=p['ten'][i].copy(),uv=p['uv'][i])
PARTS=[lite(p) for p in PARTS]
def clip(p):
    v,g=p['v'],p['g'];s='left' if v[:,0].mean()>0 else 'right';j=J[s];k=None
    if g=='forearms' or 'wrist' in p['name']: k=(v-j['wr'])@nz(j['wr']-j['el'])<.006
    elif g=='shin' or 'membrane' in p['name']: k=v[:,1]>.052 if g=='shin' else None
    elif g=='neck': k=v[:,1]<1.47
    if k is None: return p
    p['f']=p['f'][k[p['f']].all(1)];return p
PARTS=[clip(p) for p in PARTS if not('talus' in p['name'] or 'retinaculum' in p['name'])]
for p in PARTS:
    p['o']=p['v'];p['v']=warp(p['v'],p['g'])
    if not p['g'].startswith('skin') and len(p['f']): # shading taken from the fine mesh, so fewer triangles still look smooth
        hv=warp(p['hv'],p['g']);hf=p['hf'];fn=np.cross(hv[hf[:,1]]-hv[hf[:,0]],hv[hf[:,2]]-hv[hf[:,0]]);hn=np.zeros_like(hv);[np.add.at(hn,hf[:,a],fn) for a in range(3)]
        hn/=np.linalg.norm(hn,axis=1,keepdims=True)+1e-12;d,i=cKDTree(hv).query(p['v'],6);w=np.exp(-(d/(d.mean()+1e-6))**2);nn=(hn[i]*w[...,None]).sum(1)
        f=p['f'];v=p['v'];lf=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);ln=np.zeros_like(v);[np.add.at(ln,f[:,a],lf) for a in range(3)];ln/=np.linalg.norm(ln,axis=1,keepdims=True)+1e-12
        nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12;bad=(nn*ln).sum(1)<.2;p['nn']=np.where(bad[:,None],ln,nn)
    p.pop('hv');p.pop('hf')
    if 'iliotibial' in p['name']:
        q=p['v'];sx=1 if q[:,0].mean()>0 else -1;j=J['left' if sx>0 else 'right'];t,c=seg(q,warpJ(j['hip']),warpJ(j['knee']));d=q-c;d[:,1]=0;d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9
        p['v']=q+d*(.0042*sm(t,-.05,.15)*(1-sm(t,.85,1.0)))[:,None]
    if p['g']=='bone':p['ten']=np.full(len(p['v']),-1.)
    if p['g']=='tendon':p['ten'][:]=.42
W={s:{k:(warpJ(v,'bone') if k!='fin' else [[warpJ(q,'skinhand') for q in c] for c in v]) for k,v in J[s].items()} for s in J}
for s in W: W[s]['wr']=warpJ(J[s]['wr'],'skinhand')
SP=[('lum',np.array([0,.985,.075])),('tho',np.array([0,1.17,.055])),('nek',np.array([0,1.395,.072])),('hea',np.array([0,1.475,.085]))]
def taut(p,ins,L,pw=1.25):
    """1 at the insertion on the arm, fading to 0 over length L measured along the muscle, smoothed over the mesh"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import dijkstra
    v,f=p['v'],p['f'];e=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0);l=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)
    n=len(v);G=coo_matrix((np.r_[l,l],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr()
    d=np.min(dijkstra(G,indices=np.flatnonzero(ins)),axis=0);d=np.where(np.isfinite(d),d,9.);w=np.clip(1-d/L,0,1)**pw
    B=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();deg=np.maximum(np.asarray(B.sum(1)).ravel(),1)
    for _ in range(12): w=np.where(ins,1.,.4*w+.6*(B@w)/deg)
    return w
def side_of(p):
    n=p['name'];x=p['v'][:,0].mean();return 'left' if x>0 else 'right'
def fields(p):
    """per-vertex blend 0..1 for every joint"""
    v,g,n=p['v'],p['g'],p['name'];w={};y=v[:,1];one=np.ones(len(v));zero=0*one
    s=side_of(p);j=W[s];sx=1 if s=='left' else -1
    legB=g=='bone' and any(k in n for k in('femur','patella','tibia','fibula','talus'));armB=any(k in n for k in('humerus','radius','ulna'))
    sh=j['sh'];A=nz(j['el']-sh);da=(v-sh)@A
    leg=legB or g in('quads','hamstrings','adductors','sartorius','calves','shin','skinfoot') or 'calcaneal' in n or 'leg' in n and g=='tendon' or 'iliotibial' in n
    arm=armB or g in('biceps','biceps2','triceps','forearms','skinhand','frontDelt','sideDelt','rearDelt') or 'forearm' in n or 'wrist' in n
    if leg or g in('glutes','hipFlexors'):
        H=j['hip'];d=H[1]-y
        if 'femur' in n or 'vastus' in n or g in('calves','shin','skinfoot') or legB: h=one
        elif g=='glutes': h=sm(d+.5*(np.abs(v[:,0])-.08),-.045,.105)
        elif g=='hamstrings': h=sm(d,.02,.16)
        elif 'iliotibial' in n: h=sm(d,-.07,.09)
        elif g=='adductors': h=sm(d,.0,.11)
        elif n.endswith(('iliacus','psoas major')): h=sm(d,.0,.09)
        else: h=sm(d,-.055,.065)
        w['hip']=h
        K=j['knee'];dk=K[1]-y
        if 'femur' in n: k=zero
        elif 'patella' in n: k=.45*one
        elif legB or g in('shin','skinfoot') or 'calcaneal' in n or 'membrane' in n: k=one if 'popliteus' not in n else sm(dk,-.02,.04)
        elif g=='calves': k=sm(dk,-.035,.05) if 'soleus' not in n else one
        elif g in('glutes','hipFlexors'): k=zero
        else: k=sm(dk,-.045,.055)
        w['knee']=k
        a=j['ankle'];w['ank']=one if (g=='skinfoot' or 'talus' in n) and 0 else sm(a[1]-y,-.055,.005) if (g in('shin','calves','skinfoot','tendon') or 'talus' in n) else zero
    if arm:
        if 'humerus' in n: q=one
        elif 'Delt' in g: q=sm(da+.3*(v[:,0]*sx-sh[0]*sx),-.06,.10)
        elif g in('biceps','biceps2','triceps'): q=sm(da,-.02,.07)
        else: q=one
        w['sh']=q
        e=(v-j['el'])@nz(j['wr']-j['el'])
        w['stw']=one if 'humerus' in n or g in('forearms','skinhand') or any(k in n for k in('radius','ulna','forearm','wrist')) else sm(da,-.03,.21)
        w['el']=zero if('humerus' in n or 'Delt' in g) else one if any(k in n for k in('radius','ulna')) or g=='skinhand' else sm(e,-.035,.04)
        t=e/np.linalg.norm(j['wr']-j['el']);w['tw']=sm(t,.12,1.0)*1. if g!='skinhand' else one
        w['wr']=sm((v-j['wr'])@nz(j['fin'][2][0]-j['wr']),-.03,.015)
        w['scap']=one
    if g in('chest','lats') or 'teres m' in n or 'infraspinatus' in n:
        t,q=seg(v,sh,j['el']);r=np.linalg.norm(v-q,axis=1);lat=v[:,0]*sx
        w['sh']=sm(-r,*((-.085,-.022) if g=='chest' else (-.050,-.016)))*sm(lat,.10,.165)*(.35 if 'abdominal' in n else 1)
        w['stw']=.35*w['sh'];w['scap']=sm(lat,.03,.14)*sm(y,1.12,1.24)
        if FEM and g=='chest': w['sh']=w['sh']*sm(y,1.215,1.30);w['stw']=.35*w['sh'];w['scap']=w['scap']*sm(y,1.19,1.28)
        if g!='chest':  # latissimus, teres, infraspinatus: a taut band from its origin to the arm bone
            top=r<np.quantile(r,.0)+.016;w['sh']=taut(p,top,.17 if g=='lats' else .10);w['sh']=w['sh']*(sm(y,1.195,1.262) if FEM and g=='lats' else 1);w['stw']=.35*w['sh']
            w['scap']=w['sh'] if g=='lats' else one
    if 'subscap' in n:
        w['sh']=taut(p,np.linalg.norm(v-sh,axis=1)<np.linalg.norm(v-sh,axis=1).min()+.012,.07);w['stw']=.3*w['sh']
    if 'scapula' in n or 'supraspinatus' in n or 'subscap' in n or 'clavicle' in n or 'rhomboid' in n or g in('traps','upperBack') and 'scap' not in w:
        w['scap']=one if('scapula' in n or 'supraspinatus' in n or 'subscap' in n) else sm(v[:,0]*sx,.02,.12)
    # spine: everything not on the legs follows by height
    if leg: L=[zero]*4
    else:
        yy=np.where(True,y,y)
        if arm: L=[one,one,zero,zero]
        else:
            L=[sm(yy,.90,1.07),sm(yy,1.08,1.26),sm(yy,1.355,1.44),sm(yy,1.44,1.51)]
            if g in('glutes','hipFlexors'): L=[sm(yy,.93,1.07) if 'psoas' in n else zero,zero,zero,zero]
            if g in('chest','upperBack','lats','serratus','traps') or 'scapula' in n or 'clavicle' in n: L[2]=sm(yy,1.38,1.46)*(np.abs(v[:,0])<2);L[3]=L[3] if g=='traps' else zero
            if g=='skinhead': L=[one,one,one,sm(yy,1.40,1.47)]
    for (k,_),l in zip(SP,L): w[k]=l
    return s,w
for p in PARTS: p['s'],p['w']=fields(p)
FW={}
for s in W:
    h=[p for p in PARTS if p['name']==s+' hand'][0];v=h['v'];j=W[s];D=[]
    for c in j['fin']:
        d=np.full(len(v),9.)
        for a,b in zip(c[:-1],c[1:]): t,q=seg(v,a,b);d=np.minimum(d,np.linalg.norm(v-q,axis=1))
        D.append(d)
    D=np.array(D);own=D.argmin(0);FW[s]=own
    n=np.cross(j['fin'][1][0]-j['wr'],j['fin'][4][0]-j['wr']);j['pn']=nz(n*np.sign(n[2]));j['hd']=nz(j['fin'][2][0]-j['wr'])
def part(v,c,R,s):
    rv=R.as_rotvec();return c+Rot.from_rotvec(s[:,None]*rv).apply(v-c)
def frame(a,h): h=nz(h-(h@a)*a);return np.c_[a,h,np.cross(a,h)]
E=lambda *a:Rot.from_euler('xyz',a,degrees=True)
def ik(S,T,L1,L2,pole):
    d=T-S;D=min(np.linalg.norm(d),L1+L2-1e-3);u=nz(d);x=(L1*L1-L2*L2+D*D)/(2*D);r=np.sqrt(max(L1*L1-x*x,1e-8));p=nz(pole-(pole@u)*u);return S+u*x+p*r
def solve(ps):
    """ps: pelvis p, r(x deg), lum/tho/nek/hea pitch, feet{side:(pos,yaw)}, kpole, hands{side:(wrist,hd,pn,pole)}|None, curl"""
    root=E(*ps['r']);C=(W['left']['hip']+W['right']['hip'])/2
    O={'root':(C,root,ps['p'])};R={}
    R['spine']=[(k,c,E(ps.get(k,0),0,0)) for k,c in SP]
    def up(x,upto=2,extra=()):  # rigid transform of a thorax-attached point
        for c,q in extra: x=c+q.apply(x-c)
        for k,c,q in reversed(R['spine'][:upto]): x=c+q.apply(x-c)
        return ps['p']+root.apply(x-C)
    Qt=root*R['spine'][0][2]*R['spine'][1][2]
    ps['_up']=up
    for s in W:
        j=W[s];sx=1 if s=='left' else -1;r={}
        H=ps['p']+root.apply(j['hip']-C);fp,yaw=ps['feet'][s];an=np.array(fp,float)
        L1,L2=np.linalg.norm(j['knee']-j['hip']),np.linalg.norm(j['ankle']-j['knee'])
        pole=np.array([sx*ps.get('kout',.35),0,1.]);K=ik(H,an,L1,L2,pole)
        a,b=nz(K-H),nz(an-K);h=np.cross(a,b);h=h if np.linalg.norm(h)>.05 else np.cross(a,-pole)
        Rw=Rot.from_matrix(frame(a,nz(h))@frame(nz(j['knee']-j['hip']),np.array([1.,0,0])).T);r['hip']=root.inv()*Rw
        r['knee']=Rot.align_vectors([Rw.inv().apply(b)],[nz(j['ankle']-j['knee'])])[0]
        r['ank']=(Rw*r['knee']).inv()*E(0,yaw*sx,0)
        if ps.get('hands'):
            wr,hd,pn,pole=ps['hands'][s];
            # scapulohumeral rhythm: 0.43 deg scapula per 1 deg glenohumeral (Braman 2009), little before 30 deg
            S0=up(j['sh']);X0=ik(S0,np.array(wr,float),np.linalg.norm(j['el']-j['sh']),np.linalg.norm(j['wr']-j['el']),np.array(pole,float))
            el=np.degrees(np.arccos(np.clip(Qt.inv().apply(nz(X0-S0))@nz(j['el']-j['sh']),-1,1)));up_=.301*max(el-15,0);ps.setdefault('scapdeg',{})[s]=(round(float(el),1),round(float(up_),1))
            sc=E(0,sx*ps.get('retr',0),sx*up_);r['scap']=sc
            Q=Qt*sc;S=up(j['sh'],extra=[(j['sc'],sc)]);L1,L2=np.linalg.norm(j['el']-j['sh']),np.linalg.norm(j['wr']-j['el'])
            wr=np.array(wr,float);X=ik(S,wr,L1,L2,np.array(pole,float));a,b=nz(X-S),nz(wr-X)
            Rw=Rot.from_matrix(frame(a,nz(np.cross(a,b)))@frame(nz(j['el']-j['sh']),np.array([-1.,0,0])).T);r['sh']=Q.inv()*Rw
            _q=r['sh'].as_quat();_a=nz(j['el']-j['sh']);_p=_q[:3]@_a;r['stw']=Rot.from_quat([*(_a*_p),_q[3]]);r['ssw']=r['sh']*r['stw'].inv()
            r['el']=Rot.align_vectors([Rw.inv().apply(b)],[nz(j['wr']-j['el'])])[0];Qf=Rw*r['el']
            Rh=Qf.inv()*Rot.from_matrix(frame(nz(np.array(hd,float)),np.array(pn,float))@frame(j['hd'],j['pn']).T)
            q=Rh.as_quat();ax=nz(j['wr']-j['el']);pr=q[:3]@ax;tw=Rot.from_quat([*(ax*pr),q[3]]) if abs(pr)+abs(q[3])>1e-6 else Rot.identity()
            r['tw']=tw;r['wr']=tw.inv()*Rh
            if ps.get('dbg'): print(s,'reach',round(np.linalg.norm(wr-S),3),round(L1+L2,3),'twist',round(np.degrees(tw.magnitude())),'wrist',round(np.degrees(r['wr'].magnitude())))
        R[s]=r
    return dict(R=R,C=C,root=root,p=ps['p'],curl=ps.get('curl',0))
def apply(p,Z):
    s,w=p['s'],p['w'];j=W[s];r=Z['R'][s];v=p['v'].copy();R=Z['R']
    if p['g']=='skinhand' and Z['curl']:
        o=p['v'];pn=j['pn']
        for i,c in enumerate(j['fin']):
            m=(FW[s]==i);angs=(np.array([62,88,55])*Z['curl'] if i else np.array([38,45])*Z['curl'])
            for k in range(len(angs)-1,-1,-1):
                d=nz(c[k+1]-c[k]);
                if i==0: ax=nz(np.cross(d,nz(j['fin'][3][0]-j['fin'][0][0]+.06*pn/np.linalg.norm(pn))))
                else: ax=nz(np.cross(j['hd'],pn))
                v=part(v,c[k],Rot.from_rotvec(ax*np.radians(angs[k])),m*sm((o-c[k])@d,-.009,.011))
    if 'sh' in w and 'sh' in r:
        for k,c,f in(('wr','wr','wr'),('tw','wr','tw'),('el','el','el'),('stw','sh','stw'),('ssw','sh','sh')):
            if f in w: v=part(v,j[c],r[k],w[f])
    if 'scap' in w and 'scap' in r: v=part(v,j['sc'],r['scap'],w['scap'])
    if 'hip' in w:
        for k,c in(('ank','ankle'),('knee','knee'),('hip','hip')): v=part(v,j[c],r[k],w[k])
    for k,c,q in reversed(R['spine']): v=part(v,c,q,w[k])
    return Z['p']+Z['root'].apply(v-Z['C'])

BULGE={'biceps','biceps2','triceps','quads','hamstrings','calves','glutes','frontDelt','sideDelt','rearDelt','forearms','adductors','lowerBack'}
def ends(p):
    """arc through the belly: 7 slice centres along the muscle, for its length"""
    t=p['uv'][:,1];q=np.quantile(t,np.linspace(.02,.98,8));return [np.flatnonzero((t>=a)&(t<=b)) for a,b in zip(q[:-1],q[1:])]
def posed(p,Z):
    """volume-preserving bulge: a muscle that shortens gets thicker, one that stretches gets thinner"""
    v=apply(p,Z)
    if p['g'] not in BULGE or len(p['v'])<40: return v
    I=ends(p);c0=np.array([p['v'][i].mean(0) for i in I]);c1=np.array([v[i].mean(0) for i in I]);L=lambda c:np.linalg.norm(np.diff(c,axis=0),axis=1).sum()
    lam=L(c1)/L(c0);k=np.clip(lam**-.5,.93,1.16);p['lam']=lam
    t=p['uv'][:,1];ti=np.array([t[i].mean() for i in I]);cen=np.c_[[np.interp(t,ti,c1[:,a]) for a in range(3)]].T;u=(t-t.min())/(np.ptp(t)+1e-9)
    return cen+(v-cen)*(1+(k-1)*np.sin(np.pi*u)**.7)[:,None]
