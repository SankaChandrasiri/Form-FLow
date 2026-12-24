"""Packs the web export into .tmp/artifact/{index.html,app.js,player.html} with relative paths, to publish as a claude.ai page.
Run after: npm run build:player && npx expo export --platform web --output-dir .tmp/web
"""
import pathlib, shutil
root = pathlib.Path(__file__).resolve().parent.parent
web, out = root / '.tmp/web', root / '.tmp/artifact'
shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
js = list(web.glob('_expo/static/js/web/*.js')); assert len(js) == 1, js
app = js[0].read_text()
# the pictures travel in a few pack files instead of hundreds of small ones; the diagram is made a little smaller for the web
import base64, io, json, re
from PIL import Image
packs = {}
def pic(m):
    d, i, h = m.group(1), m.group(2), m.group(3); f = web / f'assets/assets/figures/{d}/{i}.{h}.webp'; raw = f.read_bytes(); k = 'c' + d[6] if '/' in d else d[0]
    if k[0] == 'c':
        im = Image.open(f).convert('RGBA'); b = io.BytesIO(); im.resize((im.width * 7 // 10, im.height * 7 // 10), Image.LANCZOS).save(b, 'WEBP', quality=74, alpha_quality=80, method=6); raw = b.getvalue()
    packs.setdefault(k, {})[i] = base64.b64encode(raw).decode(); return f'__P("{k}","{i}")'
app, n = re.subn(r'"/assets/assets/figures/(chart/male|chart/female|male|female)/(\w+)\.(\w+)\.webp"', pic, app)
print(n, 'pictures'); assert n and '"/assets/' not in app, 'an asset path was missed'
for k, v in packs.items(): (out / f'pics-{k}.js').write_text(f'(window.__PK=window.__PK||{{}}).{k}={json.dumps(v)};')
(out / 'app.js').write_text(app); shutil.copy(web / 'player.html', out / 'player.html')
(out / 'index.html').write_text('''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>FormFlow</title>
<meta name="claude:search" content="FormFlow, an exercise app for gym, calisthenics, yoga and stretching. Plan a weekly schedule with weights, sets and intensity, tick off sets, get weight and intensity suggestions, and watch a 3D muscle figure show each of 241 exercises. See a muscle heat map, get a week planned from your equipment and goals, and follow guided warm-ups. Light, soft phone-style workout tracker and planner.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root{color-scheme:light}
html,body{height:100%;margin:0;background:#f5f8fe;color:#1c2a4a;font:16px/1.5 system-ui,-apple-system,Roboto,sans-serif}
body{overflow:hidden}
#root{display:flex;height:100%;flex:1}
#boot{margin:auto;color:#475781}
:focus-visible{outline:2px solid #ea4a1f;outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head>
<body><div id="root"><div id="boot"><svg width="92" height="107" viewBox="190 100 720 840" fill="none" stroke-linecap="round" role="img" aria-label="FormFlow"><path d="M330,850 L330,430 C330,285 415,200 560,200 L790,200" stroke="#1f4fbf" stroke-width="140"/><path d="M512,560 C572,502 624,502 668,540 C712,578 764,578 824,520" stroke="#ea4a1f" stroke-width="116"/></svg></div></div>
<script src="pics-m.js" defer></script><script src="pics-cm.js" defer></script><script src="pics-f.js" defer></script><script src="pics-cf.js" defer></script>
<script>function __P(k,i){return "data:image/webp;base64,"+window.__PK[k][i]}</script>
<script src="app.js" defer></script></body></html>
''')
fs = [f for f in out.rglob('*') if f.is_file()]; print(len(fs), 'files', sum(f.stat().st_size for f in fs) // 1024, 'KB')
