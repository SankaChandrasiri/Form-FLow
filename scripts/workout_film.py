"""Films the page build frame by frame on a stepped clock, with a dot where the finger taps."""
import pathlib, re, shutil, subprocess, sys
src = (pathlib.Path(__file__).parent / 'theme_shots.py').read_text(); exec(src[:src.index('with sync_playwright()')])
F = pathlib.Path('/tmp/film'); shutil.rmtree(F, ignore_errors=True); F.mkdir(); k = [0]; FPS = 30
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.install(); pg.add_init_script(f"if(top===window&&!localStorage.getItem('formflow:v1'))localStorage.setItem('formflow:seen','{{\"intro\":true}}'),localStorage.setItem('formflow:v1',{json.dumps(state)})")
    def run(s):
        for _ in range(round(s * FPS)): pg.clock.run_for(33); pg.screenshot(path=F / f'{k[0]:05d}.jpg', type='jpeg', quality=88); k[0] += 1
    def tap(loc, after):
        q = loc.bounding_box(); x, y = q['x'] + q['width'] / 2, q['y'] + q['height'] / 2
        pg.evaluate("([x,y])=>{const d=document.createElement('div');d.id='tapdot';d.style.cssText=`position:fixed;z-index:99999;pointer-events:none;left:${x-22}px;top:${y-22}px;width:44px;height:44px;border-radius:50%;background:#ea4a1f77;border:2px solid #ea4a1f`;document.body.append(d)}", [x, y])
        run(.13); pg.mouse.move(x, y); pg.mouse.down(); run(.12); pg.mouse.up(); run(.1); pg.evaluate("document.getElementById('tapdot')?.remove()"); run(after)
    t = lambda s, **a: pg.get_by_text(s, **a).last
    pg.goto('http://localhost:8766/')
    for _ in range(100):
        pg.clock.run_for(16)
        if pg.get_by_text('Start workout').count(): break
    pg.wait_for_timeout(700); pg.evaluate('0')
    run(1.5); tap(t('Start workout'), 1.1); tap(pg.get_by_label('More kg'), .35); tap(t('Set done'), 2.2); tap(t('+15'), .7); tap(t('Skip'), .5); tap(t('Set done'), .9); tap(t('Set done'), .9)
    tap(t('Good', exact=True), .5); tap(t('Next: Dumbbell biceps curl'), 1.0)
    [tap(t('Set done'), .35) for _ in range(3)]; tap(t('Next: Forearm plank'), .7); [tap(t('Set done'), .3) for _ in range(3)]
    tap(t('Finish workout'), 2.4); tap(t('Done', exact=True), 1.6); tap(t('Progress', exact=True), 1.8)
    print(k[0], errs or 'no errors'); b.close()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', str(F / '%05d.jpg'), '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[1]], check=True)
