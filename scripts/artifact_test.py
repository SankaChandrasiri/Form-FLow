"""Clicks through .tmp/artifact with a stand-in for claude.ai's storage. Serve that folder on :8766 first."""
import pathlib, time
from playwright.sync_api import sync_playwright
out = pathlib.Path(__file__).resolve().parent.parent / 'dist/web'; out.mkdir(parents=True, exist_ok=True)
FAKE = """(()=>{if(top!==window)return;const K='fakedb',rd=()=>JSON.parse(localStorage.getItem(K)||'{}'),wr=d=>localStorage.setItem(K,JSON.stringify(d)),L=[];window.writes=[];window.fail=false;
const snap=()=>({metadata:{fromCache:false},docs:Object.entries(rd()).map(([id,b])=>({id,exists:true,data:()=>Object.freeze(b)}))});window.fire=()=>L.forEach(f=>f(snap()));
const doc=id=>({set:async b=>{if(window.fail)throw{code:'unavailable'};const d=rd();d[id]=JSON.parse(JSON.stringify(b));wr(d);writes.push(id);fire()},delete:async()=>{const d=rd();delete d[id];wr(d);writes.push('-'+id);fire()}});
window.claude={use:async n=>{if(n==='user')return{id:async()=>'u1'};if(n==='downloads')return{save:async x=>{window.dl=x}};if(n==='db')return{collection:p=>{window.path=p;return{doc,onSnapshot:f=>{L.push(f);f({metadata:{fromCache:true},docs:[]});setTimeout(()=>f(snap()),SLOW);return()=>{}}}}};return null}}})();"""
res = []
def ok(c, m): res.append(c); print('PASS' if c else 'FAIL', m)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    def page(ctx, slow=300, fake=True, seen=False):
        pg = ctx.new_page(); pg.errs = []
        pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.on('requestfailed', lambda r: pg.errs.append('failed ' + r.url))
        if fake: pg.add_init_script(FAKE.replace('SLOW', str(slow)))
        if seen: pg.add_init_script("if(top===window)localStorage.setItem('formflow:seen','{\"intro\":true}')")
        pg.goto('http://localhost:8766/'); return pg
    ctx = b.new_context(viewport={'width': 390, 'height': 780}, device_scale_factor=2)
    pg = page(ctx)
    pg.get_by_text('Welcome to FormFlow').wait_for(); [pg.get_by_text('Next', exact=True).click() for _ in range(5)]; ok(pg.get_by_text('Saved privately for you').count() == 1, 'how-to slides come first'); pg.get_by_text('Start', exact=True).click(); pg.get_by_text('Tell us about you').wait_for()
    ok(pg.evaluate('writes.length') == 0, 'nothing written on load')
    pg.get_by_placeholder('Name (optional)').fill('Test'); pg.screenshot(path=out / '1.png')
    pg.get_by_text('Get started').click(); pg.get_by_text('Schedule', exact=True).last.click()
    day = pg.evaluate("['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][(new Date().getDay()+6)%7]")
    pg.get_by_text('+ Add exercise to').click(); pg.get_by_label('Search exercises').fill('curl'); pg.get_by_text('Dumbbell biceps curl').click()
    i = pg.locator('input[inputmode="decimal"]'); i.nth(0).fill('50'); i.nth(1).fill('3'); time.sleep(.3); pg.get_by_text('Add to 1 day').click()
    pg.get_by_text('Today', exact=True).last.click(); time.sleep(.4); pg.screenshot(path=out / '2.png')
    ok(pg.get_by_text('Dumbbell biceps curl').count() > 0, 'curl shows on ' + day)
    pg.get_by_text('Start workout').click(); ok(pg.get_by_text('Start warm-up').count() == 1, 'warm-up comes first'); pg.get_by_text('Start warm-up').click(); time.sleep(6); pg.screenshot(path=out / 'w2.png'); pg.get_by_text('Next:').click(); time.sleep(.5); ok(pg.get_by_text('Move 2 of').count() == 1, 'warm-up moves on'); pg.get_by_text('Skip warm-up').click(); pg.get_by_text('Set 1 done').click(); time.sleep(.5)
    n0 = pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('formflow:session')).sets)"); pg.screenshot(path=out / '3.png')
    ok('"done":true' in n0, 'workout in progress is kept')
    pg.get_by_text('‹ Today').click(); time.sleep(.3)
    pg.get_by_text('Exercises', exact=True).last.click(); pg.get_by_text('Barbell back squat').first.click(); time.sleep(7)
    ok(pg.frames[-1].url.find('player.html#barbell_squat~embed') > 0, 'demo opens in its own file'); pg.screenshot(path=out / '4.png')
    pg.get_by_text('Today', exact=True).last.click(); time.sleep(.3)
    pg.get_by_text('Continue workout').click(); time.sleep(.4); ok(pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('formflow:session')).sets)") == n0, 'sets survive opening a demo'); pg.get_by_text('Finish', exact=True).click(); pg.get_by_text('Finish and save').click(); pg.get_by_text('Workout saved').wait_for(); time.sleep(.5); ok('log-' in pg.evaluate('localStorage.fakedb'), 'finished workout is saved to the account'); pg.get_by_text('Done', exact=True).click(); time.sleep(.3)
    pg.evaluate("window.scrollTo(0,0)"); pg.screenshot(path=out / '5.png')
    pg.get_by_text('Schedule', exact=True).last.click(); pg.get_by_text('Make a new plan').click(); time.sleep(.5); pg.get_by_text('Home', exact=True).click(); pg.get_by_label('Less kg').wait_for(); pg.locator('input[inputmode="decimal"]').first.fill('12'); pg.screenshot(path=out / 'p1.png', full_page=True)
    pg.get_by_text('Next', exact=True).click(); time.sleep(.4); pg.screenshot(path=out / 'p2.png'); pg.get_by_text('Next', exact=True).click(); time.sleep(.4); pg.screenshot(path=out / 'p3.png'); pg.get_by_text('Build my week').click(); time.sleep(.8); pg.screenshot(path=out / 'p4.png')
    n = pg.get_by_label('Swap ').count(); ok(n >= 12, f'plan has {n} exercises'); f = pg.get_by_label('Swap ').first.get_attribute('aria-label'); pg.get_by_label('Swap ').first.click(); time.sleep(.3); ok(pg.get_by_label('Swap ').first.get_attribute('aria-label') != f, 'swap changes one exercise')
    pg.locator('[aria-label$="open 3D demo"]').first.click(); time.sleep(1); pg.get_by_text('My plan').click(); time.sleep(.3); ok(pg.get_by_label('Swap ').count() == n, 'plan is still there after a demo')
    pg.get_by_text('Shuffle: show me').click(); time.sleep(.4); pg.get_by_text('Use this plan').click(); time.sleep(.3); pg.get_by_text('Add to it').click(); time.sleep(1); ok(pg.evaluate("Object.keys(JSON.parse(localStorage.fakedb)).filter(k=>k.startsWith('plan-')).length") > 10, 'plan is saved in the schedule'); pg.screenshot(path=out / 'p5.png')
    pg.get_by_text('Today', exact=True).last.click(); time.sleep(.3)
    pg.get_by_text('Progress', exact=True).last.click(); time.sleep(.6); ok(pg.get_by_text('muscles trained').count() == 1, 'heat map counts trained muscles'); pg.get_by_text('Biceps', exact=True).first.click(); time.sleep(.4); ok(pg.get_by_text('Last trained today').count() == 1, 'tapping a muscle explains it'); pg.get_by_text('3 days', exact=True).click(); pg.screenshot(path=out / 'heat.png'); pg.get_by_text('Today', exact=True).last.click(); time.sleep(.3)
    # a second device sees the same plan and changes arrive live
    p2 = page(ctx); p2.get_by_text('Dumbbell biceps curl').first.wait_for(); ok(True, 'second page loads the saved plan')
    pg.evaluate("""()=>{const d=JSON.parse(localStorage.fakedb),k=Object.keys(d).find(x=>x.startsWith('plan-'));const id='zzzzzzzz'+Date.now().toString(36);d['plan-'+id]={...d[k],id,exerciseId:'plank'};localStorage.fakedb=JSON.stringify(d);fire()}"""); time.sleep(.4)
    ok(pg.get_by_text('plank', exact=False).count() > 0, 'change from another device appears')
    # failed save
    pg.evaluate('window.fail=true'); pg.get_by_text('Profile', exact=True).last.click(); pg.get_by_text('About you', exact=True).click(); pg.get_by_placeholder('Name (optional)').fill('Test2'); pg.get_by_text('Save', exact=True).click(); time.sleep(.6)
    ok(pg.get_by_text('Not saved yet').count() == 1, 'failed save is shown'); pg.screenshot(path=out / '6.png'); pg.get_by_text('OK', exact=True).click()
    pg.evaluate('window.fail=false'); time.sleep(7)
    ok(pg.get_by_text('Not saved yet').count() == 0 and 'Test2' in pg.evaluate('localStorage.fakedb'), 'it retries and saves')
    pg.get_by_text('Your data', exact=True).click(); time.sleep(.3); pg.get_by_text('Save a copy').click(); time.sleep(.4); ok('biceps_curl' in (pg.evaluate('window.dl&&dl.data') or ''), 'export works')
    pg.get_by_role('button', name='Erase all').click(); time.sleep(.3); pg.screenshot(path=out / '7.png'); pg.get_by_text('Cancel').click(); ok('Test2' in pg.evaluate('localStorage.fakedb'), 'cancel keeps data')
    pg.get_by_role('button', name='Erase all').click(); pg.get_by_text('Erase', exact=True).click(); time.sleep(1); ok(pg.evaluate('localStorage.fakedb') == '{}', 'erase clears everything'); pg.get_by_text('Tell us about you').wait_for()
    ok(pg.errs == [], f'no page errors {pg.errs[:3]}')
    c3 = b.new_context(viewport={'width': 1200, 'height': 800}); p3 = page(c3, 12500, seen=True); p3.get_by_text('slow to load').wait_for(timeout=12000); p3.screenshot(path=out / '8.png'); p3.get_by_text('Tell us about you').wait_for(timeout=6000); ok(True, 'slow data still arrives'); p3.screenshot(path=out / '9.png')
    c4 = b.new_context(); p4 = page(c4, fake=False, seen=True); p4.get_by_text('Saved in this browser only').first.wait_for(); ok(True, 'works without an account'); b.close()
print('all passed' if all(res) else 'SOME FAILED')
