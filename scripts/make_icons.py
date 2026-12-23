"""Draws FormFlow's icons ("Flow F") into assets/ and store/: python3 scripts/make_icons.py"""
import cairocffi as cairo, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; A = R / 'assets'; (R / 'store').mkdir(exist_ok=True)
BLUE, ORANGE, WHITE = (0x1f / 255, 0x4f / 255, 0xbf / 255), (0xea / 255, 0x4a / 255, 0x1f / 255), (1, 1, 1)
CX, CY = 577, 525  # middle of the drawing, stroke width included

def draw(path, size, height, bg=WHITE, mono=False):
    """height: how much of the icon the F fills, 0 to 1"""
    s = cairo.ImageSurface(cairo.FORMAT_RGB24 if bg else cairo.FORMAT_ARGB32, size, size); c = cairo.Context(s)
    if bg: c.set_source_rgb(*bg); c.paint()
    k = size * height / 790; c.translate(size / 2, size / 2); c.scale(k, k); c.translate(-CX, -CY); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_source_rgb(*(WHITE if mono else BLUE)); c.set_line_width(140)
    c.move_to(330, 850); c.line_to(330, 430); c.curve_to(330, 285, 415, 200, 560, 200); c.line_to(790, 200); c.stroke()
    c.set_source_rgb(*(WHITE if mono else ORANGE)); c.set_line_width(116)
    c.move_to(512, 560); c.curve_to(572, 502, 624, 502, 668, 540); c.curve_to(712, 578, 764, 578, 824, 520); c.stroke()
    s.write_to_png(str(path))

draw(A / 'icon.png', 1024, .62)
draw(A / 'android-icon-foreground.png', 1024, .43, bg=None)          # inside Android's safe zone
draw(A / 'android-icon-monochrome.png', 1024, .43, bg=None, mono=True)
s = cairo.ImageSurface(cairo.FORMAT_RGB24, 1024, 1024); c = cairo.Context(s); c.set_source_rgb(*WHITE); c.paint(); s.write_to_png(str(A / 'android-icon-background.png'))
draw(A / 'splash-icon.png', 1024, .5, bg=None)
draw(A / 'favicon.png', 96, .74)
draw(R / 'store/google-play-icon-512.png', 512, .62)
from PIL import Image; f = R / 'store/google-play-icon-512.png'; Image.open(f).convert('RGBA').save(f)  # Google asks for 32-bit PNG
print('icons written')
