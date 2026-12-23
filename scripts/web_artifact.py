"""Packs the web export into .tmp/artifact/{index.html,app.js,player.html} with relative paths, to publish as a claude.ai page.
Run after: npm run build:player && npx expo export --platform web --output-dir .tmp/web
"""
import pathlib, shutil
root = pathlib.Path(__file__).resolve().parent.parent
web, out = root / '.tmp/web', root / '.tmp/artifact'
shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
js = list(web.glob('_expo/static/js/web/*.js')); assert len(js) == 1, js
app = js[0].read_text(); assert '"/assets/' in app; (out / 'app.js').write_text(app.replace('"/assets/', '"assets/'))  # paths relative to the page
shutil.copytree(web / 'assets', out / 'assets'); shutil.copy(web / 'player.html', out / 'player.html')
(out / 'index.html').write_text('''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>FormFlow</title>
<meta name="claude:search" content="FormFlow, an exercise app for gym, calisthenics, yoga and stretching. Plan a weekly schedule with weights, sets and intensity, tick off sets, get weight and intensity suggestions, and watch a 3D muscle figure show each of 31 exercises. Dark phone-style workout tracker and planner.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root{color-scheme:dark}
html,body{height:100%;margin:0;background:#0f141c;color:#e8edf4;font:16px/1.5 system-ui,-apple-system,Roboto,sans-serif}
body{overflow:hidden}
#root{display:flex;height:100%;flex:1}
#boot{margin:auto;color:#93a2b6}
:focus-visible{outline:2px solid #3fb59c;outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head>
<body><div id="root"><p id="boot">Loading FormFlow…</p></div>
<script src="app.js"></script></body></html>
''')
fs = [f for f in out.rglob('*') if f.is_file()]; print(len(fs), 'files', sum(f.stat().st_size for f in fs) // 1024, 'KB')
