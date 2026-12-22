import numpy as np,trimesh,fast_simplification,pickle
from rig import *
import trimesh.smoothing
m=trimesh.load('bp3d/assets/BodyParts3D_data/stl/FMA7163.stl',process=False);m.merge_vertices(digits_vertex=3)
m.apply_transform(np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]]));m.apply_scale(.001)
c=m.split(only_watertight=False);c=sorted(c,key=lambda q:-len(q.faces));print([(len(q.faces),q.bounds.round(2).tolist()) for q in c[:4]])
# outer shell = the component with the largest extent
m=max(c[:4],key=lambda q:np.prod(q.extents))
def crop(m,keep,n,name,g,shr):
    v=m.vertices;k=keep(v)>0;f=m.faces[k[m.faces].all(1)]
    q=trimesh.Trimesh(v,f,process=False);q.remove_unreferenced_vertices();cc=sorted(q.split(only_watertight=False),key=lambda a:-len(a.faces))[:3];q=max([a for a in cc if len(a.faces)>8000],key=lambda a:np.prod(a.extents));print([ (len(a.faces),a.extents.round(3).tolist()) for a in cc])
    a,b=fast_simplification.simplify(np.asarray(q.vertices,np.float32),np.asarray(q.faces,np.int32),target_count=n)
    q=trimesh.Trimesh(a,b,process=False);trimesh.smoothing.filter_taubin(q,iterations=6)
    v=np.asarray(q.vertices);d=keep(v);nn=np.asarray(q.vertex_normals)
    v=v-nn*(shr*(1-sm(d,0,.022)))[:,None]
    print(name,len(q.faces),v.min(0).round(3),v.max(0).round(3))
    return dict(id=name,name=name,g=g,v=v,f=np.asarray(q.faces),ten=np.full(len(v),-1.),uv=np.zeros((len(v),2)))
o=[]
o.append(crop(m,lambda v:np.where(np.abs(v[:,0])<.12,v[:,1]-(1.432-.30*(v[:,2]-.12)),-1),16000,'head','skinhead',.007))
for s in('left',):
    sx=1 if s=='left' else -1;j=J[s];ax=nz(j['wr']-j['el'])
    o.append(crop(m,lambda v:np.where((v[:,0]*sx>.2),(v-j['wr'])@ax+.022,-1),7000,s+' hand','skinhand',.006))
    o.append(crop(m,lambda v:np.where((v[:,0]*sx>0)&(v[:,1]<.2),.088-v[:,1]+.25*(v[:,2]-.07),-1),6000,s+' foot','skinfoot',.007))
for q in o[1:]:
    q2=dict(q);q2['v']=q['v']*[-1,1,1];q2['f']=q['f'][:,::-1];q2['name']=q2['id']=q['name'].replace('left','right');
    if 'hand' in q['name']: q2['v']=q2['v']+(J['right']['wr']-J['left']['wr']*[-1,1,1])
    o=o+[q2]
pickle.dump(o,open('skin.pkl','wb'))
