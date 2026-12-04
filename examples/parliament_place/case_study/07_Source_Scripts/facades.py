"""Building character, proportioned by eye from the site photos (class C). Units: metres.

Cut profiles for section A-A and face-on facade bays of both buildings.
Totals (12 m, 25 m) are the confirmed values; every intermediate level is estimated.
"""
import math

HL, HR = 12.0, 25.0
W_WHITE, W_STONE, W_TRIM = (236, 236, 232), (190, 192, 192), (206, 208, 208)
T_TRIM = (247, 247, 244)
GLASS, GLASS_G, DARK = (104, 112, 120), (96, 132, 104), (62, 64, 68)
CUT_W, CUT_S = (168, 168, 164), (146, 148, 150)
RED, GREEN = (186, 52, 44), (92, 146, 70)
IRON, BRASS, BIKE = (222, 222, 216), (178, 148, 86), (104, 168, 82)

# ---------------- cut profiles: (projection toward the street, level) ----------------
def _grooves(face, depth, start, stop, step):
    out, y = [], start
    while y + .1 < stop:
        out += [(face, y), (face - depth, y), (face - depth, y + .1), (face, y + .1)]
        y += step
    return out

WHITE_PROFILE = ([(.20, -.45), (.20, 1.1), (.10, 1.1)] + _grooves(.10, .08, 1.55, 5.0, .45) +
    [(.10, 5.1), (.35, 5.1), (.35, 5.55), (.16, 5.55), (.16, 6.2), (0, 6.2),
     (0, 9.0), (.30, 9.15), (.30, 9.45), (0, 9.5),
     (0, 9.9), (.12, 9.9), (.12, 10.15), (.30, 10.15), (.30, 10.32), (.62, 10.42), (.62, 10.7), (.15, 10.75),
     (.15, 11.4), (.25, 11.4), (.25, 11.55), (-.15, 11.55), (-.15, HL)])

STONE_PROFILE = ([(.30, -.45), (.30, 1.0), (.18, 1.0)] + _grooves(.18, .1, 1.55, 6.6, .55) +
    [(.18, 6.8), (.45, 6.8), (.45, 7.2), (.10, 7.2), (.10, 8.7), (.35, 8.7), (.35, 9.0),
     (.65, 9.0), (.65, 9.25), (.55, 9.25), (.55, 10.15), (.65, 10.15), (.65, 10.35), (0, 10.35),
     (0, 13.0), (.30, 13.0), (.30, 13.4), (.50, 13.4), (.50, 13.55), (.05, 14.4), (0, 14.4),
     (0, 16.35), (.15, 16.35), (.15, 16.5), (0, 16.5),
     (0, 20.15), (.15, 20.15), (.15, 20.3), (0, 20.3),
     (0, 22.6), (.15, 22.7), (.35, 22.7), (.35, 23.0), (.55, 23.0), (.55, 23.35), (1.1, 23.55), (1.1, 24.0), (.98, 24.2),
     (.10, 24.2), (.10, HR)])


def cut_building(d, face, side, bw, fill_back, base=-.45):
    """side=+1: building on the left, projecting toward +x. side=-1: building on the right."""
    white = side > 0
    prof, wall, cut, H = (WHITE_PROFILE, .5, CUT_W, HL) if white else (STONE_PROFILE, .6, CUT_S, HR)
    X = lambda p: face + side * p
    back, inner = face - side * bw, face - side * wall
    roof = 11.55 if white else HR
    d.rect("A-BUILDING", min(back, inner), base, max(back, inner), roof if white else H, fill_back)
    floors = (1.0, 5.4, 10.3) if white else (1.0, 7.0, 9.1, 15.2, 19.4, 23.2)
    for y in floors:
        d.rect("A-FLOOR", min(back, inner), y - .15, max(back, inner), y + .15, cut)
    pts = [(inner, base)] + [(X(p), max(y, base)) for p, y in prof] + [(inner, H)]
    d.poly("A-BUILDING", pts, True, cut)
    openings = ((1.6, 4.4), (6.3, 8.85)) if white else ((2.0, 5.9), (7.5, 8.3), (10.35, 13.0), (16.5, 18.4), (20.3, 22.0))
    for y0, y1 in openings:                                    # glazing in the cut wall
        a, b = X(-.38), X(-.22)
        d.rect("A-FACADE", min(X(-wall), X(0)), y0, max(X(-wall), X(0)), y1, (240, 242, 244))
        d.rect("A-FACADE", min(a, b), y0, max(a, b), y1, GLASS)
        d.line("A-FACADE", (X(-wall), (y0 + y1) / 2), (X(0), (y0 + y1) / 2))
    if white:                                                  # wall lantern
        d.line("U-UTILITY", (X(.1), 3.35), (X(.42), 3.35), (X(.42), 3.2))
        d.poly("U-UTILITY", [(X(.30), 3.2), (X(.54), 3.2), (X(.50), 2.75), (X(.34), 2.75)], True, DARK)
    else:                                                      # two vertical banners on brackets
        for off, y0, y1, c in ((.74, 13.2, 20.9, GREEN), (.44, 14.0, 21.8, RED)):
            a, b = X(off), X(off + .2)
            d.rect("A-FACADE", min(a, b), y0, max(a, b), y1, c)
            for y in (y0, y1):
                d.line("A-FACADE", (X(0), y), (X(off + .2), y))


def fence_cut(d, x, base):
    """Ornamental white railing on a low plinth wall, seen along its length."""
    d.rect("U-FURNITURE", x - .17, base, x + .17, base + .62, T_TRIM)
    d.rect("U-FURNITURE", x - .21, base + .62, x + .21, base + .72, T_TRIM)
    d.rect("U-FURNITURE", x - .05, base + .72, x + .05, base + 1.62, IRON)
    d.rect("U-FURNITURE", x - .13, base + 1.42, x + .13, base + 1.52, IRON)
    d.poly("U-FURNITURE", [(x, base + 1.82), (x - .1, base + 1.66), (x, base + 1.55), (x + .1, base + 1.66)], True, IRON)


# ---------------- face-on facade bays ----------------
class _At:
    def __init__(s, d, x, y): s.d, s.x, s.y = d, x, y
    def rect(s, x0, y0, x1, y1, fill=None, layer="A-FACADE"):
        s.d.rect(layer, s.x + x0, s.y + y0, s.x + x1, s.y + y1, fill)
    def poly(s, pts, fill=None, closed=True, layer="A-FACADE"):
        s.d.poly(layer, [(s.x + a, s.y + b) for a, b in pts], closed, fill)
    def line(s, *pts, layer="A-FACADE"):
        s.d.line(layer, *[(s.x + a, s.y + b) for a, b in pts])
    def hline(s, y, x0, x1, skip=()):
        cur = x0
        for a, b in sorted(skip):
            if a > cur and a < x1: s.line((cur, y), (a, y))
            cur = max(cur, b)
        if cur < x1: s.line((cur, y), (x1, y))


def _arc(cx, cy, rx, ry, a0=0, a1=math.pi, n=18):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / n), cy + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def _window(f, cx, w, y0, y1, glass=GLASS, cols=3, rows=4, frame=T_TRIM):
    f.rect(cx - w / 2 - .12, y0 - .1, cx + w / 2 + .12, y1 + .12, frame)
    f.rect(cx - w / 2, y0, cx + w / 2, y1, glass)
    for i in range(1, cols):
        x = cx - w / 2 + w * i / cols; f.rect(x - .025, y0, x + .025, y1, T_TRIM)
    for i in range(1, rows):
        y = y0 + (y1 - y0) * i / rows; f.rect(cx - w / 2, y - .025, cx + w / 2, y + .025, T_TRIM)


def _arched(f, cx, w, y0, spring, rise, surround, trim):
    f.poly([(cx - w / 2 - surround, y0)] + list(reversed(_arc(cx, spring, w / 2 + surround, rise + surround))) + [(cx + w / 2 + surround, y0)], trim)
    f.poly([(cx - w / 2, y0)] + list(reversed(_arc(cx, spring, w / 2, rise))) + [(cx + w / 2, y0)], GLASS)
    for i in (1, 2):
        x = cx - w / 2 + w * i / 3
        f.rect(x - .025, y0, x + .025, spring + rise * math.sqrt(1 - ((x - cx) / (w / 2)) ** 2), T_TRIM)
    y = y0 + .7
    while y <= spring + .01:
        f.rect(cx - w / 2, y - .025, cx + w / 2, y + .025, T_TRIM); y += .7
    for a in (.28, .5, .72):
        f.line((cx, spring), (cx + w / 2 * math.cos(a * math.pi), spring + rise * math.sin(a * math.pi)))
    f.poly([(cx - .13, spring + rise - .05), (cx + .13, spring + rise - .05), (cx + .2, spring + rise + surround + .2), (cx - .2, spring + rise + surround + .2)], trim)


def _column(f, cx, y0, y1):
    f.rect(cx - .27, y0, cx + .27, y0 + .22, T_TRIM)
    f.poly([(cx - .2, y0 + .22), (cx + .2, y0 + .22), (cx + .165, y1 - .35), (cx - .165, y1 - .35)], T_TRIM)
    f.poly([(cx - .165, y1 - .35), (cx + .165, y1 - .35), (cx + .28, y1 - .1), (cx - .28, y1 - .1)], T_TRIM)
    f.rect(cx - .3, y1 - .1, cx + .3, y1, T_TRIM)
    for k in (-.07, .07): f.line((cx + k, y0 + .22), (cx + k * .85, y1 - .35))


def _pediment(f, x0, x1, base, apex):
    """Segmental pediment with a cartouche and swags."""
    cx, half, rise = (x0 + x1) / 2, (x1 - x0) / 2, apex - base
    if rise > half:                                  # stilted: a plain band under a semicircle
        f.rect(x0, base, x1, apex - half, W_WHITE)
        base, rise = apex - half, half
    R = (half * half + rise * rise) / (2 * rise)
    def seg(r_off):
        r = R - r_off; h = math.sqrt(max(r * r - (r - (rise - r_off)) ** 2, 0)); cy = apex - R
        a = math.asin(min(h / r, 1))
        return _arc(cx, cy, r, r, math.pi / 2 + a, math.pi / 2 - a, 24)
    f.poly(seg(0), T_TRIM)
    f.poly(seg(.28), W_WHITE)
    f.poly(seg(.45), W_WHITE)
    cy, k = base + rise * .42, min(rise / 2.9, 1.0)
    f.poly(_arc(cx, cy, .42 * k, .56 * k, 0, 2 * math.pi, 20)[:-1], T_TRIM)
    f.poly(_arc(cx, cy, .24 * k, .34 * k, 0, 2 * math.pi, 16)[:-1], W_WHITE)
    for s in (-1, 1):
        f.line(*[(cx + s * (.4 * k + t * half * .45), cy + .2 - .55 * math.sin(t * math.pi) * k - t * .45 * k) for t in (i / 10 for i in range(11))])
        f.line(*[(cx + s * (.4 * k + t * half * .42), cy + .38 - .42 * math.sin(t * math.pi) * k - t * .62 * k) for t in (i / 10 for i in range(11))])


def facade_white(d, x, y, bollard="BOLLARD_ELEV"):
    """End pavilion (giant arch bay + two-window bay) and two wing bays. Width 14 m."""
    f = _At(d, x, y); W = 14.0
    d.rect(None, x, y, x + W, y + 11.55, W_WHITE)
    f.line((0, 10.7), (0, 0), (W, 0), (W, 11.55), (8.95, 11.55), layer="A-BUILDING")
    # stepped attic block behind the pediments: filled from the cornice, outlined only where visible
    top = [(3.15, 13.2), (3.45, 13.2), (3.45, 13.75), (4.45, 13.75), (4.45, 13.2), (4.75, 13.2)]
    d.poly(None, [(x + a, y + b) for a, b in [(3.15, 10.7)] + top + [(4.75, 10.7)]], True, W_WHITE)
    f.line((3.15, 13.15), *top, (4.75, 12.74), layer="A-BUILDING")
    for x0 in (9.5, 12.0):                                          # attic blocks over the wing
        f.rect(x0, 11.55, x0 + 1.5, HL, W_WHITE, "A-BUILDING")
    ground = ((1.9, 1.3), (5.35, 1.2), (7.45, 1.2), (10.25, 1.2), (12.75, 1.2))
    holes = [(c - w / 2 - .12, c + w / 2 + .12) for c, w in ground]
    piers = [(c - .2, c + .2) for c in (.2, 4.65, 9.25, W - .2)]
    f.hline(1.1, 0, W, piers)
    yy = 1.55
    while yy < 5.05:
        f.hline(yy, 0, W, (holes if 1.5 <= yy <= 4.52 else []) + (piers if yy <= 2.14 else [])); yy += .45
    for c, w in ground:
        _window(f, c, w, 1.6, 4.4, cols=2, rows=4)
        f.line((c - w / 2, 3.55), (c + w / 2, 3.55))
    f.rect(-.15, 5.1, W + .15, 5.55, T_TRIM)
    f.rect(0, 5.55, W, 6.2, W_WHITE)
    _arched(f, 1.9, 1.3, 6.35, 8.45, .65, .55, T_TRIM)
    for c in (.35, .85, 2.95, 3.45, 4.25, 8.65):
        f.rect(c - .24, 5.55, c + .24, 6.2, T_TRIM); _column(f, c, 6.2, 10.0)
    for c in (9.0 + .06, 11.5, W - .06):
        f.rect(c - .17, 6.2, c + .17, 10.0, T_TRIM); f.rect(c - .22, 9.75, c + .22, 10.0, T_TRIM)
    for c, w in ground[1:]:
        _window(f, c, w, 6.3, 8.8, cols=3, rows=4)
        f.rect(c - w / 2 - .3, 9.0, c + w / 2 + .3, 9.12, T_TRIM)
        f.poly(_arc(c, 9.12, w / 2 + .3, .45), T_TRIM)
        f.rect(c - w / 2, 5.65, c + w / 2, 6.1, W_WHITE)
    f.rect(-.15, 10.0, W + .15, 10.15, T_TRIM)
    f.rect(-.45, 10.42, W + .45, 10.7, T_TRIM)
    k = .1
    while k < W - .1:
        f.rect(k, 10.2, k + .14, 10.42, T_TRIM); k += .3
    f.rect(8.95, 11.4, W, 11.55, T_TRIM)
    for x0 in (9.4, 11.9):
        f.rect(x0, 10.85, x0 + 1.7, 11.28, W_WHITE)
    _pediment(f, -.15, 3.95, 10.7, 13.55)
    _pediment(f, 3.95, 8.95, 10.7, 13.4)
    for c in (3.7, 9.1, 11.5):                                      # wall lanterns
        f.poly([(c - .16, 3.25), (c + .16, 3.25), (c + .11, 2.75), (c - .11, 2.75)], DARK)
        f.poly([(c - .2, 3.25), (c, 3.45), (c + .2, 3.25)], DARK)
    posts = [.8 + 1.6 * i for i in range(9)]
    f.rect(0, .15, W, .75, T_TRIM, "U-FURNITURE")                   # railing on plinth wall
    f.rect(0, .75, W, .85, T_TRIM, "U-FURNITURE")
    for yy in (1.55, 1.7): f.line((0, yy), (W, yy), layer="U-FURNITURE")
    k = .12
    while k < W:
        f.line((k, .85), (k, 1.7), (k - .07, 1.81), (k, 1.93), (k + .07, 1.81), (k, 1.7), layer="U-FURNITURE"); k += .24
    for c in (.2, 4.65, 9.25, W - .2):
        f.rect(c - .2, .15, c + .2, 2.0, T_TRIM, "U-FURNITURE"); f.rect(c - .26, 2.0, c + .26, 2.14, T_TRIM, "U-FURNITURE")
    for p in posts:
        d.ins("U-FURNITURE", bollard, x + p, y + .15)
    f.line((-.8, 0), (W + .8, 0), layer="A-BUILDING"); f.line((0, .15), (W, .15), layer="P-SIDEWALK")


def _bike(f, cx, y):
    for s in (-.55, .55):
        f.poly(_arc(cx + s, y + .34, .33, .33, 0, 2 * math.pi, 20)[:-1], None, layer="V-VEHICLE")
    f.line((cx - .55, y + .34), (cx - .12, y + .34), (cx + .34, y + .8), (cx - .27, y + .8), (cx - .55, y + .34), layer="V-VEHICLE")
    f.line((cx - .12, y + .34), (cx - .33, y + .94), (cx - .43, y + .94), layer="V-VEHICLE")
    f.line((cx + .55, y + .34), (cx + .3, y + 1.02), (cx + .45, y + 1.04), layer="V-VEHICLE")
    f.rect(cx - .5, y + .3, cx - .1, y + .55, BIKE, "V-VEHICLE")


def facade_stone(d, x, y, bollard="BOLLARD_BRASS"):
    """Passage-arch pavilion and three wing bays. Width 14 m."""
    f = _At(d, x, y); W = 14.0
    f.rect(0, 0, W, HR, W_STONE, "A-BUILDING")
    bays = (6.35, 9.4, 12.45)
    holes = [(.9, 3.9), (bays[0] - .95, bays[0] + .95)] + [(c - .95, c + .95) for c in bays[1:]]
    f.hline(1.0, 0, W, holes[:2])
    yy, row = 1.55, 0
    while yy < 6.7:
        skip = holes if yy < 6.3 else ()
        f.hline(yy, 0, W, skip)
        k = .55 + .65 * (row % 2)
        while k < W:
            if yy + .55 < 6.8 and not any(a - .05 < k < b + .05 for a, b in holes):
                f.line((k, yy), (k, yy + .55))
            k += 1.3
        yy += .55; row += 1
    # passage arch
    f.poly([(.95, 0)] + list(reversed(_arc(2.4, 4.45, 1.45, 1.55))) + [(3.85, 0)], W_TRIM)
    f.poly([(1.2, 0)] + list(reversed(_arc(2.4, 4.45, 1.2, 1.3))) + [(3.6, 0)], DARK)
    for i in range(1, 8):
        a = i * math.pi / 8
        f.line((2.4 + 1.2 * math.cos(a), 4.45 + 1.3 * math.sin(a)), (2.4 + 1.45 * math.cos(a), 4.45 + 1.55 * math.sin(a)))
    # door bay, then arched ground windows
    c = bays[0]
    f.rect(c - .95, .15, c + .95, 4.55, W_TRIM)
    f.rect(c - .6, .3, c + .6, 4.1, DARK); f.line((c, .3), (c, 4.1)); f.rect(c - .75, .15, c + .75, .3, W_TRIM)
    f.rect(c - 1.05, 4.55, c + 1.05, 4.75, W_TRIM); f.rect(c - 1.2, 4.9, c + 1.2, 5.15, W_TRIM)
    for s in (-.82, .82): f.poly([(c + s - .09, 4.2), (c + s + .09, 4.2), (c + s + .13, 4.9), (c + s - .13, 4.9)], W_TRIM)
    for c in bays[1:]:
        _arched(f, c, 1.35, 2.0, 5.15, .72, .22, W_TRIM)
        f.rect(c - .95, 1.82, c + .95, 1.97, W_TRIM)
    f.rect(-.2, 6.8, W + .2, 7.2, W_TRIM); f.line((0, 7.05), (W, 7.05))
    f.rect(-.12, 8.72, W + .12, 8.98, W_TRIM)
    for c in bays:
        _window(f, c, 1.05, 7.5, 8.3, GLASS_G, 3, 1, W_TRIM)
        # balconette with lattice panel on brackets
        f.rect(c - 1.05, 9.0, c + 1.05, 9.2, W_TRIM); f.rect(c - 1.0, 9.2, c + 1.0, 10.2, W_TRIM); f.rect(c - 1.08, 10.2, c + 1.08, 10.35, W_TRIM)
        f.rect(c - .62, 9.34, c + .62, 10.08, (150, 153, 155))
        for i in range(-3, 7):
            for s in (1, -1):
                a, b = c - .62 + i * .22, c - .62 + i * .22 + .74
                t0, t1 = max(0, (c - .62 - a) / .74), min(1, (c + .62 - a) / .74)
                if t1 > t0:
                    ya, yb = (9.34, 10.08) if s > 0 else (10.08, 9.34)
                    f.line((a + .74 * t0, ya + (yb - ya) * t0), (a + .74 * t1, ya + (yb - ya) * t1))
        for s in (-.8, .8): f.poly([(c + s - .1, 8.55), (c + s + .1, 8.55), (c + s + .16, 9.0), (c + s - .16, 9.0)], W_TRIM)
        # piano nobile: window, colonnettes, entablature, triangular pediment
        _window(f, c, 1.05, 10.45, 12.9, GLASS, 2, 4, W_TRIM)
        for s in (-.82, .82):
            f.rect(c + s - .13, 10.35, c + s + .13, 10.55, W_TRIM)
            f.poly([(c + s - .1, 10.55), (c + s + .1, 10.55), (c + s + .08, 12.85), (c + s - .08, 12.85)], W_TRIM)
            f.rect(c + s - .13, 12.85, c + s + .13, 13.0, W_TRIM)
        f.rect(c - 1.0, 13.0, c + 1.0, 13.4, W_TRIM); f.rect(c - 1.15, 13.4, c + 1.15, 13.55, W_TRIM)
        f.poly([(c - 1.15, 13.55), (c + 1.15, 13.55), (c, 14.42)], W_TRIM)
        f.poly([(c - .78, 13.65), (c + .78, 13.65), (c, 14.2)], W_STONE)
        for y0, y1 in ((16.5, 18.4), (20.3, 22.0)):
            _window(f, c, .95, y0, y1, GLASS, 2, 3, W_TRIM)
            f.rect(c - .72, y0 - .18, c + .72, y0 - .05, W_TRIM)
    # pavilion edge and main cornice with dentils
    f.line((4.8, 0), (4.8, 22.7)); f.line((4.95, 0), (4.95, 22.7))
    f.rect(-.15, 22.7, W + .15, 23.0, W_TRIM)
    k = .1
    while k < W - .1:
        f.rect(k, 23.05, k + .22, 23.45, W_TRIM); k += .5
    f.rect(-.9, 23.5, W + .9, 24.0, W_TRIM); f.rect(-.75, 24.0, W + .75, 24.2, W_TRIM)
    f.rect(0, 24.2, W, HR, W_STONE, "A-BUILDING"); f.line((0, 24.8), (W, 24.8))
    # banners
    for x0, y0, y1, col in ((2.55, 13.2, 20.9, GREEN), (1.15, 14.0, 21.8, RED)):
        f.rect(x0, y0, x0 + 1.15, y1, col); f.line((x0 - .1, y1), (x0 + 1.25, y1)); f.line((x0 - .1, y0), (x0 + 1.25, y0))
    for cx in (9.6, 11.5):
        _bike(f, cx, .15)
    for i in range(11):
        p = .35 + 1.33 * i
        if not (1.2 < p < 3.6 or 5.6 < p < 7.1):
            d.ins("U-FURNITURE", bollard, x + p, y + .15)
    f.line((-.8, 0), (W + .8, 0), layer="A-BUILDING"); f.line((0, .15), (W, .15), layer="P-SIDEWALK")
