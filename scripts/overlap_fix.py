"""Works out src/anim/contact.generated.json: the smallest arm moves that stop hands, arms and weights going into the body.
Run after npm run build:player, then build again. python3 scripts/overlap_fix.py [id ...]"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; F = root / 'src/anim/contact.generated.json'; D = json.loads(F.read_text())
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 60, 'height': 60}); pg.set_default_timeout(0); pg.goto((root / 'dist/player.html').as_uri() + '?test&clean#plank'); pg.wait_for_function('window.FF')
    for sex in ('male', 'female'):
        pg.evaluate(f"FF.sex('{sex}')")
        for i in sys.argv[1:] or pg.evaluate('FF.ids()'):
            r = pg.evaluate(f"FF.fixOverlap('{i}')"); D[sex].pop(i, None)
            if r['before'] > 1 and r['d']: D[sex][i] = r['d']
            if r['after'] > 6: print(sex, i, r['before'], '->', r['after'], flush=True)
    b.close()
F.write_text(json.dumps(D, separators=(',', ':'), sort_keys=True)); print({k: len(v) for k, v in D.items()}, F.stat().st_size // 1024, 'KB')
