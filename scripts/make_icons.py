"""Draws FormFlow's app icons into assets/ (run once: python3 scripts/make_icons.py)."""
import cairocffi as cairo, pathlib
A = pathlib.Path(__file__).resolve().parent.parent / 'assets'
BLUE1, BLUE2, RED, ORANGE = (0.10, 0.27, 0.72), (0.20, 0.47, 0.96), (0.94, 0.23, 0.13), (1.0, 0.61, 0.18)

def figure(cx, cy, s, ctx, white=(1, 1, 1), mono=False):
    """squat figure, arms forward; thighs coloured as the target muscle"""
    def line(pts, w, col):
        ctx.set_source_rgb(*col); ctx.set_line_width(w * s); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.move_to(cx + pts[0][0] * s, cy + pts[0][1] * s)
        for x, y in pts[1:]: ctx.line_to(cx + x * s, cy + y * s)
        ctx.stroke()
    ctx.set_source_rgb(*white); ctx.arc(cx + 0.02 * s, cy - 0.33 * s, 0.085 * s, 0, 6.2832); ctx.fill()  # head
    line([(-0.02, -0.2), (-0.12, 0.07)], 0.12, white)                      # torso, leaning forward
    line([(0.0, -0.15), (0.3, -0.12)], 0.075, white)                       # arms forward
    line([(-0.12, 0.07), (0.12, 0.09)], 0.13, white if mono else RED)       # thigh (quads)
    line([(0.12, 0.09), (0.07, 0.33)], 0.095, white if mono else ORANGE)    # shin
    line([(0.03, 0.35), (0.17, 0.35)], 0.07, white)                        # foot

def draw(path, size, bg=True, scale=0.62, mono=False, transparent=False):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size); ctx = cairo.Context(surf)
    if bg:
        g = cairo.LinearGradient(0, 0, size, size); g.add_color_stop_rgb(0, *BLUE2); g.add_color_stop_rgb(1, *BLUE1)
        ctx.set_source(g); ctx.paint()
        ctx.set_source_rgba(1, 1, 1, 0.08); ctx.arc(size * 0.5, size * 0.52, size * 0.36, 0, 6.2832); ctx.fill()
    figure(size * 0.47, size * 0.53, size * scale, ctx, mono=mono)
    surf.write_to_png(str(path))

def solid(path, size, col):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size); ctx = cairo.Context(surf)
    g = cairo.LinearGradient(0, 0, size, size); g.add_color_stop_rgb(0, *BLUE2); g.add_color_stop_rgb(1, *col)
    ctx.set_source(g); ctx.paint(); surf.write_to_png(str(path))

draw(A / 'icon.png', 1024)
draw(A / 'android-icon-foreground.png', 1024, bg=False, scale=0.42)
draw(A / 'android-icon-monochrome.png', 1024, bg=False, scale=0.42, mono=True)
solid(A / 'android-icon-background.png', 1024, BLUE1)
draw(A / 'splash-icon.png', 1024, bg=False, scale=0.5)
draw(A / 'favicon.png', 96)
print('icons written')
