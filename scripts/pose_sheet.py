"""Contact sheet of start and finish poses. python3 scripts/pose_sheet.py out.png id id ... (id@az to look from another side)"""
import base64, io, json, pathlib, sys
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; out, ids = sys.argv[1], sys.argv[2:]
W, H, N = 230, 230, 4
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 300, 'height': 300}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto((root / 'dist/player.html').as_uri() + '?test&clean#biceps_curl'); pg.wait_for_function('window.FF')
    S = Image.new('RGB', (N * W * 2, -(-len(ids) // N) * (H + 14)), 'white'); d = ImageDraw.Draw(S)
    for i, e in enumerate(ids):
        e, _, v = e.partition('@'); x, y = i % N * W * 2, i // N * (H + 14)
        try: pg.evaluate(f"FF.load('{e}')")
        except Exception as x2: print(e, str(x2)[:90]); continue
        if v: pg.evaluate(f"FF.view('{v}')")
        for k, w in enumerate(('start', 'finish')):
            pg.evaluate(f"FF.pose('{w}')"); er = pg.evaluate('FF.player.lastErr')
            S.paste(Image.open(io.BytesIO(base64.b64decode(pg.evaluate("document.getElementById('c').toDataURL('image/jpeg',.85)").split(',')[1]))).resize((W, H)), (x + k * W, y))
        d.text((x + 6, y + H), e + (f'  short {er*100:.0f}cm' if er > .02 else ''), fill='black'); d.rectangle((x, y, x + 2 * W - 1, y + H + 13), outline='#ccc')
    S.save(out); print('errors:', errs[:3] or 'none'); b.close()
