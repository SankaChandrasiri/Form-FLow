"""Lists exercises in which body parts or hand weights pass through the body. python3 scripts/overlap.py [out.json] [id ...]"""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/overlap.json'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 100, 'height': 100}); pg.goto((root / 'dist/player.html').as_uri() + '?test&clean#plank'); pg.wait_for_function('window.FF', timeout=60000)
    pg.evaluate("FF.sex('%s')" % os.environ.get('SEX', 'male')); ids = sys.argv[2:] or pg.evaluate('FF.ids()'); r = {i: pg.evaluate(f"FF.overlap('{i}')") for i in ids}; b.close()
json.dump(r, open(out, 'w'))
lim = lambda k: .045 if k.startswith('thigh') and 'thigh' not in k[6:] else .03 if k.startswith(('upper', 'shin', 'foot')) else .02
n = 0
for i, l in r.items():
    bad = [f"{h['pair']} {h['depth']*100:.0f}cm@{h['t']}" for h in l if h['depth'] > lim(h['pair'])]
    if bad: n += 1; print(i, '|', ', '.join(bad[:7]))
print(n, 'of', len(r), 'to look at')
