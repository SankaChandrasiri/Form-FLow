"""Clicks through ready-made programs on the packed page (.tmp/artifact served on :8766). Pictures go to /tmp/pr."""
import json, pathlib, time
from playwright.sync_api import sync_playwright
O = pathlib.Path('/tmp/pr'); O.mkdir(exist_ok=True); res = []
def ok(c, m): res.append(bool(c)); print('PASS' if c else 'FAIL', m)
state = {'profile': {'name': 'Asha', 'bodyweightKg': 65, 'level': 'intermediate', 'age': 30}, 'plan': [], 'logs': [], 'onboarded': True}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'])
    pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.clock.install(); pg.add_init_script("if(top===window&&!localStorage.getItem('formflow:v1')){localStorage.setItem('formflow:seen','{\"intro\":true}');localStorage.setItem('formflow:v1'," + json.dumps(json.dumps(state)) + ")}")
    run = lambda ms: (pg.clock.run_for(ms), time.sleep(.15)); tap = lambda t: (pg.get_by_text(t, exact=True).last.click(), run(700)); shot = lambda n: pg.screenshot(path=O / f'{n}.png')
    pg.goto('http://localhost:8766/'); pg.get_by_text('Choose a ready-made program').wait_for(); run(800); tap('Choose a ready-made program'); shot('1-list')
    tap('Film style'); ok(pg.get_by_text('Agile hero circuit').count() == 1 and pg.get_by_text('Daily stretch').count() == 0, 'filter works'); shot('2-film')
    pg.get_by_text('Agile hero circuit').click(); run(900); shot('3-hero'); ok(pg.get_by_text('Dumbbell thruster → Goblet squat').count() == 1, 'changes are listed')
    pg.get_by_text('Hero circuit', exact=True).scroll_into_view_if_needed(); run(300); shot('4-hero-days'); pg.get_by_text('Full', exact=True).click(); run(500); ok(pg.get_by_text('4 rounds, one set of each').count() == 1, 'full version shows four rounds'); tap('Add to my schedule'); ok(pg.get_by_text('This is the hardest version').count() == 1, 'the hardest version asks first'); tap('Go back')
    tap('Starter'); pg.get_by_text('Goblet squat', exact=True).last.click(); run(900); ok(pg.get_by_text('‹ Program', exact=True).count() == 1, 'opens the 3D demo'); pg.get_by_text('‹ Program', exact=True).click(); run(500)
    tap('Add to my schedule'); ok(pg.get_by_text('Does any of this fit you?').count() == 1, 'hard programs start with a health check'); tap('No, none'); ok(pg.get_by_text('Circuit, 2 rounds').count() == 5, 'the schedule has the circuit'); shot('5-schedule')
    tap('Choose a ready-made program'); tap('No equipment'); pg.get_by_text('7-minute circuit').click(); run(600)
    for d in ('Mon', 'Wed', 'Fri'): pg.get_by_text(d, exact=True).last.click(); run(100)
    day = pg.evaluate("['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()]"); tap(day); tap('Add to my schedule'); tap('Replace'); tap('Today'); run(600); ok(pg.get_by_text('Circuit: 2 rounds, one set of each').count() == 1, 'Today shows the circuit')
    tap('Start workout'); tap('Skip warm-up'); run(500); ok(pg.get_by_text('Start 30 s').count() == 1, 'the first move waits for you'); tap('Start 30 s'); run(12000); shot('6-clock'); run(18500); ok(pg.get_by_text('Wall sit').count() >= 1 and pg.get_by_text('Exercise 2 of 12').count() == 1, 'then the app moves on'); shot('7-rest'); run(10500); run(3000); ok(pg.get_by_text('Done now').count() == 1, 'and the next clock starts by itself'); shot('8-next')
    for _ in range(1500): 
        pg.clock.run_for(1000)
        if pg.get_by_text('How did the last set feel?').count() and not pg.get_by_text('Done now').count(): break
    run(1500); ok(pg.get_by_text('Exercise 12 of 12').count() == 1, 'both rounds finish without touching the phone'); shot('9-end'); tap('Finish workout'); ok(pg.get_by_text('Workout saved').count() == 1 and pg.get_by_text('24', exact=True).count() == 1, '24 sets are saved'); shot('10-saved'); tap('Done')
    tap('Progress'); tap('Profile'); tap('Today'); ok(not errs, f'no page errors {errs[:3]}'); b.close()
print('all passed' if all(res) else 'SOME FAILED')
