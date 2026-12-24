"""Google Play preview video (1920x1080, 30 fps, about 36 s) from real app screens: store/video/formflow-preview.mp4
Run scripts/store_pictures.py and scripts/store_account_shots.py first (they leave the app screens in /tmp/st). Music is made here, so there is no licence to clear."""
import base64, math, pathlib, subprocess, wave
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; T = pathlib.Path('/tmp/st'); OUT = ROOT / 'store/video'; OUT.mkdir(parents=True, exist_ok=True)
W, H, FPS = 1920, 1080, 30; PW, PH = 516, 926; PX, PY = 1180, 77; INK, SUB = (28, 42, 74), (58, 74, 118)
F = lambda s, w='ExtraBold': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s)
ease = lambda x: (lambda t: 1 - (1 - t) ** 3)(min(1, max(0, x)))
def grad(a, b): y = np.linspace(0, 1, H)[:, None, None]; x = np.linspace(0, 1, W)[None, :, None]; t = np.clip(y * .7 + x * .3, 0, 1); return (np.array(a) * (1 - t) + np.array(b) * t).astype(np.uint8)
BG = grad((240, 246, 255), (196, 214, 250))
def phone_base():
    im = Image.fromarray(BG).convert('RGBA'); sh = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(sh); d.rounded_rectangle((PX - 14, PY + 10, PX + PW + 14, PY + PH + 34), 64, fill=(28, 42, 74, 90)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26)))
    d = ImageDraw.Draw(im); d.rounded_rectangle((PX - 13, PY - 13, PX + PW + 13, PY + PH + 13), 62, fill=(28, 42, 74, 255)); return np.array(im.convert('RGB'))
BASE = phone_base(); m = Image.new('L', (PW, PH), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, PW - 1, PH - 1), 50, fill=255); MASK = (np.array(m)[..., None] / 255.).astype(np.float32)
scr = lambda k: np.array(Image.open(T / f'{k}.png').convert('RGB').resize((PW, PH), Image.LANCZOS))
def words(big, small):
    im = Image.new('RGBA', (1000, 520)); d = ImageDraw.Draw(im); y = 0
    for l in big.split('\n'): d.text((0, y), l, font=F(112), fill=(*INK, 255)); y += 118
    y += 26
    for l in small.split('\n'): d.text((4, y), l, font=F(40, 'Medium'), fill=(*SUB, 255)); y += 54
    return np.array(im), y
def lay(fr, a, x, y, o):
    h, w = a.shape[:2]; r = fr[y:y + h, x:x + w]; k = a[..., 3:].astype(np.float32) / 255 * o; r[:] = (r * (1 - k) + a[..., :3] * k).astype(np.uint8)
mix = lambda a, b, t: cv2.addWeighted(a, 1 - t, b, t, 0)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    def film(ex, secs, w, h):
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=PW / 390); pg.goto((ROOT / 'dist/player.html').as_uri() + f'?test#{ex}~embed~male~light~skin-f5f8fe-365fcb-ffffff'); pg.wait_for_function('window.FF', timeout=60000); tot = pg.evaluate('FF.total()'); L = []
        for i in range(int(secs * 15)): pg.evaluate(f'FF.frame({(i / 15) % tot})'); a = np.frombuffer(pg.screenshot(type='jpeg', quality=92), np.uint8); L.append(cv2.cvtColor(cv2.imdecode(a, 1), cv2.COLOR_BGR2RGB))
        pg.close(); return L
    sq, wu = film('barbell_squat', 6, 390, 440), film('hip_circles', 4.2, 390, 420); b.close()
def top(shot, clip): # where the 3D view starts in the screenshot
    h = clip.shape[0]; s = shot.astype(int); best = min(range(100, PH - 120), key=lambda y: np.abs(s[y, 20:PW - 20] - (245, 248, 254)).sum() + np.abs(s[y - 1, 20:PW - 20] - (221, 232, 253)).sum()); return best
S = {k: scr(k) for k in ('demo', 'ask1', 'ask2', 'ask3', 'plan', 'warm', 'set0', 'set', 'heat', 'today', 'signin')}; SAFE = [scr(f'safe{i:02}') for i in range(36)]; yd, yw = top(S['demo'], sq[0]), top(S['warm'], wu[0]); print('3D view tops', yd, yw)
def with3d(s, clip, y, t): a = s.copy(); c = clip[min(len(clip) - 1, int(t * 15))]; n = min(c.shape[0], PH - y); ww = min(PW, c.shape[1]); a[y:y + n, :ww] = c[:n, :ww]; return a
def steps(l, t, each): i = min(len(l) - 1, int(t / each)); f = t - i * each; return S[l[i]] if i == len(l) - 1 or f < each - .3 else mix(S[l[i]], S[l[i + 1]], ease((f - each + .3) / .3))
SC = [(6, 'See every move\non a 3D body', '241 exercises for gym, home,\nyoga and warm-up', lambda t: with3d(S['demo'], sq, yd, t)),
      (6, 'A week built\naround you', 'Your place, equipment, goal\nand sore areas', lambda t: steps(['ask1', 'ask2', 'ask3', 'plan'], t, 1.4)),
      (4, 'Warm up\nwith a guide', "Matched to the day's muscles", lambda t: with3d(S['warm'], wu, yw, t)),
      (4, 'Log a set\nwith one tap', 'The rest timer starts by itself', lambda t: S['set0'] if t < 1.5 else mix(S['set0'], S['set'], ease((t - 1.5) / .25))),
      (4.5, 'See your\nmuscle heat map', 'Know what you trained,\nand what you missed', lambda t: S['heat']),
      (4.5, 'Your training,\nsaved for you', 'With a free account.\nOr use the app without one', lambda t: S['signin'] if t < 1.7 else mix(S['signin'], SAFE[0], ease((t - 1.7) / .3)) if t < 2 else SAFE[min(35, int((t - 2) * 15))])]
body = Image.open(T / 'body.png').convert('RGBA'); grey = Image.open(ROOT / 'assets/figures/chart/male/body.webp').convert('RGBA'); hh = 980; sz = (body.width * hh // body.height, hh); BODY, GREY = np.array(body.resize(sz, Image.LANCZOS)), np.array(grey.resize(sz, Image.LANCZOS))
def logo(s):
    q = 4; im = Image.new('RGBA', (180 * q, 210 * q)); d = ImageDraw.Draw(im); k = q * 210 / 840; P = lambda x, y: ((x - 190) * k, (y - 100) * k)
    def path(pts, w, c):
        for x, y in pts: X, Y = P(x, y); r = w * k / 2; d.ellipse((X - r, Y - r, X + r, Y + r), fill=c)
    bz = lambda a, b, c, e, n=160: [tuple((1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * e[i] for i in (0, 1)) for t in np.linspace(0, 1, n)]
    path([(330, y) for y in np.linspace(850, 430, 160)] + bz((330, 430), (330, 285), (415, 200), (560, 200)) + [(x, 200) for x in np.linspace(560, 790, 100)], 140, (54, 95, 203, 255)); path(bz((512, 560), (572, 502), (624, 502), (668, 540)) + bz((668, 540), (712, 578), (764, 578), (824, 520)), 116, (234, 74, 31, 255))
    return np.array(im.resize((180, 210), Image.LANCZOS))
LOGO = logo(1); CARD, _ = words('FormFlow', 'Plan, learn and train\non a 3D muscle body'); END, _ = words('Plan. Learn.\nTrain.', 'FormFlow: 3D Workout Planner')
A, Z = 3.2, 3.6; total = A + sum(s[0] for s in SC) + Z; N = int(total * FPS)
sr = 44100; t = np.arange(int(total * sr)) / sr; mu = np.zeros_like(t); bar = 2.4
for i in range(int(total / bar) + 1):
    ch = [(261.6, 329.6, 392.0), (220.0, 261.6, 329.6), (174.6, 261.6, 349.2), (196.0, 246.9, 392.0)][i % 4]; q = t - i * bar; on = (q >= 0) & (q < bar + .6); e = np.clip(q / .5, 0, 1) * np.clip((bar + .6 - q) / .7, 0, 1)
    for f in ch: mu += on * e * (np.sin(2 * math.pi * f * t) + .35 * np.sin(4 * math.pi * f * t)) * .035
    mu += on * e * np.sin(math.pi * ch[0] * t) * .06
    for k in range(8): z = q - k * bar / 8; v = (z >= 0) & (z < .9); f = ch[[0, 1, 2, 1, 0, 2, 1, 2][k]] * 2; mu += v * np.exp(-np.clip(z, 0, 9) * 6) * np.clip(z / .006, 0, 1) * np.sin(2 * math.pi * f * t) * .075
mu *= np.clip(t / .8, 0, 1) * np.clip((total - t) / 1.6, 0, 1); mu = mu / np.abs(mu).max() * .55
with wave.open('/tmp/st/m.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mu * 32767).astype('<i2').tobytes())
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', '/tmp/st/m.wav', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', str(OUT / 'formflow-preview.mp4')], stdin=subprocess.PIPE)
def cover(tt, txt, dur, y):
    fr = BG.copy(); bx = 1010; e = ease(tt / .8); lay(fr, GREY, bx, 70, e); lay(fr, BODY, bx, 70, ease((tt - .7) / 1.1)); lay(fr, LOGO, 150, y, ease(tt / .6)); lay(fr, txt, 150, y + 240 + int(26 * (1 - ease((tt - .2) / .7))), ease((tt - .2) / .7)); return fr
ww = [words(b_, s_) for _, b_, s_, _ in SC]; prev = None
for i in range(N):
    tt = i / FPS
    if tt < A: fr = cover(tt, CARD, A, 260)
    elif tt >= total - Z: fr = cover(tt - total + Z + .6, END, Z, 190)
    else:
        q, k = tt - A, 0
        while q >= SC[k][0]: q -= SC[k][0]; k += 1
        fr = BASE.copy(); s = SC[k][3](q); pd = SC[k - 1] if k else None
        if pd and q < .35: s = mix(pd[3](pd[0] - 1 / FPS), s, ease(q / .35))
        r = fr[PY:PY + PH, PX:PX + PW]; r[:] = (r * (1 - MASK) + s * MASK).astype(np.uint8); a, h = ww[k]; o = ease((q - .1) / .5) * (1 - ease((q - SC[k][0] + .25) / .25)); lay(fr, a, 150, (H - h) // 2 + int(30 * (1 - ease((q - .1) / .6))), o)
    for c in (A, total - Z):
        if 0 <= tt - c < .4 and prev is not None: fr = mix(prev, fr, ease((tt - c + 1 / FPS) / .4))
    if not any(0 <= tt - c < .4 for c in (A, total - Z)): prev = fr
    ff.stdin.write(fr.tobytes())
ff.stdin.close(); ff.wait(); print(f'{total:.1f} s', (OUT / 'formflow-preview.mp4').stat().st_size // 1024, 'KB')
