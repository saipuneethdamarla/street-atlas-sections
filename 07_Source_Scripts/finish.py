"""Dimensional schedule, updated report and PNG wrapper."""
import os, re, openpyxl
from openpyxl.styles import Alignment, Font, Border, Side
import gen as g

S = os.path.dirname(g.OUT)
rows = [["Street component", "Dimension", "Unit", "Source", "Measurement method", "Confidence class", "Remarks"]]
def r(*a): rows.append(list(a))
sk, usr = "Hand sketch, confirmed by user 4 Dec 2026", "Sketch label"
r("Overall width, building to building", g.W, "m", sk, "Sum of sketch labels", "B", "OpenStreetMap outlines give about 19.3 m; measure on site")
r("Left footpath", g.FP, "m", sk, usr, "B", "")
r("Green buffer", g.GB, "m", sk, usr, "B", "Includes 0.15 m kerbs as drawn")
r("Carriageway", g.RD, "m", sk, usr, "B", "Drawn one-way, unmarked lanes; nearby map tag says two lanes")
r("Bus stand and right footpath", g.RZ, "m", sk, usr, "B", "Gap beside Gallery in sketch is included here")
r("Left building height", g.HL, "m", sk, usr, "B", "OpenStreetMap tag says 15 m")
r("Gallery height", g.HR, "m", "OpenStreetMap height tag, accepted by user", "Map tag", "B", "Roof, parapet or dome level not distinguished")
r("Traffic lanes", 1, "no.", "Hand sketch and photographs", "Interpretation", "B", "Drawn one-way; centre line is a surface joint. OpenStreetMap tag says lanes=2")
r("Left building floors", 2, "no.", "Photographs P01, P02", "Visual count", "B", "Plus parapet and pediment; confirm at cut")
r("Gallery window levels", 5, "no.", "Photograph P02", "Visual count", "B", "Includes mezzanine and top small windows; not a confirmed floor count")
r("Building setback from footpath, both sides", 0, "m", sk, "Facade drawn at back of footpath", "B", "Photographs suggest a fence and paved strip on the left; confirm")
r("Commercial setback", "none drawn", "-", "Sketch and photographs", "Not observed at cut", "B", "Confirm on site")
for name, val, note in (
    ("Kerb height", g.KH, ""), ("Kerb width", g.KW, ""), ("Verge tree height", g.TREE_H, "Judged against facade in photograph"),
    ("Verge tree canopy diameter", g.TREE_D, ""), ("Bus shelter roof span across street", round(g.SH_X1 - g.SH_X0, 2), "Proportioned from sketch"),
    ("Bus shelter length along street", g.SH_Z1 - g.SH_Z0, ""), ("Bus shelter height", g.SH_H, ""),
    ("Streetlight height", g.LAMP_H, ""), ("Streetlight arm length", g.LAMP_ARM, ""), ("Bollard height", g.BOL_H, "Spacing drawn at 1.8 m"),
    ("Fence height", g.FENCE_H, "Seen in photographs; position at cut unconfirmed"), ("Building depth shown", g.BW, "Section: truncated with break line. Plan: drawing extent only"),
    ("Plan length along street", g.PLAN_L, "Drawing extent")):
    r(name, val, "m", "No measurement available", "Provisional value", "C", note)
r("Building storey and facade levels", "see drawing", "m", "Photographs", "Proportioned visually", "C", "Replace with measured elevations")
r("Median, parking, cycle track, bush barrier", "none drawn", "-", "Sketch and photographs", "Not observed at cut", "B", "Confirm on site")

wb = openpyxl.Workbook(); ws = wb.active; ws.title = "Dimensions"
thin = Side(style="thin", color="999999")
for row in rows: ws.append(row)
for i, wdt in enumerate((40, 14, 7, 38, 24, 12, 52)): ws.column_dimensions[chr(65 + i)].width = wdt
for row in ws.iter_rows():
    for c in row:
        c.alignment = Alignment(wrap_text=True, vertical="top"); c.border = Border(thin, thin, thin, thin)
        if isinstance(c.value, float): c.number_format = "0.00"
for c in ws[1]: c.font = Font(bold=True)
ws.freeze_panes = "A2"; ws.page_setup.orientation = "landscape"; ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.page_setup.fitToHeight = 0
wb.save(os.path.join(g.B, "Dimensional_Schedule.xlsx"))
print("schedule rows", openpyxl.load_workbook(os.path.join(g.B, "Dimensional_Schedule.xlsx")).active.max_row)

h = open(os.path.join(S, "report.html"), encoding="utf-8").read()
def swap(a, b):
    global h
    assert a in h, a
    h = h.replace(a, b)
swap("Stage 01, 4 December 2026. No drawings have been developed yet.", "4 December 2026. Updated after user decisions; preliminary drawings developed.")
swap("<h2>6. Missing information</h2>", """<h2>6. Decisions and drawing basis</h2>
<ul><li>User decisions: use sketch widths (3.4 / 3.6 / 5.0 / 9.5 m, total 21.5 m); green buffer 3.6 m; left building 12 m and Gallery 25 m; no graphic reference sheet, so the layout follows the written brief.</li>
<li>These decisions fix what is drawn. They do not make the values verified: all remain class B.</li>
<li>Furniture, planting, vehicles, people, storey levels, kerbs and positions along the street are class C. The right-hand 9.5 m zone is subdivided provisionally.</li>
<li>The plan is a straight 30 m strip about the cut; the St Andrew's Road junction, crossings, signals, street-name sign, palms and hedges near the corner are not drawn. No cycle track, bush barrier, median or parking bay is drawn.</li>
<li>Facades are simplified profiles, not measured elevations; the Gallery dome is not at the cut and is not drawn.</li></ul>
<h2>7. Missing information</h2>""")
swap("Graphic reference sheet; measured section length;", "Graphic reference sheet (not supplied); measured section length;")
swap("<h2>7. Limitations and sources</h2>", "<h2>8. Limitations and sources</h2>")
open(os.path.join(g.B, "report.html"), "w", encoding="utf-8").write(h)

svg = g.NAMES["master"] + ".svg"
open(os.path.join(g.B, "png.html"), "w").write(f'<!DOCTYPE html><body style="margin:0"><img src="{svg}" style="display:block;width:3508px;height:4967px">')
