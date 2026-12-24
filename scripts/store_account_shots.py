"""Sign-in and account screens for the Google Play video, into /tmp/st. Needs the test build on :8770 (see scripts/cloud_ui_test.py)."""
import pathlib
from playwright.sync_api import sync_playwright
T = pathlib.Path('/tmp/st'); T.mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'])
    pg = b.new_context(viewport={'width': 390, 'height': 700}, device_scale_factor=2).new_page(); pg.clock.install(); pg.goto('http://localhost:8770/'); pg.get_by_text('Welcome to FormFlow').wait_for()
    for _ in range(5): pg.get_by_text('Next', exact=True).click(); pg.clock.run_for(500)
    for i in range(36): pg.clock.run_for(66); pg.screenshot(path=T / f'safe{i:02}.png')
    pg.get_by_text('Start', exact=True).click(); pg.clock.run_for(900); pg.get_by_label('Email').fill('asha@example.com'); pg.get_by_label('Password', exact=True).fill('a long password'); pg.evaluate('document.activeElement.blur()'); pg.clock.run_for(300); pg.screenshot(path=T / 'signin.png'); b.close()
