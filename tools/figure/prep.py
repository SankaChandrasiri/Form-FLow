"""BodyParts3D STL -> cleaned, simplified, named parts (metres, Y up, faces +Z, figure's left = +X)."""
import numpy as np, trimesh, fast_simplification, glob, os, re, pickle, sys
S='bp3d/assets/BodyParts3D_data/'
names={}
for t in glob.glob(S+'*.txt'):
    for l in open(t,encoding='utf8',errors='ignore'):
        p=[x.strip() for x in l.split('\t')]
        for a,b in zip(p[::2],p[1::2]):
            m=re.match(r'(?:FMA)?(\d+)$',a)
            if m: names.setdefault(m[1],b)
G=[ # regex, group, triangle budget
(r'(clavicular|sternocostal|abdominal) part of .* pectoralis major','chest',1600),
(r'clavicular part of .* deltoid','frontDelt',1200),(r'acromial part of .* deltoid','sideDelt',1200),(r'spinal part of .* deltoid','rearDelt',1200),
(r'descending part of .* trapezius','traps',1400),(r'(transverse|ascending) part of .* trapezius','upperBack',1200),
(r'rhomboid|infraspinatus|supraspinatus|teres (major|minor)','upperBack',800),(r'latissimus dorsi','lats',3000),
(r'biceps brachii','biceps',1100),(r'brachialis$|coracobrachialis','biceps2',700),(r'triceps brachii|anconeus','triceps',1100),
(r'brachioradialis|carpi|pronator teres|palmaris longus|digitorum superficialis|extensor digitorum$|extensor digiti minimi|pollicis longus|extensor pollicis brevis|digitorum profundus|supinator|pronator quadratus|extensor indicis','forearms',700),
(r'rectus abdominis','abs',3500),(r'external oblique','obliques',4500),(r'serratus anterior','serratus',3500),
(r'(longissimus thoracis|iliocostalis lumborum|iliocostalis thoracis|spinalis thoracis)','lowerBack',1400),
(r'gluteus (maximus|medius)','glutes',2400),(r'gluteus minimus|piriformis|quadratus femoris','glutes',700),(r'tensor fasciae','hipFlexors',900),(r'psoas major|iliacus','hipFlexors',900),
(r'rectus femoris|vastus (lateralis|medialis|intermedius)','quads',2000),
(r'biceps femoris|semitendinosus|semimembranosus','hamstrings',1500),(r'gracilis|pectineus|adductor (longus|brevis|minimus)','adductors',1200),(r'adductor magnus','adductors',2000),(r'sartorius','sartorius',1200),
(r'iliotibial tract','tendon',1500),(r'gastrocnemius|soleus','calves',1800),(r'calcaneal tendon','tendon',900),
(r'tibialis anterior|extensor digitorum longus|extensor hallucis longus|fibularis|plantaris$|popliteus|flexor (digitorum|hallucis) longus|tibialis posterior','shin',900),
(r'sternocleidomastoid|sternohyoid|omohyoid|scalenus|levator scapulae|splenius (capitis|cervicis)|semispinalis (capitis|cervicis)|longissimus capitis|sternothyroid|digastric|mylohyoid','neck',700),
(r'masseter|temporalis|frontalis|occipitalis|orbicularis|zygomaticus|buccinator|nasalis|levator (labii|anguli)|depressor|mentalis|risorius|procerus|corrugator|aponeurosis of epicranius|temporoparietalis','face',900),
(r'extensor (digitorum|hallucis) brevis|dorsal interossei|flexor digitorum brevis|pollicis brevis|digiti minimi brevis|opponens|lumbrical|flexor accessorius|hallucis brevis','handfoot',500),
(r'^external intercostal','intercostal',2600),
(r'linea alba|inguinal ligament|interosseous membrane|retinaculum','tendon',500),
(r'femur|tibia|fibula|patella|hip bone|sacrum|humerus|radius|ulna|scapula|clavicle|sternum|manubrium|xiphoid|frontal bone|parietal bone|occipital bone|temporal bone|sphenoid|ethmoid|nasal bone|maxilla|mandible|zygomatic bone|calcaneus|talus|navicular|cuneiform|cuboid|metatarsal|metacarpal|phalanx|scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate|vertebra$|atlas$|axis$|rib$|costal cartilage|eyeball|ear$|hyoid','bone',500),
(r'^skin$','skin',90000)]
parts=[]
for f in sorted(glob.glob(S+'stl/*.stl')):
    k=os.path.basename(f)[:-4].replace('FMA','')
    n=names.get(k)
    if not n: continue
    for rx,g,bud in G:
        if re.search(rx,n): break
    else: continue
    if g not in('bone','skin','face','handfoot') and 'iliotibial' not in n: bud=bud*3 # kept fine here; pack.py decides the final detail
    m=trimesh.load(f,process=False); m.merge_vertices(digits_vertex=3)
    v,fa=np.asarray(m.vertices),np.asarray(m.faces)
    if len(fa)>bud: v,fa=fast_simplification.simplify(v.astype(np.float32),fa.astype(np.int32),target_count=bud)
    parts.append(dict(id=k,name=n,g=g,v=np.asarray(v,float),f=np.asarray(fa,int)))
A=np.vstack([p['v'] for p in parts]); print('raw bounds',A.min(0),A.max(0))
pickle.dump(parts,open('raw.pkl','wb'))
print(len(parts),sum(len(p['f']) for p in parts))
for q in ['left femur','right femur','left patella','left calcaneus','left humerus','left ulna','skin','manubrium','left hip bone']:
    for p in parts:
        if p['name']==q: print(q,p['v'].min(0).round(),p['v'].max(0).round())
from collections import Counter; print(Counter(p['g'] for p in parts)); print([p['name'] for p in parts if 'phalanx' in p['name']][:60])
