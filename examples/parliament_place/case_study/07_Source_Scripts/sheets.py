"""Presentation sheets in the house format of the user's reference sheets.

Sheet 01: section A-A (top), zone widths in mm, overall width, plan (bottom) on the same axis,
legend and notes in a right-hand column. A1 portrait, 1:100.
Sheet 02: building character: facade bays, call-outs and cut profiles. A2 portrait, 1:100.
`g` is the gen module.
"""
import math
import facades as fc

OUTER, PED, PLANT, ROAD_B = (122, 158, 181), (69, 97, 166), (143, 208, 188), (212, 215, 217)
BAND_PED, BAND_VEH, BAND_GRN = (125, 146, 197), (180, 184, 190), (133, 188, 170)
P_PLANT, P_PED, P_ROAD, P_BLDG = (218, 237, 213), (242, 228, 204), (211, 214, 216), (202, 204, 206)
TREE_O, TREE_I, DOT = (143, 208, 188), (168, 220, 204), (214, 150, 96)
PEOPLE = ((110, 134, 196), (214, 138, 100), (214, 180, 84), (150, 122, 172), (84, 150, 132))
BAND_Y = -4.0
PLAN_Z0, PLAN_Z1, PLAN_TOP = 4.0, 26.0, -19.7


def sky(g, d):
    n, x0, x1, top = 24, -g.BW - 2.0, g.W + g.BW + 2.0, 29.0
    for i in range(n):
        k = (i / (n - 1)) ** .8
        c = tuple(round(a + (b - a) * k) for a, b in zip((219, 235, 246), (254, 254, 254)))
        d.rect(None, x0, top * i / n, x1, top * (i + 1) / n, c)


def ground_band(g, d):
    """Coloured zone bands under a heavy ground line."""
    spans = ((-g.BW - 2.0, 0, 0, OUTER), (0, g.X1, g.KH, PED), (g.X1, g.X2, .1, PLANT), (g.X2, g.X3, 0, ROAD_B),
             (g.X3, g.W, g.KH, PED), (g.W, g.W + g.BW + 2.0, 0, OUTER))
    top = []
    for x0, x1, y, c in spans:
        d.rect(None, x0, BAND_Y, x1, y, c)
        top += [(x0, y), (x1, y)]
    d.line("A-BUILDING", *top)
    for x in (0, g.X1, g.X2, g.X3, g.W):
        d.line("A-TEXT-W", (x, BAND_Y), (x, -.28 if x in (g.X1, g.X2, g.X3) else 0))
    m = (g.X2 + g.X3) / 2
    d.text(m, -2.2, .24, "ROAD LEVEL 0 (C)", layer="A-TEXT-G"); d.text(m, -2.75, .24, "FOOTPATH +150 (C)", layer="A-TEXT-G")


def zone_block(g, d):
    xs = [0, g.X1, g.X2, g.X3, g.W]
    rows = (("FOOTPATH", g.FP, "Pedestrian movement", "PEDESTRIAN", BAND_PED),
            ("GREEN BUFFER", g.GB, "Planting and trees", "GREEN", BAND_GRN),
            ("CARRIAGEWAY", g.RD, "One-way road", "VEHICLE", BAND_VEH),
            ("BUS STAND + FOOTPATH", g.RZ, "Waiting and walking", "PEDESTRIAN", BAND_PED))
    for (a, b), (name, w, desc, band, c) in zip(zip(xs, xs[1:]), rows):
        m = (a + b) / 2
        d.text(m, -5.35, .3, name, layer="A-TEXT-G")
        d.text(m, -6.75, .62, "%d" % round(w * 1000), layer="A-TEXT-G")
        d.text(m, -7.65, .23, desc, layer="A-TEXT-G")
        d.rect(None, a + .02, -9.9, b - .02, -8.75, c)
        d.text(m, -9.46, .27, band, layer="A-TEXT-W")
    for x in xs:
        d.line("A-SETBACK", (x, -8.4), (x, BAND_Y - .1))
    d.dim((0, -10.2), (g.W, -10.2), (g.W / 2, -11.7), False, "B")
    d.text(g.W / 2, -12.7, .26, "OVERALL WIDTH, BUILDING FACE TO BUILDING FACE", layer="A-TEXT-G")


def _circle_pts(g, x, y, r, n=22):
    return g.circ_pts(x, y, r, n)


def house_plan(g, d, y0):
    """Flat house-style plan of the strip z = PLAN_Z0..PLAN_Z1, same x axis as the section."""
    lo, hi = y0 + PLAN_Z0, y0 + PLAN_Z1
    Y = lambda z: y0 + z
    L, R_ = -g.BW, g.W + g.BW
    def rect(layer, x0, z0, x1, z1, fill=None): d.rect(layer, x0, Y(z0), x1, Y(z1), fill)
    def line(layer, *p): d.line(layer, *[(x, Y(z)) for x, z in p])
    def disc(layer, x, z, r, fill): d.poly(layer, _circle_pts(g, x, Y(z), r), True, fill)
    Z0, Z1 = PLAN_Z0, PLAN_Z1
    rect(None, L, Z0, 0, Z1, P_BLDG); rect(None, g.W, Z0, R_, Z1, P_BLDG)
    rect(None, 0, Z0, g.X1, Z1, P_PED); rect(None, g.X1, Z0, g.X2, Z1, P_PLANT)
    rect(None, g.X2, Z0, g.X3, Z1, P_ROAD); rect(None, g.X3, Z0, g.W, Z1, P_PED)
    # paving grid and planting stipple
    for x0, x1 in ((g.FENCE_X + .2, g.X1 - g.KW), (g.X3 + g.KW, g.W)):
        x = x0 + .9
        while x < x1: line("P-SIDEWALK", (x, Z0), (x, Z1)); x += .9
        z = Z0 + .9
        while z < Z1: line("P-SIDEWALK", (x0, z), (x1, z)); z += .9
    z, row = Z0 + .4, 0
    while z < Z1 - .2:
        x = g.X1 + .35 + .3 * (row % 2)
        while x < g.X2 - .25: disc(None, x, z, .045, (160, 205, 166)); x += .6
        z += .6; row += 1
    for x in (g.X1 - g.KW, g.X2 - g.KW, g.X3):
        rect("R-KERB", x, Z0, x + g.KW, Z1, (236, 237, 238))
    # road: dashed centre joint, arrow, kerb zigzag
    cx = (g.X2 + g.X3) / 2
    z = Z0 + .5
    while z < Z1 - .5:
        rect(None, cx - .06, z, cx + .06, z + 1.1, (255, 255, 255)); z += 2.0
    ax = cx - 1.25
    d.poly("R-ROAD", [(ax - .09, Y(9.0)), (ax + .09, Y(9.0)), (ax + .09, Y(7.0)), (ax + .32, Y(7.0)), (ax, Y(5.9)), (ax - .32, Y(7.0)), (ax - .09, Y(7.0))], True, (255, 255, 255))
    line("R-LANE", *[(g.X3 - .22 - (.3 if i % 2 else 0), Z0 + .4 + i * .9) for i in range(8)])
    # buildings: roof edge lines, windows on the street face, fence
    for x in (-.5, g.W + .6): line("A-FACADE", (x, Z0), (x, Z1))
    for z in (5.0, 9.0, 14.0, 19.0, 23.5):
        rect("A-FACADE", -.5, z, 0, z + 1.6, (240, 242, 244)); rect("A-FACADE", g.W, z + .4, g.W + .6, z + 1.8, (240, 242, 244))
    line("U-FURNITURE", (g.FENCE_X, Z0), (g.FENCE_X, Z1))
    z = Z0 + .6
    while z < Z1:
        rect("U-FURNITURE", g.FENCE_X - .14, z - .14, g.FENCE_X + .14, z + .14, fc.T_TRIM); z += 2.0
    z = Z0 + .7
    while z < Z1 - .2:
        disc("U-FURNITURE", g.BOL_L - .12, z, .12, (252, 252, 250)); disc("U-FURNITURE", g.BOL_R, z, .14, fc.BRASS); z += 1.8
    # planting and trees
    for i in range(14):
        z = Z0 + .8 + i * 1.5
        if z < Z1 - .5 and abs(z - 17) > 2.4 and abs(z - 6.5) > 2.3 and abs(z - 24) > 2.2:
            disc("L-SHRUB", 4.15 if i % 2 else 6.15, z, .34, TREE_I)
    for x, z, r in ((5.2, 6.5, 1.9), (5.2, 17.0, g.TREE_D / 2), (5.2, 24.0, 1.7)):
        disc(None, x, z, r, TREE_O); disc("L-TREE", x, z, r * .62, TREE_I); disc(None, x, z, .13, DOT)
    # vehicles
    def body(x, z, w, ln, fill, nose):
        h = ln / 2
        d.poly("V-VEHICLE", [(x - w / 2, Y(z - h + .3)), (x - w / 2 + .3, Y(z - h)), (x + w / 2 - .3, Y(z - h)), (x + w / 2, Y(z - h + .3)),
                             (x + w / 2, Y(z + h - .2)), (x + w / 2 - .2, Y(z + h)), (x - w / 2 + .2, Y(z + h)), (x - w / 2, Y(z + h - .2))], True, fill)
        rect(None, x - w / 2 + .18, z - h + .28, x + w / 2 - .18, z - h + nose, (96, 108, 124))
    body(g.BUS_X, g.BUS_Z0 + g.BUS_L / 2, g.BUS_W, g.BUS_L, (143, 192, 160), 1.0)
    body(9.35, 24.2, 1.8, 3.4, (196, 200, 205), 1.0)
    body(7.9, 15.0, .55, 1.7, (150, 153, 158), .6)
    # bus shelter (roof over, dashed), posts, bench
    for x in (g.SH_X0, g.SH_X1):
        z = g.SH_Z0
        while z < g.SH_Z1 - .1: line("U-FURNITURE", (x, z), (x, min(z + .6, g.SH_Z1))); z += .95
    for z in (g.SH_Z0, g.SH_Z1):
        x = g.SH_X0
        while x < g.SH_X1 - .1: line("U-FURNITURE", (x, z), (min(x + .6, g.SH_X1), z)); x += .95
    for px in g.POSTS_X:
        for z in (11.0, 15.0, 19.0): rect("U-FURNITURE", px - .1, z - .1, px + .1, z + .1, (96, 98, 102))
    rect("U-FURNITURE", g.BENCH[0] + .1, 14.7, g.BENCH[1] - .3, 15.3, (196, 184, 166))
    # streetlight, signal, kerb posts, hydrant
    lz = g.LAMP_Z
    disc("U-UTILITY", g.LAMP_X, lz, .22, g.LAMP_C)
    rect("U-UTILITY", g.LAMP_X - g.LAMP_ARM + .6, lz - .035, g.LAMP_X - .22, lz + .035, g.LAMP_C)
    rect("U-UTILITY", g.LAMP_X - g.LAMP_ARM, lz - .15, g.LAMP_X - g.LAMP_ARM + .6, lz + .15, (122, 128, 132))
    rect("U-UTILITY", g.SIG_X - .17, 21.1, g.SIG_X + .17, 21.4, (60, 62, 66))
    for i in range(6): disc("U-FURNITURE", g.POST_X, 20.6 + i * 1.0, .09, g.ORANGE)
    disc("U-UTILITY", g.HYD_X, 21.8, .18, g.RED_H)
    for k, (x, z) in enumerate(((1.3, 15.9), (2.25, 14.4), (15.2, 15.0), (16.9, 16.4), (18.3, 17.8), (1.5, 22.5), (14.2, 24.6), (2.3, 7.4), (17.4, 8.0))):
        disc("V-HUMAN", x, z, .24, PEOPLE[k % len(PEOPLE)])
    # labels
    d.text(-3.0, Y(20.0), .34, "PARLIAMENT SECRETARIAT", rot=90)
    d.text(g.W + 3.0, Y(20.0), .34, "NATIONAL GALLERY", rot=90)
    d.text(16.2, Y(24.9), .27, "BUS STAND + FOOTPATH"); d.text(16.8, Y(9.2), .23, "SHELTER ROOF OVER (C)")
    # frame
    d.rect("A-BUILDING", L, lo, R_, hi)
    # section line A-A, dash-dot, arrows in view direction
    x = L - 1.3
    while x < R_ + 1.2:
        line("A-SECTION", (x, g.CUT), (min(x + 1.0, R_ + 1.3), g.CUT)); line("A-SECTION", (x + 1.25, g.CUT), (min(x + 1.37, R_ + 1.3), g.CUT)); x += 1.62
    for x in (L - 1.3, R_ + 1.3):
        line("A-SECTION", (x, g.CUT), (x, g.CUT + 1.0))
        d.poly("A-SECTION", [(x - .28, Y(g.CUT + .9)), (x + .28, Y(g.CUT + .9)), (x, Y(g.CUT + 1.7))], True, (200, 40, 30))
        d.text(x, Y(g.CUT - .85), .5, "A", layer="A-SECTION")
    # zone labels above the plan
    xs = [0, g.X1, g.X2, g.X3, g.W]
    for x in xs:
        z = hi + .3
        while z < hi + 3.0: d.line("A-SETBACK", (x, z), (x, min(z + .45, hi + 3.0))); z += .75
    for (a, b), (s, w) in zip(zip(xs, xs[1:]), (("FOOTPATH", g.FP), ("GREEN BUFFER", g.GB), ("CARRIAGEWAY", g.RD), ("BUS + FOOTPATH", g.RZ))):
        d.text((a + b) / 2 - .08, hi + 1.65, .21, s, layer="A-TEXT-G", rot=90)
        d.text((a + b) / 2 + .32, hi + 1.65, .21, "%d" % round(w * 1000), layer="A-TEXT-G", rot=90)


def side_column(g, d, x, top):
    d.text(x, top, .62, "LEGEND", "l", layer="A-TITLE")
    items = (("Planting (plan)", "fill", P_PLANT), ("Planting (section)", "fill", PLANT), ("Pedestrian (plan)", "fill", P_PED),
             ("Pedestrian (section)", "fill", PED), ("Road", "fill", P_ROAD), ("Building (plan)", "fill", P_BLDG),
             ("Cut wall (section)", "fill", fc.CUT_S), ("Tree", "disc", (TREE_O, .45)), ("Person", "disc", (PEOPLE[0], .22)),
             ("Bus", "fill", (143, 192, 160)), ("Bollard, white", "disc", ((252, 252, 250), .2)), ("Bollard, brass", "disc", (fc.BRASS, .22)),
             ("Orange kerb post", "disc", (g.ORANGE, .18)), ("Streetlight", "lamp", None), ("Car", "fill", (196, 200, 205)), ("Motorcycle", "fill", (150, 153, 158)),
             ("Traffic signal", "square", (60, 62, 66)), ("Fire hydrant", "disc", (g.RED_H, .2)),
             ("Bus shelter roof over", "dash", None), ("Kerb zigzag marking", "zig", None),
             ("Railing with piers", "rail", None), ("Section line A-A", "cut", None))
    for i, (name, kind, arg) in enumerate(items):
        y = top - 1.5 - i * 1.22
        if kind == "fill": d.rect("A-SETBACK", x, y - .32, x + 1.5, y + .32, arg)
        elif kind == "disc": d.poly("A-SETBACK", _circle_pts(g, x + .75, y, arg[1]), True, arg[0])
        elif kind == "lamp":
            d.poly("U-UTILITY", _circle_pts(g, x + 1.2, y, .2), True, g.LAMP_C); d.line("U-UTILITY", (x + .65, y), (x + 1.0, y)); d.rect("U-UTILITY", x + .1, y - .13, x + .65, y + .13, (122, 128, 132))
        elif kind == "square": d.rect("A-SETBACK", x + .55, y - .2, x + .95, y + .2, arg)
        elif kind == "dash":
            for k in range(3): d.line("U-FURNITURE", (x + k * .55, y), (x + k * .55 + .38, y))
        elif kind == "zig": d.line("R-LANE", *[(x + k * .25, y + (.17 if k % 2 else -.17)) for k in range(7)])
        elif kind == "rail":
            d.line("U-FURNITURE", (x, y), (x + 1.5, y))
            for k in (.2, 1.1): d.rect("U-FURNITURE", x + k, y - .14, x + k + .28, y + .14, fc.T_TRIM)
        else: d.line("A-SECTION", (x, y), (x + .9, y)); d.line("A-SECTION", (x + 1.15, y), (x + 1.3, y))
        d.text(x + 2.25, y - .15, .31, name, "l", layer="A-TEXT-G")
    y = top - 1.5 - len(items) * 1.22 - 1.4
    d.text(x, y, .62, "NOTES", "l", layer="A-TITLE")
    notes = ("Drawn from the field sketch, the Google Earth",
             "map line and the site photos. Preliminary;",
             "not a measured survey. Dimensions in mm.",
             "",
             "A = verified, B = estimated, C = assumed.",
             "No dimension on this sheet is class A.",
             "",
             "B: widths and the 12000 height are from the",
             "hand sketch, confirmed by user. Gallery",
             "25000 is from an OpenStreetMap height tag.",
             "",
             "C: facade levels and mouldings, banners,",
             "streetlight, signal, shelter, tree, planting,",
             "kerbs, street furniture, people, vehicles and",
             "all positions along the street. Details are",
             "drawn by eye from the site photos.",
             "",
             "Check on site: OpenStreetMap outlines give",
             "about 19300 face to face, and a two-lane tag",
             "nearby conflicts with a 5000 carriageway.",
             "",
             "View A-A looks about north-west. Plan is a",
             "22 m strip; the St Andrew's Road junction is",
             "not drawn. No cycle track, bush barrier,",
             "median or parking is shown.",
             "",
             "People, tree, planting, bus and motorcycle in",
             "the section are traced from AI-generated",
             "cut-outs (Architectural_Section_Rendering).",
             "",
             "Building character: see Sheet 02.",
             "Map data (c) OpenStreetMap contributors.")
    for i, s in enumerate(notes):
        if s: d.text(x, y - 1.2 - i * .63, .3, s, "l", layer="A-TEXT-G")


def street_sheet(g, d):
    win = (-13.2, -48.1, 46.2, 36.0)
    L = -8.0
    d.text(L, 33.2, .9, "SECTION A-A AND PLAN - PARLIAMENT PLACE, SINGAPORE", "l", layer="A-TITLE")
    d.text(L, 31.9, .31, "PARLIAMENT PLACE  \u00b7  DRAWING 01 - SECTION A-A  \u00b7  DRAWING 02 - PLAN  \u00b7  ALL DIMENSIONS IN MM  \u00b7  1:100 AT A1", "l", layer="A-TEXT-G")
    d.text(L, 30.1, .48, "DRAWING 01 - SECTION A-A", "l", layer="A-TITLE")
    sky(g, d)
    ground_band(g, d)
    g.section(d, band=True)
    zone_block(g, d)
    d.text(L, -14.2, .23, "Widths 3400 / 3600 / 5000 / 9500 and the 12000 height are from the hand sketch (B); Gallery 25000 from OpenStreetMap (B).", "l", layer="A-TEXT-G")
    d.text(L, -14.65, .23, "Facade details, streetlight, trees, people and vehicles are drawn or added by eye (C). Not a measured survey.", "l", layer="A-TEXT-G")
    d.text(L, -15.9, .48, "DRAWING 02 - PLAN", "l", layer="A-TITLE")
    house_plan(g, d, PLAN_TOP - PLAN_Z1)
    bottom = PLAN_TOP - (PLAN_Z1 - PLAN_Z0)
    g.dim_band(d, bottom - 1.0, bottom)                # dimension strings and labels under the plan
    side_column(g, d, 32.4, 29.4)
    return win


def moved(g, d, build, dy):
    t = g.D(); build(t)
    for f in t.fills:
        if f[0] == "fill": d.fills.append(("fill", [(x, y + dy) for x, y in f[1]], f[2]))
        elif f[0] == "fillc": d.fills.append(("fillc", (f[1][0], f[1][1] + dy), f[2], f[3]))
    for it in t.items:
        if it[0] == "poly": d.items.append(("poly", it[1], [(x, y + dy) for x, y in it[2]], it[3]))


def callout(d, x, y, tx, label):
    d.line("A-DIM", (x, y), (tx, y))
    d.circle("A-DIM", x, y, .07, (45, 45, 45))
    d.text(tx + .35, y - .13, .29, label, "l")


def character_sheet(g, d):
    win = (-3.6, -5.4, 38.4, 54.0)
    L = win[0] + 1.4
    d.text(L, 51.7, .85, "BUILDING CHARACTER - PARLIAMENT PLACE, SINGAPORE", "l", layer="A-TITLE")
    d.text(L, 50.4, .36, "SHEET 02  \u00b7  DRAWING 03 - BUILDING FACADES  \u00b7  1:100 AT A2  \u00b7  METRES  \u00b7  DRAWN BY EYE FROM SITE PHOTOS", "l", layer="A-TEXT-G")
    WY, SY = 33.2, 3.2
    # white building
    fc.facade_white(d, 0.0, WY)
    d.dim((0, WY), (0, WY + g.HL), (-1.7, WY + 6), True, "B")
    for x, y, s in ((7.9, 12.75, "Curved pediments with cartouches (to about 13.8 m, C)"), (13.9, 10.55, "Heavy dentil cornice"),
                    (13.2, 9.25, "Upper windows with curved hoods"), (13.94, 7.6, "Giant columns and pilasters"),
                    (13.8, 5.33, "First floor band"), (13.7, 3.25, "Banded ground storey, tall windows"),
                    (13.8, 1.75, "White railing on low plinth wall, piers"), (13.65, .75, "White bollards with dark band")):
        callout(d, x, WY + y, 16.0, s)
    moved(g, d, lambda t: fc.cut_building(t, 34.0, 1, 2.0, fc.W_WHITE, base=0), WY)
    d.line("A-BUILDING", (31.2, WY), (35.6, WY))
    d.text(33.4, WY - 1.0, .3, "Cut profile")
    d.text(L, WY - 1.5, .6, "PARLIAMENT SECRETARIAT (identification probable)", "l", layer="A-TITLE")
    d.text(L, WY - 2.35, .28, "South-west side: end pavilion and two wing bays. 12 m (B) is taken to the wing attic.", "l")
    # gallery
    fc.facade_stone(d, 0.0, SY)
    d.dim((0, SY), (0, SY + g.HR), (-1.7, SY + 12), True, "B")
    for x, y, s in ((14.9, 23.75, "Deep cornice with dentils"), (13.0, 21.2, "Two upper rows of small windows"),
                    (3.7, 19.45, "Red and green banners"), (13.55, 13.85, "Triangular pediments and colonnettes"),
                    (13.5, 9.75, "Balconettes with lattice panels"), (13.0, 7.9, "Small mezzanine windows"),
                    (14.2, 7.0, "String course"), (13.15, 4.4, "Rusticated base, arched windows, keystones"),
                    (7.55, 2.9, "Passage arch and hooded door (left)"), (13.65, .75, "Brass bollards, shared bicycles")):
        callout(d, x, SY + y, 16.0, s)
    moved(g, d, lambda t: fc.cut_building(t, 34.0, -1, 2.0, (196, 198, 198), base=0), SY)
    d.line("A-BUILDING", (31.2, SY), (36.4, SY))
    d.text(33.8, SY - 1.0, .3, "Cut profile")
    d.text(L, SY - 1.5, .6, "NATIONAL GALLERY SINGAPORE", "l", layer="A-TITLE")
    d.text(L, SY - 2.35, .28, "North-east side: passage-arch pavilion and three bays. Height 25 m (B).", "l")
    for i, s in enumerate(("Facade bays are composed to show character: bay order, widths and all intermediate levels are estimates (C).",
                           "Cut profiles are the ones used in section A-A. The green dome and giant colonnade face St Andrew's Road",
                           "and are not drawn. Banner and sign lettering is not reproduced.")):
        d.text(L, -.9 - i * .6 - .6, .28, s, "l")
    return win
