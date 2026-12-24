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
    if p['g']=='intercostal': ten=np.zeros(len(v))
    p.update(v=v,ten=ten,uv=np.c_[a if np.ptp(a)>1.6*np.ptp(b) else np.arctan2(b-0,a)*r*R.max()*1.2,t])
    out.append(p)
pickle.dump(out,open('parts.pkl','wb'))

# subscapularis is missing from the scan: a wedge from the inner face of the shoulder blade to the front of the arm-bone head
import trimesh
from scipy.spatial import ConvexHull
N={p['name']:p for p in out}
for sd in('left','right'):
    sx=1 if sd=='left' else -1;b=N[sd+' scapula'];m=trimesh.Trimesh(b['v'],b['f'],process=False);n=np.asarray(m.vertex_normals);v=b['v']
    y0,y1=v[:,1].min(),v[:,1].max();rib=np.array([0,0,.06]);d=rib-v;d[:,1]=0;d/=np.linalg.norm(d,axis=1,keepdims=True)
    k=((n*d).sum(1)>.35)&(v[:,1]<y1-.040)&(v[:,2]<.075);h=N[sd+' humerus']['v'];q=h[(h[:,1]>h[:,1].max()-.040)&(h[:,1]<h[:,1].max()-.012)];q=q[(q[:,0]*sx<np.quantile(q[:,0]*sx,.35))]
    pts=np.vstack([v[k]+n[k]*.0015,v[k]+d[k]*.009,q]);c=ConvexHull(pts);w=trimesh.convex.convex_hull(pts)
    w=w.subdivide_to_size(.010);w=trimesh.Trimesh(w.vertices,w.faces);trimesh.smoothing.filter_laplacian(w,iterations=6)
    a=q.mean(0);ax=(a-v[k].mean(0));L=np.linalg.norm(ax);ax/=L;t=(w.vertices-v[k].mean(0))@ax;print(sd,'subscapularis',len(w.faces),w.extents.round(3))
    e=np.cross(ax,[0,0,1.]);out.append(dict(id='sub'+sd,name=sd+' subscapularis',g='rotator',v=np.asarray(w.vertices),f=np.asarray(w.faces),ten=np.clip((t/L-.75)/.3,0,1),uv=np.c_[(w.vertices-a)@e,t]))
pickle.dump(out,open('parts.pkl','wb'))
