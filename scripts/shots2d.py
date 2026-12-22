"""2D stills: python3 scripts/shots2d.py id:view:pose:sex[:style] ...  -> dist/2d/"""
import sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'dist/2d'; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 400, 'height': 560}, device_scale_factor=2)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto((root / 'dist/player.html').as_uri() + '?test&clean#bodyweight_squat'); pg.wait_for_function('window.FF')
    for spec in sys.argv[1:]:
        i, v, w, sx, *st = spec.split(':')
        pg.evaluate(f'FF.sex("{sx}")'); pg.evaluate(f'FF.load("{i}")')
        vw = 'null' if v == 'auto' else repr(v); style = st[0] if st else 'full'
        pg.evaluate(f'FF.mode("2d", {vw}, "{style}")'); pg.evaluate(f'FF.pose("{w}")')
        pg.screenshot(path=str(out / f'{i}_{v}_{w}_{sx}.png'))
    print('errors:', errs or 'none')
    b.close()
