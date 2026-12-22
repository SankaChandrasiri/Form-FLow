import numpy as np, json, base64
def export(parts,path,col,bake=True,extra=None,ao=None):
    """parts: dicts v,f,ten,uv,g ; writes one merged buffer with AO"""
    import trimesh
    V=[];F=[];C=[];T=[];U=[];o=0
    for p in parts:
        V.append(p['v']);F.append(p['f']+o);o+=len(p['v']);C.append(np.tile(col(p),(len(p['v']),1)));T.append(p['ten']);U.append(p['uv'])
    V=np.vstack(V);F=np.vstack(F);C=np.vstack(C);T=np.concatenate(T);U=np.vstack(U)
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for i in range(3): np.add.at(N,F[:,i],fn)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    if ao is not None: bake=False
    else: ao=np.ones(len(V))
    if bake:
        rng=np.random.default_rng(1);m=trimesh.Trimesh(V,F,process=False)
        from trimesh.ray.ray_pyembree import RayMeshIntersector
        R=RayMeshIntersector(m);acc=np.zeros(len(V));K=40
        for k in range(K):
            d=rng.normal(size=V.shape);d/=np.linalg.norm(d,axis=1,keepdims=True);d=N+d*.98;d/=np.linalg.norm(d,axis=1,keepdims=True)
            org=V+N*.0012
            _,ray,loc=R.intersects_id(org,d,multiple_hits=False,return_locations=True)
            w=np.zeros(len(V));w[ray]=np.exp(-np.linalg.norm(loc-org[ray],axis=1)/.05);acc+=w
        ao=1-acc/K
    b=lambda a,t:base64.b64encode(np.ascontiguousarray(a.astype(t)).tobytes()).decode()
    json.dump(dict(pos=b(V,'<f4'),nor=b(N,'<f4'),idx=b(F,'<u4'),col=b(C,'<f4'),ten=b(T,'<f4'),uv=b(U,'<f4'),ao=b(ao,'<f4'),bars=extra or []),open(path,'w'))
    print(path,len(V),len(F),'ao',ao.mean().round(2))
    return ao
