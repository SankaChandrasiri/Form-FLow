"""Contact sheet of exercises in 3D: python3 scripts/sheet3d.py out.png sex cols id:frac[:view] ..."""
import sys, base64, io, pathlib
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out, sex, cols, specs = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4:]
W, H = 400, 440
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:600]) if m.type == 'error' else None)
    pg.goto((root / 'dist/player.html').as_uri() + '?test&clean#bodyweight_squat'); pg.wait_for_function('window.FF', timeout=60000)
    pg.evaluate(f'FF.sex("{sex}")')
    if specs == ['all']: specs = [f'{i}:{f}' for i in pg.evaluate('FF.ids()') for f in ('start', 'finish')]
    s = Image.new('RGB', (W * cols, H * -(-len(specs) // cols)), 'white'); d = ImageDraw.Draw(s)
    for n, sp in enumerate(specs):
        i, f, *v = sp.split(':')
        pg.evaluate(f'FF.load("{i}")')
        if v: pg.evaluate(f'FF.view("{v[0]}")')
        pg.evaluate(f'FF.pose("{f}")' if f in ('start', 'finish') else f'FF.frame(FF.total()*{f})')
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate("document.getElementById('c').toDataURL('image/jpeg',.9)").split(',')[1])))
        s.paste(im.resize((W, H)), (n % cols * W, n // cols * H)); d.text((n % cols * W + 6, n // cols * H + 6), sp, fill='black')
    print('errors:', errs[:3] or 'none'); s.save(out); b.close()
