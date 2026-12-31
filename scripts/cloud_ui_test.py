"""Clicks through accounts in a web build made with the stand-in server (see README, "To test accounts"). Serve that build on :8770 first."""
import json, pathlib, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; API = 'http://127.0.0.1:8099'; op = urllib.request.build_opener(urllib.request.ProxyHandler({}))
post = lambda p, b='': json.loads(op.open(urllib.request.Request(API + p, data=b.encode() or b' ')).read())
res = []
def ok(c, m): res.append(c); print('PASS' if c else 'FAIL', m)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'])
    def new(): pg = b.new_context(viewport={'width': 360, 'height': 640}).new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.goto('http://localhost:8770/'); pg.get_by_text('Welcome to FormFlow').wait_for(); return pg
    tap = lambda pg, t: pg.get_by_text(t, exact=True).last.click()
    def form(pg, m, w, t): pg.get_by_label('Email').fill(m); pg.get_by_label('Password', exact=True).fill(w); tap(pg, t)
    post('/__down', '0'); A = new(); fit = []
    for i in range(6):
        time.sleep(.6); v = A.get_by_text('Next' if i < 5 else 'Start', exact=True).bounding_box(); h = A.get_by_role('heading').last.bounding_box(); fit.append(v['y'] + v['height'] < 640 and h['y'] > 150)
        if i < 5: tap(A, 'Next')
    ok(all(fit), 'all six slides fit a small phone'); tap(A, 'Start')
    m = f'ui{int(time.time())}@example.com'; form(A, 'nonsense', 'x', 'Create account'); ok(A.get_by_text('like name@example.com').count() == 1, 'a wrong email is explained'); form(A, m, 'short', 'Create account'); ok(A.get_by_text('Use at least 10').count() == 1, 'a short password is explained')
    form(A, m, 'correct horse battery', 'Create account'); A.get_by_text('Tell us about you').wait_for(); A.get_by_placeholder('Name (optional)').fill('Asha'); tap(A, 'Get started')
    tap(A, 'Schedule'); A.get_by_text('+ Add exercise to').click(); A.get_by_label('Search exercises').fill('plank'); A.get_by_text('Forearm plank', exact=True).or_(A.get_by_text('Plank', exact=True)).first.click(); A.get_by_text('Add to 1 day').click(); time.sleep(2)
    ok(any('plan-' in k for k in post('/__db')), 'a planned exercise reaches the database'); A.reload(); tap(A, 'Schedule'); time.sleep(.5); ok(A.get_by_text('plank').count() + A.get_by_text('Plank').count() > 0, 'still signed in after closing the app')
    B = new(); tap(B, 'Skip'); tap(B, 'I already have an account'); form(B, m, 'wrong one', 'Sign in'); B.get_by_text('not right').wait_for(); ok(True, 'a wrong password is explained'); tap(B, 'Forgot your password?'); B.get_by_text('is on its way').wait_for(); ok(True, 'reset answers'); form(B, m, 'correct horse battery', 'Sign in'); time.sleep(1.2); tap(B, 'Schedule'); time.sleep(.5); ok(B.get_by_text('Plank').count() + B.get_by_text('plank').count() > 0, 'the plan is there on another phone')
    post('/__down', '1'); tap(B, 'Profile'); tap(B, 'About you'); B.get_by_placeholder('Name (optional)').fill('Asha P'); tap(B, 'Save'); time.sleep(.4); tap(B, 'OK'); time.sleep(1.2); ok(B.get_by_text('No internet.').count() == 1, 'offline is shown'); tap(B, 'Sign out'); B.get_by_text('Some changes are not saved yet').wait_for(); tap(B, 'Stay signed in'); post('/__down', '0'); tap(B, 'Try now'); B.get_by_text('Everything is saved.').wait_for(); ok(True, 'and catches up'); tap(B, 'Sign out'); B.get_by_text('Create your account').wait_for(); ok(not B.evaluate("Object.values(localStorage).join().includes('Asha')"), 'signing out clears the phone')
    G = B; tap(G, 'Use without an account'); tap(G, 'Get started'); tap(G, 'Profile'); ok(G.get_by_text('You use FormFlow without an account').count() == 1, 'works without an account'); tap(G, 'How to use FormFlow'); time.sleep(.5); ok(G.get_by_text('Welcome to FormFlow').count() == 1, 'slides open again from Profile'); tap(G, 'Close'); tap(G, 'Profile'); tap(G, 'Create account or sign in'); form(G, 'g' + m, 'correct horse battery', 'Create account'); G.get_by_text('Signed in', exact=True).wait_for(); tap(G, 'OK'); tap(G, 'Profile'); time.sleep(1); ok(G.get_by_text('g' + m).count() == 1, 'an account can be added later')
    tap(G, 'Delete account'); G.get_by_label('Your password, to confirm').fill('correct horse battery'); tap(G, 'Delete for good'); G.get_by_text('Account deleted').wait_for(); ok(True, 'an account can be deleted in the app')
    G2 = new(); tap(G2, 'Skip'); tap(G2, 'Continue with Google'); G2.get_by_text('Tell us about you').wait_for(); tap(G2, 'Get started'); tap(G2, 'Profile'); ok(G2.get_by_text('Signed in with Google').count() == 1 and G2.get_by_text('Confirm your email').count() == 0, 'Google login works'); G2.screenshot(path='/tmp/fb/g2.png'); tap(G2, 'Delete account'); tap(G2, 'Delete for good'); G2.get_by_text('Account deleted').wait_for(); ok(G2.errs == [], 'and that account can be deleted without a password')
    # the web page for deleting an account
    html = (ROOT / 'store/documents/privacy-policy/delete-account.html').read_text().replace('[FIREBASE_API_KEY]', 'demo').replace('[FIREBASE_PROJECT_ID]', 'demo-formflow').replace('https://firestore.googleapis.com', API).replace('https://identitytoolkit', API + '/identitytoolkit')
    (ROOT / '.tmp/webc/del.html').write_text(html); D = b.new_page(); D.goto('http://localhost:8770/del.html'); n = len(post('/__db')); D.fill('#e', m); D.fill('#p', 'bad'); D.click('#b'); D.get_by_text('not right').wait_for(); D.fill('#p', 'correct horse battery'); D.click('#b'); D.get_by_text('are deleted').wait_for(); ok(len(post('/__db')) <= n - 2, 'the web page deletes the account and its records')
    A.reload(); tap(A, 'Profile'); time.sleep(1.5); ok(A.get_by_text('Please sign in again').count() == 1, 'the other phone notices')
    ok(A.errs + B.errs == [], f'no page errors {(A.errs + B.errs)[:3]}'); b.close()
print('all passed' if all(res) else 'SOME FAILED')
