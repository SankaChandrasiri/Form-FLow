import numpy as np, pickle, trimesh, sys
from scipy.spatial import cKDTree
parts=pickle.load(open('raw.pkl','rb'))
FLAT={'chest','lats','obliques','abs','serratus','upperBack','traps','glutes','face','lowerBack'}
out=[]
for p in parts:
    v=p['v'][:,[0,2,1]]*np.array([1,1,-1])/1000.; f=p['f']
    # swapping y/z then negating = proper rotation: winding is kept
    c=v.mean(0); u,s,vt=np.linalg.svd(v-c,full_matrices=False); ax=vt[0]
    t=(v-c)@ax; tn=(t-t.min())/(np.ptp(t)+1e-9)
    e1,e2=vt[1],vt[2]; a=(v-c)@e1; b=(v-c)@e2
    # local radius per slice
    bins=np.clip((tn*24).astype(int),0,23); R=np.zeros(24)
    for i in range(24):
        q=bins==i
        if q.sum()>3: R[i]=np.hypot(a[q]-a[q].mean(),b[q]-b[q].mean()).mean()
    R=np.convolve(np.pad(R,1,'edge'),[.25,.5,.25],'valid'); r=np.interp(tn*24-.5,np.arange(24),R)/max(R.max(),1e-9)
    sm=lambda x,lo,hi:(lambda y:y*y*(3-2*y))(np.clip((x-lo)/(hi-lo),0,1))
    end=1-np.minimum(sm(tn,0,.10),sm(1-tn,0,.10))
    ten=np.maximum(end*(.6 if p['g'] in FLAT else 1),0 if p['g'] in FLAT else 1-sm(r,.28,.55))
    p.update(v=v,ten=ten,uv=np.c_[a if np.ptp(a)>1.6*np.ptp(b) else np.arctan2(b-0,a)*r*R.max()*1.2,t])
    out.append(p)
pickle.dump(out,open('parts.pkl','wb'))
