"""Turns the renders of chart_render.py into the app's stacked layers: python3 chart_layers.py male=/tmp/ch/male female=/tmp/ch/female
Writes assets/figures/chart/<sex>/{body,<muscle>1,<muscle>2}.webp and pins.json (where each muscle sits, for taps)."""
import json, pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, distance_transform_edt
A = pathlib.Path(__file__).resolve().parents[2] / 'assets/figures/chart'; H, GAP = 1000, 24
pins = json.loads((A / 'pins.json').read_text()) if (A / 'pins.json').exists() else {}
for arg in sys.argv[1:]:
    sex, d = arg.split('='); d = pathlib.Path(d); out = A / sex; out.mkdir(parents=True, exist_ok=True)
    op = lambda n: Image.open(d / f'{n}.png'); body = [op(f'body{b}').convert('RGBA') for b in (0, 1)]
    bs = [x.getbbox() for x in body]; w = body[0].width; half = max(max(w / 2 - b[0], b[2] - w / 2) for b in bs) + 4; box = (int(w / 2 - half), min(b[1] for b in bs) - 4, int(w / 2 + half), max(b[3] for b in bs) + 4)
    k = H / (box[3] - box[1]); W = round((box[2] - box[0]) * k)
    def pair(two):
        s = Image.new('RGBA', (W * 2 + GAP, H), (0, 0, 0, 0))
        for n, t in enumerate(two): s.paste(t.crop(box).convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA'), (n * (W + GAP), 0))
        return s
    pair(body).save(out / 'body.webp', quality=82, alpha_quality=88, method=6); col = {r: [op(f'{n}{b}').convert('RGBA') for b in (0, 1)] for r, n in ((1, 'main'), (2, 'help'))}; P = {}
    for f in sorted(d.glob('mask_*0.png')):
        m = f.stem[5:-1]; mk = [np.asarray(op(f'mask_{m}{b}').convert('RGB'))[..., 0].astype(float) / 255 for b in (0, 1)]; best = 0
        for r in (1, 2):
            two = []
            for b in (0, 1): a = np.asarray(col[r][b]).copy(); a[..., 3] = a[..., 3] * mk[b]; two.append(Image.fromarray(a))
            pair(two).save(out / f'{m}{r}.webp', quality=72, alpha_quality=80, method=6)
        for b in (0, 1):
            on = mk[b][box[1]:box[3], box[0]:box[2]] > .5; h, v = on.shape; on[:, :v // 2] = False; on = binary_closing(on, iterations=2); n = int(on.sum())
            if n > best: best = n; D = distance_transform_edt(on); y, x = np.unravel_index(D.argmax(), D.shape); P[m] = [b, round(x / v, 4), round(y / h, 4)]
    P['_'] = [round(W / (W * 2 + GAP), 4), round((W * 2 + GAP) / H, 4), 0]; pins[sex] = P; print(sex, len(P), W, H)
(A / 'pins.json').write_text(json.dumps(pins))
