"""Draws the app's still pictures from the figure: front/back muscle charts (ink style) and one 3D pose per exercise.
Run after npm run build:player. Writes assets/figures/** and src/data/figures.generated.ts"""
import base64, io, json, pathlib, sys
import numpy as np
from scipy.ndimage import binary_closing, distance_transform_edt
from PIL import Image
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; A = root / 'assets/figures'
grab = lambda pg: Image.open(io.BytesIO(base64.b64decode(pg.evaluate("document.getElementById('c').toDataURL('image/png')").split(',')[1]))).convert('RGBA')
only = sys.argv[1:]
POSE = {'deadlift': "FF.pose('start')", 'mountain_climber': 'FF.frame(FF.total()*.4)', 'burpee': 'FF.frame(FF.total()*.95)'}  # clearer than the finish position
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 700, 'height': 1200}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    url = (root / 'dist/player.html').as_uri() + '?test&clean&cut#bodyweight_squat'
    pg.goto(url); pg.wait_for_function('window.FF', timeout=60000); pg.evaluate('FF.cut()')
    ids = pg.evaluate('FF.ids()')
    mus = pg.evaluate('FF.muscles()'); pins = {}
    MUSCLES = sorted({m for v in mus.values() for q in v.split('|') for m in q.split(',') if m}); HC = 900
    # one grey body per sex, plus a see-through layer for every muscle as main (1) and helping (2) muscle: the app stacks them
    for sex in ('male', 'female') if not only or only == ['charts'] else ():
        d = A / 'chart' / sex; d.mkdir(parents=True, exist_ok=True); pg.evaluate(f'FF.sex("{sex}")'); base = []; best = {}; layer = {}
        for back in ('false', 'true'): pg.evaluate(f'FF.chart("{ids[0]}",{back});FF.one("")'); base.append(grab(pg))
        w = base[0].width; bs = [t.getbbox() for t in base]; half = max(max(abs(x - w / 2) for x in (q[0], q[2])) for q in bs) + 4
        box = (int(w / 2 - half), min(q[1] for q in bs) - 4, int(w / 2 + half), max(q[3] for q in bs) + 4); base = [t.crop(box) for t in base]
        k = HC / base[0].height; W = round(base[0].width * k); GAP = 40
        def pair(two):
            s = Image.new('RGBA', (W * 2 + GAP, HC), (0, 0, 0, 0))
            for n, t in enumerate(two): s.paste(t.convert('RGBa').resize((W, HC), Image.LANCZOS).convert('RGBA'), (n * (W + GAP), 0))
            return s
        pair(base).save(d / 'body.webp', quality=80, alpha_quality=85, method=6)
        for n, back in enumerate(('false', 'true')):
            pg.evaluate(f'FF.chart("{ids[0]}",{back})'); bn = np.asarray(base[n].convert('RGB'), int)
            for m in MUSCLES:
                for role in (2, 1):
                    pg.evaluate(f'FF.one("{m}",{role})'); im = grab(pg).crop(box); a = np.asarray(im).copy(); diff = np.abs(a[..., :3].astype(int) - bn).sum(2)
                    a[..., 3] = np.minimum(a[..., 3], np.clip(diff * 12, 0, 255)); layer[m, role, n] = Image.fromarray(a)
                    if role == 2: # where the muscle sits: the point deepest inside its visible patch, for the numbered pins
                        on = diff > 60; H, V = on.shape; on[:, :V // 2] = False; on = binary_closing(on, iterations=2); area = int(on.sum())
                        if area > best.get(m, (0,))[0]:
                            D = distance_transform_edt(on); y, x = np.unravel_index(D.argmax(), D.shape); best[m] = (area, n, round(x / V, 4), round(y / H, 4))
        for m in MUSCLES:
            for role in (2, 1): pair([layer[m, role, 0], layer[m, role, 1]]).save(d / f'{m}{3 - role}.webp', quality=76, alpha_quality=80, method=6)
        pins[sex] = {m: list(v[1:]) for m, v in best.items()}; pins[sex]['_'] = [round(W / (W * 2 + GAP), 4), round((W * 2 + GAP) / HC, 4), 0]
    if pins: (A / 'chart/pins.json').write_text(json.dumps(pins))
    if only == ['charts']: only = ['bodyweight_squat']
    pg.set_viewport_size({'width': 640, 'height': 640})
    for sex in ('male', 'female'):
        (A / sex).mkdir(parents=True, exist_ok=True)
        pg.goto('about:blank'); pg.goto(url); pg.wait_for_function('window.FF', timeout=60000); pg.evaluate(f'FF.cut();FF.sex("{sex}")')
        for i in only or ids:
            pg.evaluate(f'FF.load("{i}");' + POSE.get(i, "FF.pose('finish')")); im = grab(pg)
            q = im.getchannel('A').point(lambda a: 255 if a > 150 else 0).getbbox(); m = max(q[2] - q[0], q[3] - q[1]) * 1.06; cx, cy = (q[0] + q[2]) / 2, (q[1] + q[3]) / 2
            im.crop(tuple(int(v) for v in (cx - m / 2, cy - m / 2, cx + m / 2, cy + m / 2))).resize((224, 224), Image.LANCZOS).save(A / f'{sex}/{i}.webp', quality=72, alpha_quality=80, method=6)
    print('errors:', errs[:3] or 'none'); b.close()
pins = json.loads((A / 'chart/pins.json').read_text())
line = lambda d: '\n'.join(f"  {i}: require('../../assets/figures/{d}/{i}.webp')," for i in ids)
lay = lambda x: '\n'.join(f"  {f.stem}: require('../../assets/figures/chart/{x}/{f.name}')," for f in sorted((A / 'chart' / x).glob('*.webp')))
(root / 'src/data/figures.generated.ts').write_text(f"""// AUTO-GENERATED by scripts/figure_images.py
/* eslint-disable */
type Pics = Record<string, number>; type BySex<T> = Record<'male' | 'female', T>;
/** muscle: [0 front or 1 back, x on the right half, y], as fractions of one figure; _: [width of one figure, shape of the picture] */
export const PINS: BySex<Record<string, number[]>> = {json.dumps(pins)};
/** body = the grey figures; <muscle>1 = its layer as a main muscle, <muscle>2 = as a helping muscle */
export const CHART: BySex<Pics> = {{
 male: {{
{lay('male')}
 }},
 female: {{
{lay('female')}
 }},
}};
export const POSE: BySex<Pics> = {{
 male: {{
{line('male')}
 }},
 female: {{
{line('female')}
 }},
}};
""")
