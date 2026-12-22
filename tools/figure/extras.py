"""female sports top, shorts-free hips, hair + ponytail, built on the figure itself"""
from pose import *
def shell(pts,c,ax0,ax1,ang,lay,pad,sig=3,win=.13):
    """max radius of pts around centre c in plane (ax0,ax1), per layer"""
    G=[]
    for sel in lay:
        q=pts[sel];a=np.arctan2(q[:,ax0]-c[0],q[:,ax1]-c[1]);r=np.hypot(q[:,ax0]-c[0],q[:,ax1]-c[1]);R=[]
        for t in ang:
            d=np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<win;R.append(r[d].max() if d.any() else np.nan)
        R=np.array(R);k=np.isnan(R);R[k]=np.interp(np.flatnonzero(k),np.flatnonzero(~k),R[~k]) if k.any() else R[k];G.append(R+pad)
    from scipy.ndimage import gaussian_filter
    G=np.array(G);return np.maximum(gaussian_filter(G,(1.2,sig),mode=('nearest','wrap')),gaussian_filter(G,(.6,1),mode=('nearest','wrap'))-pad*.35)
def grid(V,nu,nv,wrap):
    F=[]
    for i in range(nu-1):
        for j in range(nv if wrap else nv-1):
            a,b=i*nv+j,i*nv+(j+1)%nv;c,d=a+nv,b+nv;F+=[[a,b,c],[b,d,c]]
    return np.array(F)
def mk(name,g,v,f,ten=-1.,uv=None): return dict(id=name,name=name,g=g,v=v,f=f,ten=np.full(len(v),ten),uv=np.zeros((len(v),2)) if uv is None else uv)
TOP=lambda a:1.256-.030*np.exp(-(a/.28)**2)-.044*sm(np.abs(a),.62,1.05)*(1-sm(np.abs(a),2.15,2.6))-.012*np.exp(-((np.abs(a)-np.pi)/.35)**2)
def outfit():
    T=np.vstack([p['v'] for p in PARTS if p['g'] in('chest','lats','serratus','obliques','upperBack','abs','lowerBack','traps')])
    T=T[(np.abs(T[:,0])<.150)|((T[:,1]<1.222)&(np.abs(T[:,0])<.185))]
    out=[];na=96;ang=np.linspace(-np.pi,np.pi,na,endpoint=False);ys=np.linspace(1.105,1.262,18);c=(0,.08)
    R=shell(T,c,0,2,ang,[np.abs(T[:,1]-y)<.014 for y in ys],.010)
    for i,y in enumerate(ys):
        for sx in(1,-1):
            d=((ang-sx*.62)/.40)**2+((y-1.172)/.036)**2;R[i]+=.034*np.exp(-d)
    # neckline: scoop front, lower at the sides under the arm
    V=[]
    for i,y in enumerate(ys):
        t=i/(len(ys)-1);top=TOP(ang)
        yy=1.105+(top-1.105)*t;r=np.array([np.interp(q,ys,R[:,k]) for k,q in enumerate(yy)])
        V.append(np.c_[c[0]+r*np.sin(ang),yy,c[1]+r*np.cos(ang)])
    V=np.vstack(V);out.append(mk('sports top','cloth',V,grid(V,len(ys),na,True)[:,[0,1,2]]))
    A=np.vstack([p['v'] for p in PARTS if p['g'] in('chest','lats','upperBack','traps','neck','rearDelt','frontDelt') or 'clavicle' in p['name']])
    for sx in(1,-1):
        q=A[np.abs(A[:,0]-sx*.072)<.017];a=np.linspace(-1.62,2.0,60);cc=(.07,1.235)
        # around the shoulder in the z-y plane
        Rz=shell(q,cc,2,1,a,[q[:,1]>1.13],.0085,1.5,.09)[0];V=[]
        for t,r in zip(a,Rz):
            for w in np.linspace(-1,1,5): x,y,z=sx*(.072+.0125*w-.006*abs(np.sin(t))),cc[1]+r*np.cos(t),cc[0]+r*np.sin(t);y0=TOP(np.arctan2(x,z-.08));k=1-.016*sm(y0-y,-.004,.012)/max(r,.02);V.append([x,cc[1]+(y-cc[1])*k,cc[0]+(z-cc[0])*k])
        V=np.array(V);f=grid(V,60,5,False)
        tn=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);mid=V[f].mean(1)-np.array([0,cc[1],cc[0]]);mid[:,0]=0
        if (tn*mid).sum()<0: f=f[:,::-1]
        out.append(mk('strap','cloth',V,f))
    h=[p for p in PARTS if p['g']=='skinhead'][0];m=trimesh.Trimesh(h['v'],h['f'],process=False);n=np.asarray(m.vertex_normals);v=h['v']
    c=np.array([0,1.555,.095]);d=v-c;line=(v[:,1]-1.592)+.55*(.135-v[:,2])*1.0;line=np.where(v[:,2]<.075,v[:,1]-1.468,line)
    k=line>-.02;hv=v+n*(-.006+.0145*sm(line,-.010,.016))[:,None];hf=h['f'][k[h['f']].any(1)]
    b=np.array([0,1.592,.004]);dd=v-b;th=np.arctan2(dd[:,0],dd[:,1]);out.append(mk('hair','hair',hv,hf,.0,np.c_[th*.08,np.linalg.norm(dd,axis=1)]))
    # ponytail
    pts=np.array([[0,1.592,.008],[0,1.603,-.026],[0,1.582,-.058],[0,1.53,-.074],[0,1.465,-.072],[0,1.405,-.060],[0,1.365,-.052]]);from scipy.interpolate import CubicSpline
    cs=CubicSpline(np.linspace(0,1,len(pts)),pts);t=np.linspace(0,1,40);C=cs(t);D=cs(t,1);V=[];U=[];nr=28
    rad=np.interp(t,[0,.08,.3,.6,.85,1],[.013,.016,.027,.026,.016,.002])
    for i in range(40):
        z=nz(D[i]);x=np.array([1.,0,0]);y2=np.cross(z,x)
        for j in range(nr):
            a=2*np.pi*j/nr;q=rad[i]*(1+.09*np.sin(a*5+3*t[i])+.06*np.sin(a*9-4*t[i]));V.append(C[i]+q*(x*np.cos(a)+y2*np.sin(a)));U.append([a*.022,t[i]*.3])
    V=np.array(V);out.append(mk('ponytail','hair',V,grid(V,40,nr,True)[:,::-1],0.,np.array(U)))
    a=np.linspace(0,2*np.pi,24,endpoint=False);V=[]
    for u in np.linspace(0,2*np.pi,8,endpoint=False): V+= [[(.0165+.005*np.cos(u))*np.cos(q),1.598+.005*np.sin(u)*.4+(.0165+.005*np.cos(u))*np.sin(q)*.9,-.004+.006*np.sin(u)] for q in a]
    V=np.array(V);f=grid(np.vstack([V,V[:24]]),9,24,True)%len(V);out.append(mk('tie','cloth',V,f))
    # body parts well inside the top are removed, so they can never poke through it
    top=out[0];tm=trimesh.Trimesh(top['v'],np.vstack([top['f'],top['f'][:,::-1]]),process=False)
    for p in PARTS:
        if p['g'] in('chest','serratus','lats','obliques','upperBack','abs','lowerBack') or 'rib' in p['name'] or 'cartilage' in p['name']:
            v=p['v'];d=v-np.array([0,0,.08]);a=np.arctan2(d[:,0],d[:,2]);hid=(v[:,1]>1.118)&(v[:,1]<TOP(a)-.018)&(np.abs(v[:,0])<.19)
            if hid.any():
                q=np.c_[d[:,0],0*a,d[:,2]];q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9;hid&=tm.ray.intersects_any(v+q*.001,q)
            if 'sh' in p['w']: hid&=p['w']['sh']<.10
            p['f']=p['f'][~hid[p['f']].all(1)]
    # cloth moves with the muscle under it: weights copied from the nearest body points, then smoothed
    KS=('stw','sh','scap','hea','nek','tho','lum');src=[p for p in PARTS if p['g'] in('chest','lats','upperBack','traps','serratus','obliques','abs') or 'clavicle' in p['name']]
    SV=np.vstack([p['v'] for p in src]);SW=np.vstack([np.stack([np.broadcast_to(p['w'].get(k,0.),len(p['v'])) for k in KS],1) for p in src]);SD=np.concatenate([np.where(p['v'][:,0]>0,1,-1) for p in src]);full=[]
    for p in out:
        v=p['v'];f=p['f']
        if p['g']=='hair' or p['name']=='tie':
            o=np.ones(len(v));p['s']='left';p['w']=dict(lum=o,tho=o,nek=o,hea=o);full.append(p);continue
        fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);nn=np.zeros_like(v);[np.add.at(nn,f[:,i],fn) for i in range(3)];nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
        W8=np.zeros((len(v),len(KS)))
        for sd in(1,-1):
            m=v[:,0]*sd>=0;kk=SD==sd;d,i=cKDTree(SV[kk]).query(v[m],12);g=np.exp(-(d/.02)**2)+1e-6;W8[m]=(SW[kk][i]*g[...,None]).sum(1)/g.sum(1)[:,None]
        from scipy.sparse import coo_matrix
        e=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0);B=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(v),)*2).tocsr();dg=np.asarray(B.sum(1)).ravel()
        for _ in range(10 if p['name']!='strap' else 4): W8=.5*W8+.5*(B@W8)/dg[:,None]
        W8[:,:3]*=sm(np.abs(v[:,0]),.0,.05)[:,None]
        if p['name']!='strap': W8[:,:2]*=.5;W8[:,2]*=.45*sm(v[:,1],1.14,1.24)
        c=v[f].mean(1)[:,0]
        for sd,nm in((1,'left'),(-1,'right')):
            k=c*sd>0
            if k.any(): full.append(dict(p,f=f[k],s=nm,nn=nn,w={a:W8[:,i].copy() for i,a in enumerate(KS)}))
    return full
