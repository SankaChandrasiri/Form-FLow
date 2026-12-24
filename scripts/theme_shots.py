"""Pictures of the main screens in each theme, with sample data. Serve .tmp/artifact on :8766 first."""
import json, pathlib, sys, time, datetime
from PIL import Image
from playwright.sync_api import sync_playwright
out = pathlib.Path(__file__).resolve().parent.parent / 'dist/themes'; out.mkdir(parents=True, exist_ok=True)
t = datetime.date.today(); wd = t.weekday(); n = [0]
def uid(): n[0] += 1; return 'abcdefg' + str(n[0] % 10) + hex(0)[2:] + 'mj' + format(100000 + n[0], 'd')
plan = [dict(id=uid(), exerciseId=e, day=d, **k) for d in {wd, (wd + 2) % 7, (wd + 4) % 7} for e, k in (('barbell_squat', dict(sets=3, reps=8, weightKg=60)), ('biceps_curl', dict(sets=3, reps=10, weightKg=12)), ('plank', dict(sets=3, holdSec=40)))]
logs = []
for i, ago in enumerate((15, 12, 10, 8, 5, 3, 1)):
    d = (t - datetime.timedelta(days=ago)).isoformat()
    for e, w, r in (('barbell_squat', 45 + 2.5 * i, 8), ('biceps_curl', 9 + .5 * i, 10), ('lat_pulldown', 35 + 2 * i, 9)):
        logs.append(dict(id=uid(), exerciseId=e, date=d, sets=[dict(weightKg=w, reps=r, rpe=7, done=True)] * 4, target=dict(reps=r, weightKg=w)))
state = json.dumps(dict(onboarded=True, profile=dict(name='', bodyweightKg=70, level='intermediate', age=30, figure='male'), plan=plan, logs=logs))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for th in sys.argv[1:] or ['anatomy', 'night', 'cobalt']:
        pg = b.new_context(viewport={'width': 390, 'height': 820}, device_scale_factor=2).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(f"globalThis.__THEME__='{th}';if(top===window)localStorage.setItem('formflow:seen','{{\"intro\":true}}'),localStorage.setItem('formflow:v1',{json.dumps(state)})")
        pg.goto('http://localhost:8766/'); pg.get_by_text('Today').first.wait_for(); time.sleep(.4)
        names = []
        def shot(k): pg.screenshot(path=out / f'{th}_{k}.png'); names.append(k)
        shot('1today')
        pg.get_by_text('Schedule', exact=True).last.click(); time.sleep(.8); shot('2schedule')
        pg.mouse.move(195, 500); pg.mouse.wheel(0, 560); time.sleep(.8); shot('3week')
        pg.mouse.wheel(0, -2000); time.sleep(.3); pg.get_by_text('+ Add exercise to').click(); time.sleep(.8); shot('4add'); pg.keyboard.press('Escape'); pg.reload(); pg.get_by_text('Schedule', exact=True).last.click(); time.sleep(.5)
        pg.get_by_role('button', name='open 3D demo').first.click(); time.sleep(3.5)
        fr = pg.frames[-1]; fr.locator('#pEnd').click(); time.sleep(5); shot('5demo')
        pg.mouse.wheel(0, 590); time.sleep(.8); shot('6muscles')
        pg.get_by_text('Back', exact=False).first.click(); time.sleep(.3)
        pg.get_by_text('Exercises', exact=True).last.click(); time.sleep(.6); shot('7library')
        s = Image.new('RGB', (len(names) * 400 - 10, 820), 'white')
        for i, k in enumerate(names): s.paste(Image.open(out / f'{th}_{k}.png').convert('RGB').resize((390, 820), Image.LANCZOS), (i * 400, 0))
        s.save(out / f'{th}.png'); print(th, errs or 'ok')
    b.close()
