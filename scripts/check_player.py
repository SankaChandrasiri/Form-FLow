"""Headless check of the 3D player: IK reach audit + contact sheet of key poses.
Usage: python3 scripts/check_player.py [exercise_id ...]
"""
import json, sys, base64, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
page_url = (root / 'dist/player.html').as_uri()
out = root / 'dist/shots'; out.mkdir(parents=True, exist_ok=True)
only = sys.argv[1:]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                          args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 360, 'height': 420})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(page_url + '?test#barbell_squat')
    pg.wait_for_function('window.FF')
    audit = pg.evaluate('FF.audit()')
    bad = [a for a in audit if a['maxErr'] > 0.03]
    print('IK audit (reach error > 3 cm):', json.dumps(bad) if bad else 'none')
    ids = only or pg.evaluate('FF.ids()')
    for i in ids:
        pg.evaluate(f'FF.load("{i}")')
        total = pg.evaluate('FF.total()')
        # sample: start, 40%, peak-ish (each key start + mid of the work segment)
        ts = [0.01, total * 0.35, total * 0.55, total * 0.8]
        for j, t in enumerate(ts):
            pg.evaluate(f'FF.frame({t})')
            data = pg.evaluate("document.getElementById('c').toDataURL('image/jpeg', 0.8)")
            (out / f'{i}_{j}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
    print('page errors:', errs or 'none')
    b.close()
