"""Phone speed-test page: the player plus an exercise list and a frames-per-second readout -> .tmp/speed/index.html"""
import re, pathlib, html
root = pathlib.Path(__file__).resolve().parent.parent
h = (root / 'dist/player.html').read_text()
ids = [(a, c) for a, q, c in re.findall(r"""\{ id: '(\w+)', name: (['"])(.+?)\2,""", (root / 'src/data/exercises.ts').read_text())]
assert len(ids) == 171, len(ids)
h = h.replace('<title>FormFlow 3D</title>', '<title>FormFlow 3D speed test</title><meta name="claude:search" content="A phone speed test for the FormFlow exercise app. It plays 31 exercises on a 3D muscle figure, male or female, with target muscles in orange, and shows how many frames per second the phone manages. Pick an exercise, turn and zoom the figure, and read the speed.">')
h = h.replace('</style>', """#t{position:fixed;right:10px;bottom:84px;width:168px;background:#fff;color:#16213a;border-radius:14px;padding:10px 12px;box-shadow:0 2px 12px #16213a30;font-size:13px;line-height:1.35}
#t b{font-size:24px;display:block;line-height:1.1}#t select{width:100%;font-size:16px;margin-top:8px;padding:8px 6px;border:1px solid #c5cedb;border-radius:10px;background:#fff;color:#16213a}
#cr{position:fixed;left:10px;bottom:84px;width:150px;font-size:9px;line-height:1.3;color:#5a6b85}</style>""", 1)
box = '<div id="t"><b id="fps">…</b><span id="vd">Measuring speed</span><select id="ex" aria-label="Exercise">' + ''.join(f'<option value="{a}">{html.escape(n)}</option>' for a, n in ids) + '</select></div><div id="cr">Anatomy: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. Modified.</div>'
h = h.replace('<div id="bar">', box + '<div id="bar">', 1)
js = """<script>{const f=document.getElementById('fps'),d=document.getElementById('vd'),x=document.getElementById('ex');let n=0,t=performance.now();x.value='barbell_squat';
x.onchange=()=>window.postMessage({type:'load',id:x.value},'*');
const go=w=>{n++;if(w-t>2000){const r=Math.round(n*1000/(w-t));f.textContent=r+' fps';d.textContent=r>=50?'Smooth':r>=28?'Fine':'Too slow';n=0;t=w}requestAnimationFrame(go)};requestAnimationFrame(go)}</script>"""
k = h.rindex('</body>'); h = h[:k] + js + h[k:]
out = root / '.tmp/speed'; out.mkdir(parents=True, exist_ok=True); (out / 'index.html').write_text(h); print(len(h) // 1024, 'KB')
