"""Render large still frames: python3 scripts/hero.py id:view:pose ..."""
import sys, base64, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'dist/hero'; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 420, 'height': 520}, device_scale_factor=1.5)
    pg.goto((root / 'dist/player.html').as_uri() + '?test&clean#barbell_squat'); pg.wait_for_function('window.FF')
    for spec in sys.argv[1:]:
        i, v, w, *sx = spec.split(':')
        pg.evaluate(f'FF.sex("{sx[0] if sx else "male"}")')
        pg.evaluate(f'FF.load("{i}")'); pg.evaluate('FF.mode("3d")'); pg.evaluate(f'FF.view("{v}")'); pg.evaluate(f'FF.pose("{w}")')
        pg.screenshot(path=str(out / f'{i}_{v}_{w}_{sx[0] if sx else "male"}.png'))
    b.close()
