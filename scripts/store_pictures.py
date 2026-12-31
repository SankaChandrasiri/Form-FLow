"""Google Play pictures from the real app: phone (1080x1920) and tablet (1440x2560) screenshots and the feature graphic (1024x500).
Serve .tmp/artifact on :8766 first. The app screens are also kept in /tmp/st for scripts/store_video.py."""
import base64, datetime, io, json, pathlib, shutil, time
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; R = ROOT / 'store'; T = pathlib.Path('/tmp/st'); T.mkdir(exist_ok=True)
for d in ('screenshots', 'phone-screenshots', 'tablet-screenshots'): shutil.rmtree(R / d, ignore_errors=True)
for d in ('phone-screenshots', 'tablet-screenshots'): (R / d).mkdir(parents=True)
b64 = lambda p: 'data:image/png;base64,' + base64.b64encode(p.read_bytes()).decode()
LOGO = '<svg width="{w}" viewBox="190 100 720 840" fill="none" stroke-linecap="round"><path d="M330,850 L330,430 C330,285 415,200 560,200 L790,200" stroke="{c}" stroke-width="140"/><path d="M512,560 C572,502 624,502 668,540 C712,578 764,578 824,520" stroke="#ea4a1f" stroke-width="116"/></svg>'
CAP = [('demo', 'See every move<br>on a 3D body'), ('heat', 'Your muscle<br>heat map'), ('plan', 'A week built<br>around you'), ('muscles', 'Know which<br>muscles work'), ('set', 'Log a set<br>with one tap'), ('warm', 'Warm up<br>with a guide'), ('library', '241 exercises<br>in 3D'), ('today', 'Your workout,<br>ready to start')]
t = datetime.date.today(); wd = t.weekday(); n = [0]
def uid(): n[0] += 1; return 'abcdefg' + str(n[0] % 10) + '0mj' + format(100000 + n[0], 'd')
DAY = {0: [('barbell_squat', 4, 8, 60), ('bench_press', 4, 8, 50), ('seated_cable_row', 3, 10, 40), ('biceps_curl', 3, 10, 12)], 1: [('deadlift', 4, 6, 80), ('dumbbell_shoulder_press', 3, 10, 16), ('lat_pulldown', 4, 10, 45), ('cable_crunch', 3, 12, 25)], 2: [('bulgarian_split_squat', 3, 10, 14), ('incline_dumbbell_press', 3, 10, 18), ('dumbbell_rdl', 3, 10, 20), ('lateral_raise', 3, 12, 7)]}
days = [wd, (wd + 2) % 7, (wd + 5) % 7]; plan = [dict(id=uid(), exerciseId=e, day=d, sets=s, reps=r, weightKg=w) for i, d in enumerate(days) for e, s, r, w in DAY[i]]
logs = [dict(id=uid(), exerciseId=e, date=(t - datetime.timedelta(days=a)).isoformat(), sets=[dict(weightKg=w - 2.5 * (k // 3), reps=r, rpe=7, done=True)] * s, target=dict(reps=r, weightKg=w)) for k, (a, i) in enumerate(((1, 2), (3, 1), (5, 0), (8, 2), (10, 1), (12, 0), (15, 2), (17, 1), (19, 0))) for e, s, r, w in DAY[i]]
state = json.dumps(dict(onboarded=True, profile=dict(name='', bodyweightKg=72, level='intermediate', age=30, figure='male'), plan=plan, logs=logs))
def tour(b, w, h, scale, pre):
    pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale).new_page(); pg.add_init_script(f"if(top===window&&!localStorage.getItem('formflow:v1'))localStorage.setItem('formflow:seen','{{\"intro\":true}}'),localStorage.setItem('formflow:v1',{json.dumps(state)})")
    shot = lambda k, s=.9: (time.sleep(s), pg.screenshot(path=T / f'{pre}{k}.png')); tab = lambda x: pg.get_by_role('tab', name=x).click()
    pg.goto('http://localhost:8766/'); pg.get_by_text('Start workout').wait_for(); shot('today', 1.5)
    pg.get_by_label('Barbell back squat, open 3D demo').click(); time.sleep(5); pg.frames[-1].evaluate("document.getElementById('pEnd').click()"); shot('demo', 4)
    pg.evaluate("()=>{let e=[...document.querySelectorAll('div')].filter(d=>d.children.length===0&&d.textContent==='Muscles worked').pop();const t=e.getBoundingClientRect().top;while(e&&!(e.scrollHeight>e.clientHeight+50&&getComputedStyle(e).overflowY!=='visible'))e=e.parentElement;e.scrollTop+=t-34}"); shot('muscles')
    tab('Progress'); shot('heat', 1.5); tab('Exercises'); shot('library', 1.5)
    tab('Today'); pg.get_by_text('Start workout').click(); shot('warmlist'); pg.get_by_text('Start warm-up').click(); time.sleep(5); pg.get_by_text('Next:').click(); time.sleep(.6); pg.get_by_text('Next:').click(); shot('warm', 5); pg.get_by_text('Skip warm-up').click(); shot('set0'); pg.get_by_text('Set 1 done').click(); shot('set', 1.6); pg.get_by_text('‹ Today').click()
    tab('Schedule'); pg.get_by_text('Make a new plan').click(); shot('ask1'); pg.get_by_text('Next', exact=True).click(); shot('ask2'); pg.get_by_text('Next', exact=True).click(); shot('ask3'); pg.get_by_text('Build my week').click(); shot('plan', 1.5); pg.close()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    tour(b, 390, 700, 2.5, ''); tour(b, 600, 930, 2.1, 'tab-')
    for pre, W, H, d, fs, top, x, w in (('', 1080, 1920, 'phone-screenshots', 112, 74, 80, 920), ('tab-', 1440, 2560, 'tablet-screenshots', 138, 100, 100, 1240)):
        q = b.new_page(viewport={'width': W, 'height': H})
        for i, (k, tx) in enumerate(CAP[:8] if not pre else CAP[:6], 1):
            q.set_content(f'''<style>*{{margin:0}}body{{width:{W}px;height:{H}px;overflow:hidden;background:linear-gradient(#eaf1ff,#cfdefb);font-family:Inter}}h1{{font-size:{fs}px;line-height:1.02;letter-spacing:-{fs // 22}px;font-weight:800;color:#1c2a4a;padding:{top}px {x}px 0}}img{{position:absolute;left:{x}px;top:{top + int(fs * 2.66)}px;width:{w}px;border-radius:52px 52px 0 0;box-shadow:0 10px 60px #0e1c4233}}</style><h1>{tx}</h1><img src="{b64(T / (pre + k + '.png'))}">'''); q.wait_for_timeout(300)
            q.screenshot(path=T / 'o.png'); Image.open(T / 'o.png').convert('RGB').save(R / f'{d}/{i}-{k}.png')
    A = ROOT / 'assets/figures/chart/male'; m = Image.open(A / 'body.webp').convert('RGBA')
    for l in ('forearms2', 'biceps2', 'traps2', 'calves2', 'quads1', 'chest1', 'abs1', 'glutes1', 'hamstrings1', 'lats1', 'upperBack2', 'lowerBack2'): m.alpha_composite(Image.open(A / f'{l}.webp').convert('RGBA'))
    m.save(T / 'body.png'); g = b.new_page(viewport={'width': 1024, 'height': 500})
    g.set_content(f'''<style>*{{margin:0}}body{{width:1024px;height:500px;overflow:hidden;background:radial-gradient(circle at 74% 42%,#f1f6ff 0,#c9dafb 52%,#a9c0f0 100%);font-family:Inter;color:#1c2a4a;position:relative}}.a{{position:absolute;left:64px;top:96px}}h1{{font-size:88px;letter-spacing:-4px;font-weight:800;line-height:1;margin-top:18px}}p{{font-size:32px;font-weight:600;color:#3a4a76;margin-top:16px;line-height:1.25}}img{{position:absolute;right:18px;top:24px;height:610px}}</style><div class="a">{LOGO.format(w=92, c='#365fcb')}<h1>FormFlow</h1><p>Plan, learn and train<br>on a 3D muscle body</p></div><img src="{b64(T / 'body.png')}">'''); g.wait_for_timeout(300)
    g.screenshot(path=T / 'f.png'); Image.open(T / 'f.png').convert('RGB').save(R / 'feature-graphic.png'); b.close()
P, Q = sorted((R / 'phone-screenshots').glob('*.png')), sorted((R / 'tablet-screenshots').glob('*.png')); s = Image.new('RGB', (8 * 260 + 10, 460 + 480 + 420), 'white')
for i, f in enumerate(P): s.paste(Image.open(f).resize((250, 444)), (10 + i * 260, 10))
for i, f in enumerate(Q): s.paste(Image.open(f).resize((250, 444)), (10 + i * 260, 470))
s.paste(Image.open(R / 'feature-graphic.png').resize((819, 400)), (10, 940)); s.save(T / 'all.png')
for f in [*P, *Q, R / 'feature-graphic.png', R / 'google-play-icon-512.png']: i = Image.open(f); print(f.name, i.size, i.mode, f.stat().st_size // 1024, 'KB')
