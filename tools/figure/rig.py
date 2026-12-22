import numpy as np, pickle, trimesh, fast_simplification, os
from scipy.spatial.transform import Rotation as Rot
sm=lambda x,a,b:(lambda y:y*y*(3-2*y))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
nz=lambda a:np.asarray(a,float)/np.linalg.norm(a)
P=pickle.load(open('parts.pkl','rb')); N={p['name']:p for p in P}
B=lambda n:N[n]['v']
FIN=['thumb','index finger','middle finger','ring finger','little finger']
def sphere(v):
    A=np.c_[2*v,np.ones(len(v))];x=np.linalg.lstsq(A,(v**2).sum(1),rcond=None)[0];return x[:3]
def joints(side):
    f=B(f'{side} femur');h=B(f'{side} humerus');sx=1 if side=='left' else -1
    q=f[(f[:,1]>f[:,1].max()-.05)&(f[:,0]*sx<np.median(f[:,0]*sx)+.0)];J={}
    q=f[(f[:,1]>f[:,1].max()-.045)&(f[:,0]*sx<(f[:,0]*sx).min()+.045)];J['hip']=sphere(q)
    k=f[f[:,1]<f[:,1].min()+.035];J['knee']=k.mean(0)+[0,.004,0]
    J['ankle']=B(f'{side} talus').mean(0)
    q=h[(h[:,1]>h[:,1].max()-.035)];q=q[q[:,0]*sx<np.median(q[:,0]*sx)+.012];J['sh']=sphere(q)
    J['el']=h[h[:,1]<h[:,1].min()+.025].mean(0);J['wr']=B(f'{side} lunate').mean(0)
    J['sc']=B(f'{side} clavicle')[np.argmin(B(f'{side} clavicle')[:,0]*sx)]
    J['fin']=[]
    for i,n in enumerate(FIN):
        pr,ds=B(f'proximal phalanx of {side} {n}'),B(f'distal phalanx of {side} {n}')
        w=J['wr'];end=lambda b,far:b[np.argsort(np.linalg.norm(b-w,axis=1))[::-1 if far else 1][:12]].mean(0)
        c=[end(pr,0)]
        if n!='thumb': c.append(end(B(f'middle phalanx of {side} {n}'),0))
        c+= [end(ds,0),end(ds,1)]
        J['fin'].append(c)
    return J
J={s:joints(s) for s in('left','right')}
if __name__=='__main__':
    for s in J:
        for k,v in J[s].items():
            if k!='fin': print(s,k,v.round(3))
    print('mid',[x.round(3) for x in J['left']['fin'][2]])
# ---------- body-building warp (applied to everything, joints too) ----------
def seg(v,a,b):
    d=b-a;t=((v-a)@d)/(d@d);tc=np.clip(t,0,1);return t,a+tc[:,None]*d
import os
FEM=os.environ.get('SEX')=='f'
def warp(v,g): return fem(warp0(v,g),g) if FEM else warp0(v,g)
def warp0(v,g):
    v=v.copy();o=v.copy()
    BK=.35 if FEM else 1.
    LG=dict(quads=.50,glutes=.6,hamstrings=.72,calves=1.,tendon=.62,sartorius=.5,shin=.7,adductors=.6) if FEM else {}
    soft=g not in('bone','skinhand','skinfoot','skinhead')
    if soft:
        for s in('left','right'):
            j=J[s];sx=1 if s=='left' else -1;on=(o[:,0]*sx>0)
            for a,b,k,rng,mx in(('hip','knee',.20,(.02,.22,.78,1.0),.16),('knee','ankle',.24,(.02,.18,.5,.85),.12),('sh','el',.42,(-.1,.25,.75,1.02),.11),('el','wr',.22,(-.05,.2,.5,.95),.09)):
                t,p=seg(o,j[a],j[b]);r=np.linalg.norm(o-p,axis=1)
                w=sm(t,rng[0],rng[1])*(1-sm(t,rng[2],rng[3]))*on*(1-sm(r,mx,mx+.04))
                if a in('sh','el'): w=w*sm(o[:,0]*sx,.125,.165)
                if a=='hip': w=w*(1-sm(o[:,1],j['hip'][1]-.01,j['hip'][1]+.06))
                v+=(o-p)*(k*(LG.get(g,BK) if a in('hip','knee') else BK)*w)[:,None]
        if g=='chest': v[:,2]+=.016*BK*sm(o[:,2],.10,.14)*(1-sm(np.abs(o[:,0]),.10,.16))*sm(o[:,1],1.15,1.21)
        if g in('lats','upperBack','traps'): v[:,2]-=.008*sm(-o[:,2],-.03,.0)
        if g=='traps': v[:,1]+=.010*sm(np.abs(o[:,0]),.02,.06)*(1-sm(np.abs(o[:,0]),.10,.14))
    # broader shoulders and ribcage
    y=o[:,1];w=sm(y,1.02,1.25)*(1-sm(y,1.36,1.44))
    if g=='skinhand': w=np.ones(len(v))
    arm=sm(np.abs(o[:,0]),.10,.17)
    f=.013*np.sign(o[:,0])*np.maximum(arm*(y<1.40),0)*(1 if g!='skinfoot' else 0)*sm(y,.62,.70)*(y>.6)
    leg=(y<.98)&(np.abs(o[:,0])<.17)
    v[:,0]+=np.where(leg,0,o[:,0]*.075*BK*w*(1-arm)+f+np.sign(o[:,0])*.010*arm*(~leg))
    return v
def warpJ(p,g='bone'): return warp(np.asarray(p)[None],g)[0]

def fem(v,g):
    """male -> female proportions: ~11% narrower shoulders, narrower waist and ribs, wider hips, finer neck, hands and feet"""
    v=v.copy();o=v.copy();y=o[:,1];ax=np.abs(o[:,0]);sg=np.sign(o[:,0])
    isarm=np.ones(len(v)) if g=='skinhand' else sm(ax,.135,.175)*(y>.6)*(y<1.42)
    if g=='skinhand':
        s='left' if o[:,0].mean()>0 else 'right';c=J[s]['wr']+np.array([0.02*(1 if s=='left' else -1),0,0])
        if len(v)>1: v=c+(v-c)*.92
    ys=[0,.42,.70,.80,.88,.96,1.04,1.12,1.22,1.32,1.40,1.46,1.7]
    k=np.interp(y,ys,[.98,.98,1.05,1.09,1.08,1.0,.91,.92,.945,.965,.92,.875,.95])
    kz=np.interp(y,ys,[1,1,1.03,1.05,1.04,.97,.92,.93,.92,.93,.90,.94,.96]);cz=.07
    tx=o[:,0]*k;v[:,2]=np.where(isarm>.99,v[:,2],cz+(v[:,2]-cz)*(kz*(1-isarm)+isarm))
    if g=='tendon': v[:,0]+=0
    v[:,0]=tx*(1-isarm)+(v[:,0]-sg*.0075)*isarm
    return v
