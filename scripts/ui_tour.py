"""Clicks through the web build like a user and saves phone-size screenshots.
Run after: npx expo export --platform web --output-dir .tmp/web ; serve it on :8765
"""
import pathlib, time
from playwright.sync_api import sync_playwright

out = pathlib.Path(__file__).resolve().parent.parent / 'dist/ui'; out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8765/')
    pg.get_by_text('Welcome to FormFlow').wait_for()
    pg.get_by_placeholder('Name (optional)').fill('Sanka')
    pg.screenshot(path=out / '1_onboarding.png')
    pg.get_by_text('Get started').click()
    pg.get_by_text('Rest day').wait_for()
    # schedule: biceps curl 50 kg × 3 sets (the user's example)
    pg.get_by_text('Schedule', exact=True).last.click()
    pg.get_by_text('+ Add exercise to').click()
    pg.get_by_placeholder('Search exercises').fill('curl')
    pg.get_by_text('Dumbbell biceps curl').click()
    inputs = pg.locator('input[inputmode="decimal"]')
    inputs.nth(0).fill('50')   # weight
    inputs.nth(1).fill('3')    # sets
    time.sleep(0.3)
    pg.screenshot(path=out / '2_add_curl.png')
    pg.get_by_text('Add to 1 day').click()
    # a second item using the suggestion button
    pg.get_by_text('+ Add exercise to').click()
    pg.get_by_placeholder('Search exercises').fill('squat')
    pg.get_by_text('Barbell back squat').click()
    pg.get_by_text('Suggest weight & intensity for me').click()
    time.sleep(0.3)
    pg.screenshot(path=out / '3_suggest_squat.png')
    pg.get_by_text('Add to 1 day').click()
    pg.screenshot(path=out / '4_schedule.png')
    pg.get_by_text('Today', exact=True).last.click()
    time.sleep(0.3)
    pg.get_by_text('Use suggestion').last.click()
    time.sleep(0.3)
    pg.screenshot(path=out / '5_today.png', full_page=True)
    pg.get_by_text('Exercises', exact=True).last.click()
    pg.screenshot(path=out / '6_library.png')
    pg.get_by_placeholder('Search by name or muscle').fill('squat'); pg.get_by_text('Bodyweight squat').click()
    time.sleep(4)
    pg.screenshot(path=out / '7_exercise.png'); pg.mouse.wheel(0, 640); time.sleep(0.6); pg.screenshot(path=out / '8_exercise_map.png')
    print('errors:', errs or 'none')
    b.close()
