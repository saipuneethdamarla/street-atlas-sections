"""1:100 sheet (778 x 723 mm): rendered section, CAD plan below on the same x axis, legend, notes and facade character."""
import os, re, sys
import gen as g
import facades as fc

rendered, outdir = sys.argv[1], sys.argv[2]
S = 88.0                                   # renderer pixels per metre
SW, SH = round(778 * S / 10), round(723 * S / 10)
CW = 3400
PX = lambda m: (CW - g.W * S) / 2 + m * S
GY, BAND = 2480, 90
BOTTOM = GY + BAND

src = open(rendered, encoding="utf-8").read()
inner = src[src.index(">", src.index("<svg")) + 1:src.rindex("</svg>")]
lines = inner.split("\n")
defs = next(l for l in lines if l.startswith("<defs>"))
body = [l for l in lines[lines.index(defs) + 1:] if l]
body = [l for l in body if not (l.startswith('<rect width="%d"' % CW))]
titles = [l for l in body if l.startswith('<text x="100" y="100"') or l.startswith('<text x="100" y="130"')]
body = [l for l in body if l not in titles]
split = next(i for i, l in enumerate(body) if l.startswith("<text") and f'y="{BOTTOM + 46}"' in l)
top, rows = body[:split], body[split:]
CH = int(re.search(r'height="(\d+)"', src).group(1))

def cad_svg(name, build, window):
    """Render a piece of CAD geometry with gen.py's own SVG writer and return it without its background."""
    def sheet(kind):
        d = g.D(); build(d); return d, window
    old = g.sheet
    g.sheet, g.NAMES[name] = sheet, name
    try:
        g.svg(name, g.make_blocks())
    finally:
        g.sheet = old
    t = open(os.path.join(g.B, name + ".svg"), encoding="utf-8").read()
    t = re.sub(r'<rect x="[^"]*" y="[^"]*" width="[^"]*" height="[^"]*" fill="#ffffff"/>', "", t, count=1)
    return t[t.index(">") + 1:t.rindex("</svg>")]

def nest(content, window, x, y):
    x0, y0, x1, y1 = window
    return (f'<svg x="{x:.1f}" y="{y:.1f}" width="{(x1-x0)*S:.1f}" height="{(y1-y0)*S:.1f}" viewBox="{x0} {-y1} {x1-x0} {y1-y0}" '
            f'font-family="Arial, sans-serif" fill="none" stroke-linejoin="round">{content}</svg>')

plan_win = (-7.2, -0.2, 28.7, 30.2)
PLAN_Y = BOTTOM + 150
plan_h = (plan_win[3] - plan_win[1]) * S
plan = nest(cad_svg("plan_only", lambda d: g.plan(d, 0.0), plan_win), plan_win, PX(plan_win[0]), PLAN_Y)
ROWS_Y = PLAN_Y + plan_h + 20
shift = ROWS_Y - BOTTOM

g.NOTES[:] = [t for t in g.NOTES]
a = g.NOTES.index("Section people, trees, planting and vehicles")
g.NOTES[a:a + 3] = ["Section rendered with the flat house style and", "AI-generated cut-outs of", "Architectural_Section_Rendering."]

def side(d):
    g.legend(d, 0, 0)
    g.notes(d, 0, -27)
side_win = (-0.5, -48.0, 15.5, 1.0)
CONTENT_Y = 330
aside = nest(cad_svg("side_panel", side, side_win), side_win, CW + 120, CONTENT_Y + 280)

def facade_panel(d):
    fc.facade_white(d, 0.0, 29.5); fc.facade_stone(d, 0.0, 0.0)
    d.dim((0, 29.5), (0, 29.5 + g.HL), (-2.0, 35.5), True, "B"); d.dim((0, 0), (0, g.HR), (-2.0, 12), True, "B")
    d.text(7.0, 28.2, .42, "PARLIAMENT SECRETARIAT (identification probable)"); d.text(7.0, 27.4, .27, "End pavilion and two wing bays, drawn by eye from photos (C)")
    d.text(7.0, 26.7, .27, "12 m (B) to wing attic; pediments rise to about 13.8 m (C)")
    d.text(7.0, -1.4, .42, "NATIONAL GALLERY SINGAPORE"); d.text(7.0, -2.2, .27, "Passage-arch pavilion and three bays, drawn by eye from photos (C)")

fac_win = (-3.4, -2.8, 15.6, 44.6)
FX = 5000
fac = nest(cad_svg("facade_panel", facade_panel, fac_win), fac_win, FX, CONTENT_Y + 200)
assert FX + (fac_win[2] - fac_win[0]) * S < SW - 60 and CONTENT_Y + 200 + (fac_win[3] - fac_win[1]) * S < SH - 60
total_h = CONTENT_Y + CH + shift
assert total_h < SH - 40, (total_h, SH)
T = lambda x, y, s, t, extra="": f'<text x="{x}" y="{y}" font-size="{s}" fill="#4a4f55" {extra}>{t}</text>'
out = [f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{SW}" height="{SH}" viewBox="0 0 {SW} {SH}" font-family="Arial, Helvetica, sans-serif">',
       defs, f'<rect width="{SW}" height="{SH}" fill="#fbfbfb"/>',
       f'<rect x="44" y="44" width="{SW-88}" height="{SH-88}" fill="none" stroke="#2f3336" stroke-width="3"/>',
       T(120, 170, 66, "EXISTING STREET SECTION A-A AND STREET PLAN", 'font-weight="700" letter-spacing="3"'),
       T(120, 232, 30, "PARLIAMENT PLACE, SINGAPORE  |  SCALE 1:100 ON 778 x 723 mm SHEET  |  METRES  |  PRELIMINARY", 'letter-spacing="2"'),
       f'<g transform="translate(0 {CONTENT_Y})">', *top,
       T(100, 150, 34, "DRAWING 01 - EXISTING STREET SECTION A-A", 'font-weight="700" letter-spacing="1.5"'),
       T(100, BOTTOM + 95, 34, "DRAWING 02 - EXISTING STREET PLAN", 'font-weight="700" letter-spacing="1.5"'),
       plan,
       f'<g transform="translate(0 {shift:.1f})">', *rows, "</g>", "</g>", aside,
       T(FX, CONTENT_Y + 150, 34, "DRAWING 03 - BUILDING FACADE CHARACTER", 'font-weight="700" letter-spacing="1.5"'), fac, "</svg>"]
os.makedirs(outdir, exist_ok=True)
open(os.path.join(outdir, "Combined_Rendered_Sheet.svg"), "w", encoding="utf-8").write("\n".join(out))
open(os.path.join(outdir, "png.html"), "w").write(f'<!DOCTYPE html><body style="margin:0"><img src="Combined_Rendered_Sheet.svg" style="display:block;width:{SW}px;height:{SH}px">')
open(os.path.join(outdir, "pdf.html"), "w").write('<!DOCTYPE html><style>@page{size:778mm 723mm;margin:0}html,body{margin:0}img{display:block;width:778mm;height:722.8mm}</style><img src="Combined_Rendered_Sheet.svg">')
print(SW, SH, "content height", round(total_h), "rows", len(rows), "top", len(top))
