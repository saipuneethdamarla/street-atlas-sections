"""One geometry source -> AutoCAD scripts (DWG/DXF/PDF) and SVG. Units: metres."""
import math, os, sys

OUT = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(OUT, "build")
os.makedirs(B, exist_ok=True)

# ---- confirmed sketch values (class B) ----
FP, GB, RD, RZ = 3.4, 3.6, 5.0, 9.5
X1, X2, X3, W = FP, FP + GB, FP + GB + RD, FP + GB + RD + RZ
HL, HR = 12.0, 25.0
# ---- provisional values (class C) ----
KH, KW = 0.15, 0.15
PLAN_L, CUT = 30.0, 15.0
BW = 6.0                       # depth of building drawn each side
TREE_H, TREE_D = 11.0, 7.0
SH_X0, SH_X1, SH_H, SH_Z0, SH_Z1 = 12.3, 20.8, 3.0, 10.0, 20.0
POSTS_X = (13.4, 19.3)
BENCH = (14.6, 15.9)
LAMP_X, LAMP_H, LAMP_ARM, LAMP_Z = 12.5, 9.0, 1.8, 23.0
BOL_L, BOL_R, BOL_H = 3.15, 19.55, 0.9
FENCE_X, FENCE_H = 0.45, 1.8

LAYERS = [  # name, rgb, lineweight (1/100 mm)
    ("A-HATCH", (200, 200, 200), 5), ("A-BUILDING", (35, 35, 35), 50), ("A-FACADE", (95, 95, 95), 18),
    ("A-SETBACK", (130, 90, 70), 13), ("A-FLOOR", (110, 110, 110), 13), ("R-ROAD", (60, 55, 50), 35),
    ("R-LANE", (190, 150, 20), 25), ("R-KERB", (40, 40, 40), 35), ("P-SIDEWALK", (150, 135, 110), 13),
    ("P-CYCLE", (150, 80, 60), 18), ("L-GREEN", (85, 125, 60), 18), ("L-TREE", (65, 110, 50), 18),
    ("L-SHRUB", (80, 120, 55), 13), ("L-BARRIER", (55, 95, 45), 25), ("U-FURNITURE", (80, 70, 55), 25),
    ("U-UTILITY", (55, 55, 75), 25), ("V-VEHICLE", (75, 75, 80), 18), ("V-HUMAN", (105, 100, 95), 18),
    ("A-DIM", (45, 45, 45), 13), ("A-TEXT", (20, 20, 20), 18), ("A-SECTION", (200, 40, 30), 35),
]
C_BLDG, C_CUT, C_WIN = (214, 214, 212), (160, 160, 158), (236, 238, 240)
C_ROAD, C_PAVE, C_SOIL, C_GRASS = (186, 180, 172), (228, 217, 196), (170, 150, 125), (190, 208, 162)
C_LEAF, C_SHRUB, C_VEH, C_HUM, C_KERB = (205, 222, 184), (160, 190, 132), (205, 207, 210), (222, 214, 204), (150, 148, 144)


class D:
    def __init__(s):
        s.fills, s.items, s.blocks, s.dims = [], [], {}, []
    def poly(s, layer, pts, closed=True, fill=None):
        if fill: s.fills.append(("fill", pts, fill))
        if layer: s.items.append(("poly", layer, pts, closed))
    def rect(s, layer, x0, y0, x1, y1, fill=None):
        s.poly(layer, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], True, fill)
    def line(s, layer, *pts): s.poly(layer, list(pts), False)
    def circle(s, layer, x, y, r, fill=None):
        if fill: s.fills.append(("fillc", (x, y), r, fill))
        s.items.append(("circle", layer, x, y, r))
    def text(s, x, y, h, t, align="c", layer="A-TEXT", rot=0):
        s.items.append(("text", layer, x, y, h, t, align, rot))
    def ins(s, layer, name, x, y, sx=1.0, rot=0.0): s.items.append(("ins", layer, name, x, y, sx, rot))
    def dim(s, p1, p2, loc, vertical, cls): s.dims.append((p1, p2, loc, vertical, cls))


# ---------------- blocks ----------------
def circ_pts(cx, cy, r, n=20, wob=0.0, lob=9):
    return [(cx + r * (1 + wob * math.sin(lob * a)) * math.cos(a), cy + r * (1 + wob * math.sin(lob * a)) * math.sin(a))
            for a in (2 * math.pi * i / n for i in range(n))]

def make_blocks():
    bl = {}
    def new(name):
        bl[name] = D(); return bl[name]
    b = new("PERSON_WALK")
    b.circle("0", 0, 1.57, .12, C_HUM)
    b.poly("0", [(-.2, 1.42), (.2, 1.42), (.24, .85), (.13, .85), (.13, 1.2), (.14, .78), (.33, .02), (.2, 0), (0, .62),
                 (-.18, 0), (-.31, .03), (-.14, .78), (-.13, 1.2), (-.15, .85), (-.26, .86)], True, C_HUM)
    b = new("PERSON_STAND")
    b.circle("0", 0, 1.58, .12, C_HUM)
    b.poly("0", [(-.22, 1.43), (.22, 1.43), (.26, .82), (.16, .82), (.15, 1.18), (.15, 0), (.03, 0), (0, .72),
                 (-.03, 0), (-.15, 0), (-.15, 1.18), (-.16, .82), (-.26, .82)], True, C_HUM)
    b = new("PERSON_SIT")      # origin at ground, seat 0.45
    b.circle("0", 0, 1.22, .12, C_HUM)
    b.poly("0", [(-.14, 1.08), (.13, 1.08), (.12, .6), (.52, .6), (.54, 0), (.4, 0), (.38, .45), (-.12, .45)], True, C_HUM)
    b = new("PERSON_PLAN")
    b.poly("0", circ_pts(0, 0, .27, 16)[:], True, C_HUM)
    b.circle("0", 0, 0, .12)
    b = new("CAR_FRONT")
    for sx in (-.88, .62): b.rect("0", sx, 0, sx + .26, .45, (90, 90, 94))
    b.poly("0", [(-.9, .25), (.9, .25), (.9, .9), (.76, 1.0), (.6, 1.45), (.45, 1.52), (-.45, 1.52), (-.6, 1.45), (-.76, 1.0), (-.9, .9)], True, C_VEH)
    b.poly("0", [(-.68, 1.02), (.68, 1.02), (.54, 1.4), (-.54, 1.4)], True, C_WIN)
    for sx in (-.78, .46): b.rect("0", sx, .62, sx + .32, .78, C_WIN)
    b.rect("0", -.3, .4, .3, .58)
    b = new("CAR_PLAN")        # 1.8 x 4.5, front toward -y
    b.poly("0", [(-.9, -1.9), (-.65, -2.25), (.65, -2.25), (.9, -1.9), (.9, 1.95), (.68, 2.25), (-.68, 2.25), (-.9, 1.95)], True, C_VEH)
    b.poly("0", [(-.75, -1.0), (.75, -1.0), (.65, -.35), (-.65, -.35)], True, C_WIN)
    b.poly("0", [(-.65, 1.0), (.65, 1.0), (.74, 1.5), (-.74, 1.5)], True, C_WIN)
    b.rect("0", -.66, -.35, .66, 1.0)
    for sx in (-1.02, .9): b.rect("0", sx, -1.0, sx + .12, -.82)
    b = new("BICYCLE_PLAN")    # length 1.75 along x
    for cx in (-.55, .55): b.rect("0", cx - .32, -.025, cx + .32, .025)
    b.line("0", (-.55, 0), (.55, 0)); b.line("0", (.42, -.26), (.42, .26)); b.rect("0", -.35, -.06, -.1, .06)
    b = new("BOLLARD_ELEV")
    b.rect("0", -.075, 0, .075, BOL_H - .06, (215, 205, 175)); b.rect("0", -.09, BOL_H - .06, .09, BOL_H, (215, 205, 175))
    b = new("BOLLARD_PLAN")
    b.circle("0", 0, 0, .11, (215, 205, 175))
    b = new("SHRUB_ELEV")
    b.poly("0", [(-.35, 0), (-.38, .22), (-.24, .38), (-.12, .34), (0, .5), (.15, .36), (.28, .4), (.37, .2), (.34, 0)], True, C_SHRUB)
    b = new("SHRUB_PLAN")
    b.poly("0", circ_pts(0, 0, .34, 24, .16, 7), True, C_SHRUB)
    b = new("TREE_PLAN")       # unit radius
    b.poly("0", circ_pts(0, 0, 1.0, 72, .07, 13), True)
    b.poly("0", circ_pts(0, 0, .68, 48, .1, 9), True)
    for i in range(7):
        a = i * 2 * math.pi / 7 + .3
        b.line("0", (0, 0), (.62 * math.cos(a), .62 * math.sin(a)))
    b.circle("0", 0, 0, .08, (120, 95, 70))
    return bl


# ---------------- section ----------------
def break_line(d, x, y0, y1):
    m = (y0 + y1) / 2
    d.line("A-SECTION" if False else "A-BUILDING", (x, y0), (x, m - .5), (x - .35, m - .2), (x + .35, m + .2), (x, m + .5), (x, y1))

def section(d):
    # ground
    d.rect(None, -BW, -.9, W + BW, -.45, C_SOIL)
    d.rect(None, 0, -.45, X1, KH, C_PAVE)
    d.rect(None, X1, -.45, X2, .1, C_SOIL)
    d.rect(None, X2, -.45, X3, 0, C_ROAD)
    d.rect(None, X3, -.45, W, KH, C_PAVE)
    d.line("P-SIDEWALK", (0, KH), (X1, KH)); d.line("P-SIDEWALK", (0, -.1), (X1, -.1))
    d.line("L-GREEN", (X1, .1), (X2 - KW, .1))
    d.line("R-ROAD", (X2, 0), ((X2 + X3) / 2, .06), (X3, 0)); d.line("R-ROAD", (X2, -.45), (X3, -.45))
    d.line("P-SIDEWALK", (X3 + KW, KH), (W, KH)); d.line("P-SIDEWALK", (X3, -.1), (W, -.1))
    for x0 in (X1 - KW, X2 - KW, X3):
        d.rect("R-KERB", x0, -.25, x0 + KW, KH, C_KERB)
    d.line("A-BUILDING", (-BW, -.9), (W + BW, -.9))
    # left building: cut massing, 12 m
    d.rect("A-BUILDING", -BW, -.45, 0, HL, C_BLDG)
    d.rect("A-BUILDING", -.5, -.45, 0, HL, C_CUT)
    for y in (1.0, 5.8, 10.2):
        d.rect("A-FLOOR", -BW, y - .15, -.5, y + .15, C_CUT)
    for y0, y1 in ((1.9, 4.7), (6.7, 9.2)):
        d.rect("A-FACADE", -.5, y0, 0, y1, C_WIN); d.line("A-FACADE", (-.28, y0), (-.28, y1))
        d.rect("A-FACADE", 0, y1, .18, y1 + .25, C_BLDG)
    for y, p, t in ((1.0, .15, .25), (5.65, .35, .35), (10.2, .45, .45)):
        d.rect("A-FACADE", 0, y, p, y + t, C_BLDG)
    d.poly("A-BUILDING", [(-BW, HL), (-1.6, HL), (-1.3, HL + .5), (0, HL + .5), (0, HL)], False)
    break_line(d, -BW, -.45, HL)
    # gallery: cut massing, 25 m
    d.rect("A-BUILDING", W, -.45, W + BW, HR, C_BLDG)
    d.rect("A-BUILDING", W, -.45, W + .6, HR, C_CUT)
    for y in (1.0, 7.0, 9.2, 14.5, 19.5, 22.5):
        d.rect("A-FLOOR", W + .6, y - .15, W + BW, y + .15, C_CUT)
    for y0, y1 in ((2.0, 5.6), (7.6, 8.5), (10.2, 13.2), (15.4, 18.0), (20.2, 21.8)):
        d.rect("A-FACADE", W, y0, W + .6, y1, C_WIN); d.line("A-FACADE", (W + .35, y0), (W + .35, y1))
        d.rect("A-FACADE", W - .15, y1, W, y1 + .25, C_BLDG)
    for y, p, t in ((1.0, .15, .3), (6.65, .3, .35), (9.0, .55, .3), (19.4, .35, .3), (22.4, .8, .6)):
        d.rect("A-FACADE", W - p, y, W, y + t, C_BLDG)
    for y in (1.9, 2.8, 3.7, 4.6, 5.5):
        d.line("A-FACADE", (W - .07, y), (W, y))
    d.rect("A-FACADE", W - .5, 9.3, W - .4, 10.2)
    d.rect("A-FACADE", W - .32, 11.0, W - .22, 17.0, (178, 70, 62))
    break_line(d, W + BW, -.45, HR)
    # fence and bollards
    d.rect("U-FURNITURE", FENCE_X - .12, KH, FENCE_X + .12, KH + .5, C_BLDG)
    d.rect("U-FURNITURE", FENCE_X - .04, KH + .5, FENCE_X + .04, FENCE_H)
    d.rect("U-FURNITURE", FENCE_X - .09, FENCE_H, FENCE_X + .09, FENCE_H + .1)
    d.ins("U-FURNITURE", "BOLLARD_ELEV", BOL_L - .12, KH)
    d.ins("U-FURNITURE", "BOLLARD_ELEV", BOL_R, KH)
    # tree and shrubs
    tx, cy = 5.2, TREE_H - 3.2
    for dx, dy, r in ((-1.9, -.5, 1.6), (1.9, -.4, 1.6), (0, 1.5, 1.7), (-1.0, .9, 1.7), (1.1, .8, 1.7), (0, -.7, 1.8)):
        d.fills.append(("fill", circ_pts(tx + dx, cy + dy, r, 48, .08, 11), C_LEAF))
    d.poly("L-TREE", [(tx + TREE_D / 2 * math.cos(a) * (1 + .06 * math.sin(13 * a)),
                       cy + 3.2 * math.sin(a) * (1 + .06 * math.sin(13 * a))) for a in (i * math.pi / 60 for i in range(120))])
    d.poly("L-TREE", [(tx - .22, .1), (tx - .14, 3.4), (tx - .1, 5.0), (tx + .1, 5.0), (tx + .14, 3.4), (tx + .22, .1)], True, (165, 140, 112))
    for ex, ey in ((-2.2, 7.4), (-.9, 9.2), (.8, 9.4), (2.1, 7.6)):
        d.line("L-TREE", (tx, 4.3), (tx + ex * .45, (ey + 4.3) / 2 + .2), (tx + ex, ey))
    for sx in (4.0, 6.25):
        d.ins("L-SHRUB", "SHRUB_ELEV", sx, .1)
    # vehicle
    d.ins("V-VEHICLE", "CAR_FRONT", (X2 + X3) / 2, .05)
    # streetlight
    d.rect("U-UTILITY", LAMP_X - .1, KH, LAMP_X + .1, LAMP_H, (170, 172, 180))
    d.line("U-UTILITY", (LAMP_X, LAMP_H), (LAMP_X - LAMP_ARM, LAMP_H + .1))
    d.rect("U-UTILITY", LAMP_X - LAMP_ARM - .6, LAMP_H, LAMP_X - LAMP_ARM, LAMP_H + .22, (170, 172, 180))
    # bus shelter
    for px in POSTS_X:
        d.rect("U-FURNITURE", px - .07, KH, px + .07, KH + SH_H - .2, (170, 165, 155))
    d.rect("U-FURNITURE", SH_X0, KH + SH_H - .2, SH_X1, KH + SH_H, (170, 165, 155))
    d.rect("U-FURNITURE", BENCH[0], KH + .38, BENCH[1], KH + .46, (180, 160, 130))
    for px in (BENCH[0] + .12, BENCH[1] - .2):
        d.rect("U-FURNITURE", px, KH, px + .08, KH + .38)
    # people
    for name, x, sx in (("PERSON_WALK", 1.3, 1), ("PERSON_STAND", 2.25, 1), ("PERSON_SIT", 15.0, 1),
                        ("PERSON_STAND", 16.9, 1), ("PERSON_WALK", 18.2, -1)):
        d.ins("V-HUMAN", name, x, KH, sx)
    # levels, heights, labels
    d.dim((-BW, 0), (-BW, HL), (-BW - 1.2, 6), True, "B")
    d.dim((W + BW, 0), (W + BW, HR), (W + BW + 1.2, 12), True, "B")
    d.line("A-DIM", (-BW, HL), (0, HL))
    d.text(-3.0, 3.6, .34, "PARLIAMENT"); d.text(-3.0, 3.05, .34, "SECRETARIAT"); d.text(-3.0, 2.55, .22, "(identification probable)")
    d.text(W + 3.3, 12.2, .34, "NATIONAL"); d.text(W + 3.3, 11.65, .34, "GALLERY"); d.text(W + 3.3, 11.15, .22, "(former Supreme Court)")
    for x, y, t in ((5.2, 11.7, "Verge tree (C)"), (9.5, 2.2, "Car, one-way (toward viewer)"),
                    (16.5, 3.65, "Bus shelter (C)"), (LAMP_X - .6, 9.8, "Streetlight (C)")):
        d.text(x, y, .25, t)
    d.line("A-SETBACK", (0, -.9), (0, -1.5)); d.line("A-SETBACK", (W, -.9), (W, -1.5))


# ---------------- plan (z = along street, up = view direction NW) ----------------
def plan(d, y0):
    Y = lambda z: y0 + z
    def R(layer, x0, z0, x1, z1, fill=None): d.rect(layer, x0, Y(z0), x1, Y(z1), fill)
    def L(layer, *p): d.line(layer, *[(x, Y(z)) for x, z in p])
    # surfaces
    R("A-BUILDING", -BW, 0, 0, PLAN_L, C_BLDG)
    R("A-BUILDING", W, 0, W + BW, PLAN_L, C_BLDG)
    R(None, 0, 0, X1, PLAN_L, C_PAVE); R(None, X1, 0, X2, PLAN_L, C_GRASS)
    R(None, X2, 0, X3, PLAN_L, C_ROAD); R(None, X3, 0, W, PLAN_L, C_PAVE)
    for x0 in (X1 - KW, X2 - KW, X3):
        R("R-KERB", x0, 0, x0 + KW, PLAN_L, C_KERB)
    for x in (0, X1, X2, X3, W):
        L("A-SETBACK" if x in (0, W) else "R-KERB", (x, 0), (x, PLAN_L))
    for x in (-5.4, -.5, W + .6, W + 5.4):
        L("A-FACADE", (x, 0), (x, PLAN_L))
    for z in (4, 9, 14, 19, 24):
        R("A-FACADE", -.5, z, 0, z + 1.6, C_WIN); R("A-FACADE", W, z + .4, W + .6, z + 1.8, C_WIN)
    for i in range(1, 30):
        L("P-SIDEWALK", (FENCE_X + .15, i), (X1 - KW, i))
        L("P-SIDEWALK", (X3 + KW, i), (W, i))
    for x in (13.8, 15.5, 17.2, 18.9):
        L("P-SIDEWALK", (x, 0), (x, PLAN_L))
    L("P-SIDEWALK", (1.8, 0), (1.8, PLAN_L))
    # road: centre joint, one-way arrow, zigzag along right kerb
    L("R-ROAD", ((X2 + X3) / 2, 0), ((X2 + X3) / 2, PLAN_L))
    L("R-LANE", *[(X3 - .25 - (.3 if i % 2 else 0), i * .9) for i in range(11)])
    ax = (X2 + X3) / 2 - 1.1
    d.poly("R-LANE", [(ax - .08, Y(9)), (ax + .08, Y(9)), (ax + .08, Y(6.6)), (ax + .3, Y(6.6)), (ax, Y(5.6)), (ax - .3, Y(6.6)), (ax - .08, Y(6.6))], True, (250, 250, 248))
    # fence, bollards
    L("U-FURNITURE", (FENCE_X - .06, 0), (FENCE_X - .06, PLAN_L)); L("U-FURNITURE", (FENCE_X + .06, 0), (FENCE_X + .06, PLAN_L))
    for i in range(15):
        R("U-FURNITURE", FENCE_X - .12, i * 2 + .88, FENCE_X + .12, i * 2 + 1.12, C_BLDG)
    for i in range(17):
        d.ins("U-FURNITURE", "BOLLARD_PLAN", BOL_L - .12, Y(.6 + i * 1.8))
        d.ins("U-FURNITURE", "BOLLARD_PLAN", BOL_R, Y(.6 + i * 1.8))
    # planting
    for i in range(20):
        z = .9 + i * 1.47
        if abs(z - 17) > 1.2 and abs(z - 3.5) > 1.2:
            d.ins("L-SHRUB", "SHRUB_PLAN", 4.0 if i % 2 else 6.25, Y(z))
    d.ins("L-TREE", "TREE_PLAN", 5.2, Y(17.0), TREE_D / 2)
    d.ins("L-TREE", "TREE_PLAN", 5.2, Y(3.5), 2.8)
    d.ins("L-TREE", "TREE_PLAN", 5.2, Y(27.0), 2.6)
    # bus shelter (roof shown as outline), posts, bench
    R("U-FURNITURE", SH_X0, SH_Z0, SH_X1, SH_Z1)
    R("U-FURNITURE", SH_X0 + .12, SH_Z0 + .12, SH_X1 - .12, SH_Z1 - .12)
    for px in POSTS_X:
        for z in (11.0, 15.0, 19.0):
            R("U-FURNITURE", px - .1, z - .1, px + .1, z + .1, (120, 115, 105))
    R("U-FURNITURE", BENCH[0], 14.75, BENCH[1], 15.25, (180, 160, 130))
    # streetlight
    d.circle("U-UTILITY", LAMP_X, Y(LAMP_Z), .16, (170, 172, 180))
    L("U-UTILITY", (LAMP_X, LAMP_Z), (LAMP_X - LAMP_ARM, LAMP_Z))
    R("U-UTILITY", LAMP_X - LAMP_ARM - .6, LAMP_Z - .16, LAMP_X - LAMP_ARM, LAMP_Z + .16, (170, 172, 180))
    # vehicles, bicycles, people
    d.ins("V-VEHICLE", "CAR_PLAN", (X2 + X3) / 2, Y(19.5))
    for z in (2.0, 2.7, 3.4, 4.1, 4.8):
        d.ins("V-VEHICLE", "BICYCLE_PLAN", 20.6, Y(z))
    for x, z in ((1.3, 15.9), (2.25, 15.4), (15.0, 15.0), (16.9, 16.2), (18.2, 17.4), (1.5, 24.5), (14.0, 26.5), (1.6, 8.0)):
        d.ins("V-HUMAN", "PERSON_PLAN", x, Y(z))
    # labels
    d.text(-3.0, Y(21), .34, "PARLIAMENT SECRETARIAT", rot=90)
    d.text(W + 3.0, Y(21), .34, "NATIONAL GALLERY SINGAPORE", rot=90)
    for x, z, t in ((1.75, 8, "FOOTPATH"), (5.2, 10.5, "GREEN BUFFER"), (9.6, 13, "CARRIAGEWAY  (one-way)"), (16.4, 25.0, "BUS STAND AND FOOTPATH")):
        d.text(x, Y(z), .3, t, rot=90 if x < 10 else 0)
    d.text(16.4, Y(9.4), .22, "Shelter roof over (C)")
    d.text(20.6, Y(5.6), .2, "Bicycles (C)")
    # section line A-A, arrows point in view direction
    L("A-SECTION", (-BW - .8, CUT), (-BW + 1.2, CUT))
    L("A-SECTION", (W + BW - 1.2, CUT), (W + BW + .8, CUT))
    for x in range(0, 22, 2):
        L("A-SECTION", (x - .2, CUT), (x + .7, CUT))
    for x in (-BW - .8, W + BW + .8):
        d.poly("A-SECTION", [(x - .35, Y(CUT + .75)), (x + .35, Y(CUT + .75)), (x, Y(CUT + 1.55))], True, (200, 40, 30))
        L("A-SECTION", (x, CUT), (x, CUT + .75))
        d.text(x, Y(CUT - .7), .55, "A", layer="A-SECTION")


# ---------------- dimension band, titles, legend ----------------
def dim_band(d, top, ref):
    xs = [0, X1, X2, X3, W]
    for a, b in zip(xs, xs[1:]):
        d.dim((a, ref), (b, ref), ((a + b) / 2, top), False, "B")
    d.dim((0, ref), (W, ref), (W / 2, top - 3.6), False, "B")
    for (a, b), (n, desc) in zip(zip(xs, xs[1:]), (("FOOTPATH", "Pedestrian movement"), ("GREEN BUFFER", "Planting and trees"),
                                                  ("CARRIAGEWAY", "One-way vehicles"), ("BUS STAND + FOOTPATH", "Waiting and walking"))):
        m = (a + b) / 2
        d.text(m, top - .8, .27, n); d.text(m, top - 1.35, .22, desc)
        d.line("A-DIM", (a, top - .25), (a, top - 1.7)); d.line("A-DIM", (b, top - .25), (b, top - 1.7))
    d.text(W / 2, top - 4.4, .3, "OVERALL, BUILDING FACE TO BUILDING FACE")

LEGEND = [("Road surface", "fill", C_ROAD), ("Pedestrian surface", "fill", C_PAVE), ("Green buffer", "fill", C_GRASS),
          ("Building (cut / footprint)", "fill", C_BLDG), ("Tree", "TREE_PLAN", .55), ("Shrub", "SHRUB_PLAN", 1.2),
          ("Bollard", "BOLLARD_PLAN", 2.2), ("Car", "CAR_PLAN", .27), ("Bicycle", "BICYCLE_PLAN", .8), ("Person", "PERSON_PLAN", 1.5),
          ("Street furniture / shelter", "fill", (170, 165, 155)), ("Streetlight", "lamp", None), ("Lane marking (kerb zigzag)", "zig", None),
          ("Section line A-A", "cut", None), ("Cycle track: none shown", "none", None), ("Bush barrier: none shown", "none", None)]

def legend(d, x, y):
    d.text(x, y, .5, "LEGEND", "l")
    for i, (name, kind, arg) in enumerate(LEGEND):
        cy = y - 1.3 - i * 1.35
        if kind == "fill": d.rect("A-TEXT", x, cy - .4, x + 1.8, cy + .4, arg)
        elif kind == "lamp": d.circle("U-UTILITY", x + 1.4, cy, .16, (170, 172, 180)); d.line("U-UTILITY", (x + .3, cy), (x + 1.4, cy))
        elif kind == "zig": d.line("R-LANE", *[(x + k * .3, cy + (.2 if k % 2 else -.2)) for k in range(7)])
        elif kind == "cut": d.line("A-SECTION", (x, cy), (x + 1.8, cy))
        elif kind == "none": d.line("A-DIM", (x + .5, cy), (x + 1.3, cy))
        else:
            layer = {"TREE_PLAN": "L-TREE", "SHRUB_PLAN": "L-SHRUB", "BOLLARD_PLAN": "U-FURNITURE", "PERSON_PLAN": "V-HUMAN"}.get(kind, "V-VEHICLE")
            d.ins(layer, kind, x + .9, cy, arg, 90 if kind == "CAR_PLAN" else 0)
        d.text(x + 2.4, cy - .13, .27, name, "l")

NOTES = ["STATUS: preliminary. Widths and heights are",
         "estimates, not a measured survey.",
         "",
         "A = verified   B = estimated   C = assumed",
         "No dimension on this sheet is class A.",
         "",
         "B: widths and 12 m height from hand sketch",
         "(user-confirmed). Gallery 25 m from",
         "OpenStreetMap tag.",
         "",
         "C: storey and facade levels, fence, bollards,",
         "kerbs 0.15 m, tree, planting, shelter size,",
         "streetlight, vehicles, people, bicycles and",
         "all positions along the street.",
         "",
         "CHECK ON SITE: OpenStreetMap outlines give",
         "about 19.3 m face to face (sheet: 21.5 m).",
         "A 5 m carriageway conflicts with a two-lane",
         "map tag nearby.",
         "",
         "Plan is a straight 30 m strip about the cut;",
         "the St Andrew's Road junction is not drawn.",
         "No graphic reference sheet was supplied;",
         "layout follows the written brief.",
         "",
         "View A-A looks approximately north-west.",
         "Map data (c) OpenStreetMap contributors."]

def notes(d, x, y):
    d.text(x, y, .5, "NOTES", "l")
    for i, t in enumerate(NOTES):
        if t: d.text(x, y - 1.0 - i * .55, .27, t, "l")

def title(d, x, y, t, sub):
    d.text(x, y, .65, t, "l"); d.text(x, y - .8, .3, sub, "l")

def sheet(kind):
    d = D()
    if kind == "master":                       # A1 portrait 1:100
        win = (-9.5, -47.5, 49.9, 36.6)
        section(d); title(d, -8.5, 33.4, "EXISTING STREET SECTION A-A AND STREET PLAN", "Parliament Place, Singapore  |  Scale 1:100 at A1  |  Units: metres  |  Preliminary")
        title(d, -8.5, -2.6, "DRAWING 01 - EXISTING STREET SECTION A-A", "")
        plan(d, -36.0)
        title(d, -8.5, -4.9, "DRAWING 02 - EXISTING STREET PLAN", "")
        dim_band(d, -39.0, -36.0)
        legend(d, 33.0, 24.0); notes(d, 33.0, -3.0)
    elif kind == "section":                    # A2 portrait 1:100
        win = (-10.0, -29.0, 32.0, 30.4)
        section(d); title(d, -9.0, 28.9, "DRAWING 01 - EXISTING STREET SECTION A-A", "Parliament Place, Singapore  |  1:100 at A2  |  Preliminary")
        dim_band(d, -3.2, -.9)
        notes(d, -9.0, -10.0)
        legend(d, 18.0, -10.0) if False else None
    elif kind == "plan":                       # A2 portrait 1:100
        win = (-10.0, -20.0, 32.0, 39.4)
        plan(d, 0.0); title(d, -9.0, 37.4, "DRAWING 02 - EXISTING STREET PLAN", "Parliament Place, Singapore  |  1:100 at A2  |  Preliminary")
        dim_band(d, -3.2, 0.0)
        d.text(-9.0, -10.5, .3, "Estimated (B) widths. Positions along the street and furniture are assumed (C).", "l")
        d.text(-9.0, -11.2, .3, "St Andrew's Road junction not drawn. Plan top is approximately north-west. Not a measured survey.", "l")
        d.text(-9.0, -11.9, .3, "No graphic reference sheet supplied; layout follows the written brief.", "l")
    else:                                      # legend, A4 portrait 1:100
        win = (-1.0, -25.2, 20.0, 4.5)
        title(d, 0, 3.0, "DRAWING LEGEND", "Parliament Place street section and plan")
        legend(d, 0, .5)
    x0, y0, x1, y1 = win
    d.rect("A-TEXT", x0 + .5, y0 + .5, x1 - .5, y1 - .5)
    return d, win

PAPER = {"master": "ISO full bleed A1 (594.00 x 841.00 MM)", "section": "ISO full bleed A2 (420.00 x 594.00 MM)",
         "plan": "ISO full bleed A2 (420.00 x 594.00 MM)", "legend": "ISO full bleed A4 (210.00 x 297.00 MM)"}
NAMES = {"master": "Street_Section_and_Plan_Master", "section": "Street_Section", "plan": "Street_Plan", "legend": "Drawing_Legend"}


# ---------------- AutoCAD writer ----------------
def q(s): return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'
def n(v): return f"{v:.4f}"
def pt(p): return f"'({n(p[0])} {n(p[1])} 0.0)"
def tc(rgb): return rgb[0] * 65536 + rgb[1] * 256 + rgb[2]

def e_poly(layer, pts, closed):
    v = "".join(("\n" if i % 8 == 0 else "") + f"(10 {n(x)} {n(y)})" for i, (x, y) in enumerate(pts))
    return f"(entmake '((0 . \"LWPOLYLINE\")(100 . \"AcDbEntity\")(8 . \"{layer}\")(100 . \"AcDbPolyline\")(90 . {len(pts)})(70 . {int(closed)}){v}))"

def e_circle(layer, x, y, r):
    return f"(entmake '((0 . \"CIRCLE\")(8 . \"{layer}\")(10 {n(x)} {n(y)} 0.0)(40 . {n(r)})))"

def cad_fill(f, layer):
    boundary = e_poly(layer, f[1], True) if f[0] == "fill" else e_circle(layer, f[1][0], f[1][1], f[2])
    rgb = f[-1]
    return [f"(setvar \"CECOLOR\" \"RGB:{rgb[0]},{rgb[1]},{rgb[2]}\")", boundary,
            "(progn (setq b (entlast)) (command \"_.-HATCH\" \"_P\" \"_SOLID\" \"_S\" (ssadd b) \"\" \"\") (entdel b))",
            "(setvar \"CECOLOR\" \"BYLAYER\")"]

def cad_item(it):
    k, layer = it[0], it[1]
    if k == "poly": return e_poly(layer, it[2], it[3])
    if k == "circle": return e_circle(layer, *it[2:])
    if k == "text":
        _, _, x, y, h, t, al, rot = it
        if not t: return None
        just = f" '(72 . 1) '(11 {n(x)} {n(y)} 0.0)" if al == "c" else ""
        return (f"(entmake (list '(0 . \"TEXT\") '(8 . \"{layer}\") '(10 {n(x)} {n(y)} 0.0) '(40 . {n(h)}) (cons 1 {q(t)}) "
                f"'(7 . \"ARCH\") '(50 . {n(math.radians(rot))}){just}))")
    _, _, name, x, y, sx, rot = it
    return f"(entmake '((0 . \"INSERT\")(8 . \"{layer}\")(2 . \"{name}\")(10 {n(x)} {n(y)} 0.0)(41 . {n(sx)})(42 . {n(abs(sx))})(43 . {n(abs(sx))})(50 . {n(math.radians(rot))})))"

def cad_script(kind, blocks):
    d, win = sheet(kind)
    name = NAMES[kind]
    f = B.replace("\\", "/")
    s = ['(progn (setvar "FILEDIA" 0) (setvar "CMDECHO" 0) (setvar "OSMODE" 0) (setvar "INSUNITS" 6) (setvar "MEASUREMENT" 1) (setvar "LWDISPLAY" 1))']
    for ln, rgb, lw in LAYERS:
        s.append(f"(entmake '((0 . \"LAYER\")(100 . \"AcDbSymbolTableRecord\")(100 . \"AcDbLayerTableRecord\")(2 . \"{ln}\")(70 . 0)(62 . 7)(420 . {tc(rgb)})(370 . {lw})))")
    s.append("(entmake '((0 . \"STYLE\")(100 . \"AcDbSymbolTableRecord\")(100 . \"AcDbTextStyleTableRecord\")(2 . \"ARCH\")(70 . 0)(40 . 0.0)(41 . 1.0)(50 . 0.0)(71 . 0)(42 . 0.25)(3 . \"arial.ttf\")(4 . \"\")))")
    used = []
    for it in d.items:
        if it[0] == "ins" and it[2] not in used: used.append(it[2])
    for bn in used:
        bd = blocks[bn]
        s.append('(setvar "CLAYER" "0")')
        s.append("(setq mk (progn (entmake '((0 . \"POINT\")(8 . \"0\")(10 0.0 0.0 0.0))) (entlast)))")
        for fl in bd.fills: s += cad_fill(fl, "0")
        for it in bd.items: s.append(cad_item(it))
        s.append("(progn (setq ss (ssadd) e (entnext mk)) (while e (ssadd e ss) (setq e (entnext e))) (entdel mk))")
        s.append(f"(command \"_.-BLOCK\" \"{bn}\" '(0.0 0.0 0.0) ss \"\")")
    s.append('(setvar "CLAYER" "A-HATCH")')
    for fl in d.fills: s += cad_fill(fl, "A-HATCH")
    for it in d.items:
        c = cad_item(it)
        if c: s.append(c)
    s.append('(setvar "CLAYER" "A-DIM")')
    s.append('(progn (setvar "TEXTSTYLE" "ARCH") (setvar "DIMTXSTY" "ARCH") (setvar "DIMSCALE" 1.0) (setvar "DIMTXT" 0.3) (setvar "DIMTSZ" 0.15) (setvar "DIMDEC" 2) (setvar "DIMZIN" 0) (setvar "DIMEXO" 0.1) (setvar "DIMEXE" 0.2) (setvar "DIMGAP" 0.08) (setvar "DIMTAD" 1) (setvar "DIMTIH" 0) (setvar "DIMTOH" 0) (setvar "DIMASSOC" 1) (setvar "DIMDSEP" "."))')
    for cls in sorted({x[4] for x in d.dims}):
        s.append(f'(setvar "DIMPOST" "<> m ({cls})")')
        s.append(f'(command "_.-DIMSTYLE" "_S" "STREET-{cls}")')
        for p1, p2, loc, vert, c in d.dims:
            if c == cls:
                s.append(f'(command "_.DIMLINEAR" {pt(p1)} {pt(p2)} "{"_V" if vert else "_H"}" {pt(loc)})')
    s.append('(setvar "CLAYER" "0")')
    x0, y0, x1, y1 = win
    s.append(f'(command "_.ZOOM" "_W" "{x0},{y0}" "{x1},{y1}")')
    if kind != "legend":
        s.append(f'(command "_.SAVEAS" "2018" "{f}/{name}.dwg")')
        s.append(f'(command "_.SAVEAS" "DXF" "16" "{f}/{name}.dxf")')
    if kind != "x":
        s.append(f'(command "_.-PLOT" "_Y" "Model" "DWG To PDF.pc3" "{PAPER[kind]}" "_M" "_P" "_N" "_W" "{x0},{y0}" "{x1},{y1}" "10=1" "_C" "_Y" "acad.ctb" "_Y" "_A" "{f}/{name}.pdf" "_N" "_Y")')
    s.append('(princ "\\nBUILD-COMPLETE\\n")')
    s += ["_.QUIT", "_Y"]
    with open(os.path.join(B, kind + ".scr"), "w", encoding="cp1252", newline="\r\n") as fh:
        fh.write("\n".join(s) + "\n")


# ---------------- SVG writer (same primitives) ----------------
def hx(c): return "#%02x%02x%02x" % c
def esc(s): return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def svg(kind, blocks):
    d, (x0, y0, x1, y1) = sheet(kind)
    lw = {l[0]: l for l in LAYERS}
    P = lambda pts: " ".join(f"{x:.3f},{-y:.3f}" for x, y in pts)
    def fill_el(f):
        if f[0] == "fill": return f'<polygon points="{P(f[1])}" fill="{hx(f[2])}" stroke="none"/>'
        return f'<circle cx="{f[1][0]:.3f}" cy="{-f[1][1]:.3f}" r="{f[2]}" fill="{hx(f[3])}" stroke="none"/>'
    def item_el(it):
        k = it[0]
        if k == "poly":
            tag = "polygon" if it[3] else "polyline"
            return f'<{tag} points="{P(it[2])}"/>'
        if k == "circle": return f'<circle cx="{it[2]:.3f}" cy="{-it[3]:.3f}" r="{it[4]}"/>'
        if k == "text":
            _, layer, x, y, h, t, al, rot = it
            if not t: return ""
            return (f'<text x="{x:.3f}" y="{-y:.3f}" font-size="{h/0.716:.3f}" text-anchor="{"middle" if al=="c" else "start"}" '
                    f'fill="{hx(lw[layer][1])}" stroke="none" transform="rotate({-rot} {x:.3f} {-y:.3f})">{esc(t)}</text>')
        _, _, name, x, y, sx, rot = it
        s = abs(sx)
        return f'<use href="#{name}" transform="translate({x:.3f} {-y:.3f}) rotate({-rot}) scale({sx} {s})"/>'
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{(x1-x0)*10:.1f}mm" height="{(y1-y0)*10:.1f}mm" viewBox="{x0} {-y1} {x1-x0} {y1-y0}" '
           f'font-family="Arial, sans-serif" fill="none" stroke-linejoin="round">',
           f'<rect x="{x0}" y="{-y1}" width="{x1-x0}" height="{y1-y0}" fill="#ffffff"/>', "<defs>"]
    for name, bd in blocks.items():
        out.append(f'<g id="{name}">')
        out += [fill_el(f) for f in bd.fills]
        out += [item_el(i).replace("/>", ' vector-effect="non-scaling-stroke-off"/>') if False else item_el(i) for i in bd.items]
        out.append("</g>")
    out.append("</defs>")
    out.append('<g id="A-HATCH">' + "".join(fill_el(f) for f in d.fills) + "</g>")
    for ln, rgb, w in LAYERS[1:]:
        els = []
        for i in d.items:
            if i[1] != ln: continue
            if i[0] == "ins" and abs(i[5]) != 1:      # keep lineweight constant on scaled blocks
                els.append(f'<g stroke-width="{w/1000/abs(i[5]):.4f}">{item_el(i)}</g>')
            else: els.append(item_el(i))
        if ln == "A-DIM":
            for p1, p2, loc, vert, cls in d.dims:
                if vert:
                    a, b = (loc[0], p1[1]), (loc[0], p2[1]); val = abs(p2[1] - p1[1])
                else:
                    a, b = (p1[0], loc[1]), (p2[0], loc[1]); val = abs(p2[0] - p1[0])
                for p, e in ((p1, a), (p2, b)):
                    els.append(f'<polyline points="{P([p, e])}"/><polyline points="{P([(e[0]-.1, e[1]-.1), (e[0]+.1, e[1]+.1)])}" stroke-width="0.035"/>')
                els.append(f'<polyline points="{P([a, b])}"/>')
                m = ((a[0] + b[0]) / 2 - (.12 if vert else 0), (a[1] + b[1]) / 2 + (0 if vert else .12))
                els.append(item_el(("text", "A-DIM", m[0], m[1], .3, f"{val:.2f} m ({cls})", "c", 90 if vert else 0)))
        out.append(f'<g id="{ln}" stroke="{hx(rgb)}" stroke-width="{w/1000:.3f}">' + "".join(els) + "</g>")
    out.append("</svg>")
    with open(os.path.join(B, NAMES[kind] + ".svg"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(out))

if __name__ == "__main__":
    blocks = make_blocks()
    for kind in ("master", "section", "plan", "legend"):
        cad_script(kind, blocks)
        svg(kind, blocks)
    print("generated")
