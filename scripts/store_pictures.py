"""Google Play pictures from the real app: store/screenshots/*.png (1080x1920) and store/feature-graphic.png (1024x500). Serve .tmp/artifact on :8766 first."""
import pathlib, base64, io
src = (pathlib.Path(__file__).parent / 'theme_shots.py').read_text(); exec(src[:src.index('with sync_playwright()')])
R = pathlib.Path(__file__).resolve().parent.parent / 'store'; (R / 'screenshots').mkdir(parents=True, exist_ok=True); T = pathlib.Path('/tmp/st'); T.mkdir(exist_ok=True)
b64 = lambda p: 'data:image/png;base64,' + base64.b64encode(p.read_bytes()).decode()
LOGO = '<svg width="{w}" viewBox="190 100 720 840" fill="none" stroke-linecap="round"><path d="M330,850 L330,430 C330,285 415,200 560,200 L790,200" stroke="#1f4fbf" stroke-width="140"/><path d="M512,560 C572,502 624,502 668,540 C712,578 764,578 824,520" stroke="#ea4a1f" stroke-width="116"/></svg>'
CAP = [('demo', 'See every move<br>on a 3D body'), ('set', 'Log a set<br>with one tap'), ('muscles', 'Know which<br>muscles work'), ('today', 'Your workout,<br>ready to start'), ('week', 'Plan your<br>whole week'), ('progress', 'Watch your<br>strength grow')]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 390, 'height': 700}, device_scale_factor=2.5).new_page()
    pg.add_init_script(f"if(top===window&&!localStorage.getItem('formflow:v1'))localStorage.setItem('formflow:v1',{json.dumps(state)})")
    shot = lambda k: (time.sleep(.8), pg.screenshot(path=T / f'{k}.png'))
    tab = lambda t: pg.get_by_role('tab', name=t).click()
    pg.goto('http://localhost:8766/'); pg.get_by_text('Start workout').wait_for(); shot('today')
    pg.get_by_label('Barbell back squat, open 3D demo').click(); time.sleep(4); pg.frames[-1].locator('#pEnd').click(); time.sleep(4); shot('demo')
    pg.evaluate("()=>{let e=[...document.querySelectorAll('div')].filter(d=>d.children.length===0&&d.textContent==='Muscles worked').pop();const t=e.getBoundingClientRect().top;while(e&&!(e.scrollHeight>e.clientHeight+50&&getComputedStyle(e).overflowY!=='visible'))e=e.parentElement;e.scrollTop+=t-34}"); shot('muscles')
    tab('Schedule'); time.sleep(.5); pg.mouse.move(195, 400); pg.mouse.wheel(0, 556); shot('week'); tab('Progress'); shot('progress')
    tab('Today'); pg.get_by_text('Start workout').click(); time.sleep(.4); pg.get_by_text('Set done').click(); shot('set')
    q = b.new_page(viewport={'width': 1080, 'height': 1920})
    for n, (k, t) in enumerate(CAP, 1):
        q.set_content(f'''<style>*{{margin:0}}body{{width:1080px;height:1920px;overflow:hidden;background:#ea4a1f;background:#dfe7fb;font-family:Inter}}h1{{font-size:112px;line-height:1.02;letter-spacing:-5px;font-weight:800;color:#0e1c42;padding:74px 80px 0}}img{{position:absolute;left:80px;top:372px;width:920px;border-radius:52px 52px 0 0;box-shadow:0 10px 60px #0e1c4233}}</style><h1>{t}</h1><img src="{b64(T / (k + '.png'))}">'''); q.wait_for_timeout(300)
        q.screenshot(path=T / 'o.png'); Image.open(T / 'o.png').convert('RGB').save(R / f'screenshots/{n}-{k}.png')
    g = b.new_page(viewport={'width': 1024, 'height': 500}); fig = b64(T / 'fig.png') if (T / 'fig.png').exists() else ''
    im = Image.open(R.parent / 'assets/figures/male/barbell_squat.webp'); 
    pl = b.new_page(viewport={'width': 1200, 'height': 1000}); pl.goto((R.parent / 'dist/player.html').as_uri() + '?test&clean&cut#barbell_squat'); pl.wait_for_function('window.FF', timeout=60000); pl.evaluate("FF.cut();FF.load('barbell_squat');FF.pose('finish')")
    im = Image.open(io.BytesIO(base64.b64decode(pl.evaluate("document.getElementById('c').toDataURL('image/png')").split(',')[1]))).convert('RGBA'); im.crop(im.getbbox()).save(T / 'fig.png')
    g.set_content(f'''<style>*{{margin:0}}body{{width:1024px;height:500px;overflow:hidden;background:#dfe7fb;font-family:Inter;color:#0e1c42;position:relative}}.a{{position:absolute;left:64px;top:92px}}h1{{font-size:88px;letter-spacing:-4px;font-weight:800;line-height:1;margin-top:18px}}p{{font-size:32px;font-weight:600;color:#33457a;margin-top:16px;line-height:1.25}}img{{position:absolute;right:26px;bottom:14px;height:436px;max-width:560px;object-fit:contain}}</style><div class="a">{LOGO.format(w=92)}<h1>FormFlow</h1><p>Every exercise,<br>shown on a 3D body</p></div><img src="{b64(T / 'fig.png')}">'''); g.wait_for_timeout(300)
    g.screenshot(path=T / 'f.png'); Image.open(T / 'f.png').convert('RGB').save(R / 'feature-graphic.png'); b.close()
fs = sorted((R / 'screenshots').glob('*.png')); s = Image.new('RGB', (6 * 330 + 10, 590 + 510), 'white')
for i, f in enumerate(fs): s.paste(Image.open(f).resize((320, 569)), (10 + i * 330, 10))
s.paste(Image.open(R / 'feature-graphic.png'), (10, 590)); s.paste(Image.open(R / 'google-play-icon-512.png').convert('RGB').resize((400, 400)), (1100, 620)); s.save(T / 'all.png')
for f in [*fs, R / 'feature-graphic.png', R / 'google-play-icon-512.png']: i = Image.open(f); print(f.name, i.size, i.mode, f.stat().st_size // 1024, 'KB')
