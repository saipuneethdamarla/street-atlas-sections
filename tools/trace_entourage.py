"""Trace entourage cut-outs into flat-colour vector regions (metres, origin bottom-centre).

Source: github.com/saipuneethdamarla/Architectural_Section_Rendering, entourage/cutouts.
The recolouring follows the flat house style in its tools/present-section.mjs.
Run with QGIS Python:  trace_entourage.py <entourage_dir> ../app/entourage.js
"""
import json, sys
import numpy as np
from PIL import Image, ImageFilter
from osgeo import gdal, ogr
gdal.UseExceptions()

# name: (trace height in px, sieve size in px)
ASSETS = {"veg_tembusu": (460, 8), "veg_ixora": (120, 4), "veg_grassclump": (120, 3),
          "vehfront_bus": (260, 8), "vehfront_motorbike": (200, 5),
          "ped_side_woman": (230, 5), "ped_back_2": (230, 5), "ped_front_3": (230, 5),
          "ped_side_man": (230, 5), "seated_side": (200, 5),
          "ped_front_1": (230, 5), "ped_mother_child": (230, 5), "cyclist_back": (230, 5), "cyclist_front": (230, 5),
          "vehfront_sedan": (190, 5), "vehback_sedan": (190, 5), "vehback_suv": (200, 5), "vehfront_van": (210, 6),
          "veg_frangipani": (330, 8), "veg_raintree": (420, 9)}


def repaint(rgb, category, height_m):
    r, g, b = (rgb[..., i].astype(float) for i in range(3))
    lum = .3 * r + .6 * g + .1 * b
    out = np.zeros(rgb.shape, float)
    if category == "vegetation" and height_m > 1.5:      # mint foliage, tan trunk
        out[:] = (192, 231, 217)
        out[lum < 120] = (153, 213, 191)
        out[lum < 65] = (128, 198, 174)
        trunk = (r > g * 1.04) & (g >= b) & (lum > 35) & (lum < 175)
        out[trunk] = (218, 197, 152)
        out[trunk & (lum < 105)] = (196, 170, 124)
    elif category == "vegetation":
        for i, v in enumerate((r, g, b)):
            out[..., i] = np.round((lum + (v - lum) * .8) / 36) * 36 * .9 + 25
    else:
        car = category == "vehicle"
        tone = (128 if car else 92) + np.round(lum / 52) * 52 * (.37 if car else .5)
        keep = .04 if car else .35
        for i, v in enumerate((r, g, b)):
            out[..., i] = tone + (v - lum) * keep + ((-3, 0, 3)[i] if car else 0)
    return np.clip(np.round(out), 0, 255).astype(np.uint8)


def polygons(label, sieve):
    h, w = label.shape
    ds = gdal.GetDriverByName("MEM").Create("", w, h, 1, gdal.GDT_Byte)
    band = ds.GetRasterBand(1)
    band.WriteArray(label)
    if sieve:
        gdal.SieveFilter(band, None, band, sieve, 4)
    vds = ogr.GetDriverByName("Memory").CreateDataSource("v")
    lyr = vds.CreateLayer("p", geom_type=ogr.wkbPolygon)
    lyr.CreateField(ogr.FieldDefn("dn", ogr.OFTInteger))
    gdal.Polygonize(band, None, lyr, 0, [])
    for f in lyr:
        dn = f.GetField("dn")
        if dn:
            g = f.GetGeometryRef().SimplifyPreserveTopology(0.9)
            rings = [[g.GetGeometryRef(i).GetPoint_2D(j) for j in range(g.GetGeometryRef(i).GetPointCount() - 1)]
                     for i in range(g.GetGeometryCount())]
            rings = [x for x in rings if len(x) >= 3]
            if rings:
                yield dn, rings, g.GetArea()


def trace(path, meta, px_h, sieve):
    im = Image.open(path).convert("RGBA")
    alpha = np.array(im)[..., 3]
    ys, xs = np.nonzero(alpha > 127)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    w = max(1, round(im.width * px_h / im.height))
    im = im.resize((w, px_h), Image.LANCZOS)
    arr = np.array(im)
    opaque = arr[..., 3] > 127
    rgb = Image.fromarray(arr[..., :3])
    cat, hm = meta["category"], meta["height_m"]
    if cat != "vegetation":
        rgb = rgb.filter(ImageFilter.MedianFilter(3))
    flat = repaint(np.array(rgb), cat, hm)
    # palette from visible pixels only, so the transparent background takes no colours
    k = 14 if cat == "vegetation" else 9
    q = Image.fromarray(flat[opaque][None, :, :]).quantize(colors=k, dither=Image.NONE)
    idx = np.zeros(opaque.shape, np.uint8)
    idx[opaque] = np.array(q)[0]
    pal = np.array(q.getpalette()[:k * 3]).reshape(-1, 3)
    label = np.where(opaque, idx + 1, 0).astype(np.uint8)
    s = hm / px_h
    def to_m(rings):
        return [[(round((x - w / 2) * s, 4), round((px_h - y) * s, 4)) for x, y in ring] for ring in rings]
    out = []
    # silhouette underlay closes hairline gaps between simplified neighbours (not for open foliage)
    if cat != "vegetation":
        base = [int(v) for v in np.median(flat[opaque], axis=0)]
        for _, rings, _a in polygons(opaque.astype(np.uint8), sieve):
            out.append({"c": base, "rings": to_m(rings)})
    for dn, rings, _a in sorted(polygons(label, sieve), key=lambda p: -p[2]):
        out.append({"c": [int(v) for v in pal[dn - 1]], "rings": to_m(rings)})
    sil = [to_m(rings)[0] for _, rings, a in polygons(opaque.astype(np.uint8), sieve) if a > 12]
    return {"w": round(w * s, 3), "h": hm, "polys": out, "sil": sil, "cat": cat}


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    manifest = json.load(open(src + "/manifest.json", encoding="utf-8"))
    data = {}
    for name, (px_h, sieve) in ASSETS.items():
        data[name] = trace(f"{src}/{manifest[name]['file']}", manifest[name], px_h, sieve)
        d = data[name]
        print(f"{name}: {d['w']} x {d['h']} m, regions={len(d['polys'])}, vertices={sum(len(r) for p in d['polys'] for r in p['rings'])}")
    body = json.dumps(data, separators=(",", ":"))
    open(dst, "w", encoding="utf-8", newline="\n").write(
        "/* Entourage traced from AI-generated cut-outs; see app/ENTOURAGE.md. Plant names are not verified species. */\n"
        "(function (r) { var d = " + body + ";\n"
        'if (typeof module !== "undefined" && module.exports) module.exports = d; else r.SS_ENTOURAGE = d;\n'
        '})(typeof globalThis !== "undefined" ? globalThis : this);\n')
