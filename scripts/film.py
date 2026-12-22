"""Film male + female side by side at 30 fps: python3 scripts/film.py exercise_id seconds out.mp4"""
import sys, base64, pathlib, subprocess, tempfile
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
ex, secs, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
tmp = pathlib.Path(tempfile.mkdtemp())
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pages = []
    for sex in ('male', 'female'):
        pg = b.new_page(viewport={'width': 360, 'height': 440})
        pg.goto((root / 'dist/player.html').as_uri() + f'?test#{ex}'); pg.wait_for_function('window.FF')
        pg.evaluate(f'FF.sex("{sex}")'); pg.evaluate(f'FF.load("{ex}")')
        pages.append(pg)
    n = int(secs * 30)
    for f in range(n):
        for k, pg in enumerate(pages):
            pg.evaluate('FF.step(1/30)')
            pg.screenshot(path=str(tmp / f'{k}_{f:04d}.jpg'), type='jpeg', quality=85)
    b.close()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', str(tmp / '0_%04d.jpg'), '-framerate', '30', '-i', str(tmp / '1_%04d.jpg'),
                '-filter_complex', 'hstack=inputs=2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', out], check=True)
print('wrote', out)
