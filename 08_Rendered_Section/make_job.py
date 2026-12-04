"""Build a render job for Architectural_Section_Rendering from the CAD section geometry in gen.py."""
import json, sys
import gen as g

d = g.D()
g.section(d)
fills = {json.dumps(f[1]): f[-1] for f in d.fills if f[0] == "fill"}
hexc = lambda c: "#%02x%02x%02x" % tuple(c)
outlines = []

def add(pts, closed, fill=None, line=1.6):
    o = {"outline": [[round(x, 3), round(y, 3)] for x, y in pts], "line": line}
    if closed: o["fill"] = hexc(fill) if fill else "none"
    else: o["open"] = True
    outlines.append(o)

for it in d.items:
    if it[0] == "poly" and it[1] in ("A-BUILDING", "A-FACADE", "A-FLOOR", "U-FURNITURE", "U-UTILITY"):
        layer, pts, closed = it[1], it[2], it[3]
        if layer == "A-BUILDING" and not closed and min(y for _, y in pts) < -.5:
            continue                                   # ground base line: the house style draws its own
        pts = [(x, max(y, 0)) for x, y in pts]         # ground band replaces the sub-surface build-up
        add(pts, closed, fills.get(json.dumps(it[2])), 2.4 if layer == "A-BUILDING" else 1.4)
    elif it[0] == "circle" and it[1] == "U-UTILITY":
        _, _, x, y, r = it
        col = next((f[-1] for f in d.fills if f[0] == "fillc" and f[1] == (x, y)), None)
        add(g.circ_pts(x, y, r, 14), True, col, .8)
    elif it[0] == "ins" and it[2].startswith("BOLLARD"):
        _, _, name, x, y = it[:5]
        bd = g.make_blocks()[name]
        shapes = {json.dumps(f[1]): f[-1] for f in bd.fills if f[0] == "fill"}
        for b in bd.items:
            if b[0] == "poly":
                add([(x + a, y + c) for a, c in b[2]], b[3], shapes.get(json.dumps(b[2])), 1.2)

items = [{"asset": "veg_tembusu", "at_m": 5.2, "height_m": g.TREE_H}]
items += [{"asset": a, "at_m": x, "height_m": h} for a, x, h in
          (("veg_ixora", 4.0, 1.0), ("veg_grassclump", 4.65, .95), ("veg_grassclump", 5.85, .95), ("veg_ixora", 6.45, 1.0))]
items += [{"asset": "vehfront_motorbike", "at_m": 7.9}, {"asset": "vehfront_bus", "at_m": g.BUS_X}]
items += [{"asset": a, "at_m": x} for a, x in (("ped_side_woman", 1.35), ("ped_back_2", 2.45), ("seated_side", 15.2), ("ped_front_3", 16.9))]
items += [{"asset": "ped_side_man", "at_m": 18.35, "flip": True}]

lab = lambda x, h, t, s=15: {"at_m": x, "height_m": h, "text": t, "size": s}
zones = [
    {"width_m": g.FP, "type": "footpath", "name": "FOOTPATH", "value": "3.40", "notes": ["pedestrian movement", "(estimate B)"], "level_left_m": g.KH, "level_right_m": g.KH},
    {"width_m": g.GB, "type": "verge", "name": "GREEN BUFFER", "value": "3.60", "notes": ["planting and trees", "(estimate B)"], "level_left_m": .1, "level_right_m": .1},
    {"width_m": g.RD, "type": "traffic", "name": "CARRIAGEWAY", "value": "5.00", "notes": ["one-way", "(estimate B)"], "direction": "down"},
    {"width_m": g.RZ, "type": "footpath", "name": "BUS STAND + FOOTPATH", "value": "9.50", "notes": ["waiting and walking", "(estimate B)"], "level_left_m": g.KH, "level_right_m": g.KH},
]
job = {
    "title": "EXISTING STREET SECTION A-A", "subtitle": "PARLIAMENT PLACE, SINGAPORE  |  METRES  |  PRELIMINARY",
    "output": "rendered/training01", "ground_y": 2480,
    "zones": zones, "overall": {"value": "21.50 m", "caption": "OVERALL WIDTH, BUILDING FACE TO BUILDING FACE"},
    "items": items,
    "extras": {"buildings": outlines, "labels": [
        lab(-3.0, 3.6, "PARLIAMENT", 26), lab(-3.0, 3.15, "SECRETARIAT", 26), lab(-3.0, 2.75, "(identification probable)", 16),
        lab(g.W + 3.3, 12.2, "NATIONAL", 26), lab(g.W + 3.3, 11.75, "GALLERY", 26), lab(g.W + 3.3, 11.35, "(former Supreme Court)", 16),
        lab(-3.0, g.HL + .75, "12.00 m (B)", 22), lab(g.W + 3.0, g.HR + .3, "25.00 m (B)", 22),
        lab(16.5, 3.5, "Bus shelter (C)"), lab(g.LAMP_X + 1.8, g.LAMP_H - .4, "Streetlight (C)"), lab(5.2, g.TREE_H + .35, "Verge tree (C)"),
    ]},
    "footnotes": [
        "B = estimated, C = assumed. No value is a measured survey. Widths and 12 m height from hand sketch; Gallery 25 m from OpenStreetMap tag (c) OpenStreetMap contributors.",
        "OpenStreetMap outlines give about 19.3 m face to face. Bus, motorcycle, people, planting and furniture are illustrative. Cut-outs are AI-generated.",
    ],
}
json.dump(job, open(sys.argv[1], "w"), indent=1)
print("outlines", len(outlines), "items", len(items))
