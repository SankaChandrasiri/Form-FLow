"""female sports top, shorts-free hips, hair + ponytail, built on the figure itself"""
from pose import *
def shell(pts,c,ax0,ax1,ang,lay,pad,sig=3):
    """max radius of pts around centre c in plane (ax0,ax1), per layer"""
    G=[]
    for sel in lay:
        q=pts[sel];a=np.arctan2(q[:,ax0]-c[0],q[:,ax1]-c[1]);r=np.hypot(q[:,ax0]-c[0],q[:,ax1]-c[1]);R=[]
        for t in ang:
            d=np.abs((a-t+np.pi)%(2*np.pi)-np.pi)<.13;R.append(r[d].max() if d.any() else np.nan)
        R=np.array(R);k=np.isnan(R);R[k]=np.interp(np.flatnonzero(k),np.flatnonzero(~k),R[~k]) if k.any() else R[k];G.append(R+pad)
    from scipy.ndimage import gaussian_filter
    return gaussian_filter(np.array(G),(1.2,sig),mode=('nearest','wrap'))
def grid(V,nu,nv,wrap):
    F=[]
    for i in range(nu-1):
        for j in range(nv if wrap else nv-1):
            a,b=i*nv+j,i*nv+(j+1)%nv;c,d=a+nv,b+nv;F+=[[a,b,c],[b,d,c]]
    return np.array(F)
def mk(name,g,v,f,ten=-1.,uv=None): return dict(id=name,name=name,g=g,v=v,f=f,ten=np.full(len(v),ten),uv=np.zeros((len(v),2)) if uv is None else uv)
def outfit():
    T=np.vstack([p['v'] for p in PARTS if p['g'] in('chest','lats','serratus','obliques','upperBack','abs','lowerBack','traps')])
    T=T[np.abs(T[:,0])<.150]
    out=[];na=96;ang=np.linspace(-np.pi,np.pi,na,endpoint=False);ys=np.linspace(1.105,1.262,18);c=(0,.08)
    R=shell(T,c,0,2,ang,[np.abs(T[:,1]-y)<.014 for y in ys],.010)
    for i,y in enumerate(ys):
        for sx in(1,-1):
            d=((ang-sx*.62)/.40)**2+((y-1.172)/.036)**2;R[i]+=.034*np.exp(-d)
    # neckline: scoop front, lower at the sides under the arm
    V=[]
    for i,y in enumerate(ys):
        t=i/(len(ys)-1);top=1.262-.034*np.exp(-(ang/.30)**2)-.030*np.exp(-((np.abs(ang)-1.55)/.45)**2)-.012*np.exp(-((np.abs(ang)-np.pi)/.5)**2)
        yy=1.105+(top-1.105)*t;r=np.array([np.interp(q,ys,R[:,k]) for k,q in enumerate(yy)])
        V.append(np.c_[c[0]+r*np.sin(ang),yy,c[1]+r*np.cos(ang)])
    V=np.vstack(V);out.append(mk('sports top','cloth',V,grid(V,len(ys),na,True)[:,[0,1,2]]))
    A=np.vstack([p['v'] for p in PARTS if p['g'] in('chest','lats','upperBack','traps','neck','rearDelt','frontDelt') or 'clavicle' in p['name']])
    for sx in(1,-1):
        q=A[np.abs(A[:,0]-sx*.082)<.022];a=np.linspace(-1.62,2.0,40);cc=(.07,1.235)
        # around the shoulder in the z-y plane
        Rz=shell(q,cc,2,1,a,[q[:,1]>1.13],.005,2)[0];V=[]
        for t,r in zip(a,Rz):
            for w in np.linspace(-1,1,5): V.append([sx*(.082+.0155*w-.012*abs(np.sin(t))),cc[1]+r*np.cos(t),cc[0]+r*np.sin(t)-0*w])
        V=np.array(V);f=grid(V,40,5,False)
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
    # body parts fully covered by the top are removed, so they can never poke through it
    for p in PARTS:
        if p['g'] in('chest','serratus','lats','obliques','upperBack') or 'rib' in p['name'] or 'cartilage' in p['name']:
            v=p['v'];lo,hi=1.118,(1.225 if p['g']=='serratus' or 'abdominal' in p['name'] else 1.205);hid=(v[:,1]>lo)&(v[:,1]<hi)&(np.abs(v[:,0])<.142)
            if p['g']=='chest': hid|=(v[:,1]>lo)&(v[:,1]<1.245)&(np.abs(v[:,0])>.088)&(np.abs(v[:,0])<.142)
            if p['g']=='lats': hid&=(v[:,1]<1.18)
            p['f']=p['f'][~hid[p['f']].all(1)]
    for p in out:
        p['s']='left';v=p['v'];o=np.ones(len(v));z=0*o
        p['w']=dict(lum=o,tho=o,nek=o,hea=o) if p['g']=='hair' or p['name']=='tie' else dict(lum=sm(v[:,1],.90,1.07),tho=sm(v[:,1],1.08,1.26),nek=z,hea=z)
    return out
