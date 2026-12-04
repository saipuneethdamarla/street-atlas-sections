/* Street Section and Plan: turns one site description (see templates/site_template.json) into a
 * section + plan sheet (SVG, DXF), a dimensional schedule (CSV) and a checking report.
 * Runs in the browser or in Node. No dependencies. MIT licence.
 * Geometry is in metres; sheet sizes are given in paper millimetres and scaled. */
(function (root) {
  "use strict";
  const isNode = typeof module !== "undefined" && module.exports;
  const DXF = isNode ? require("./dxf.js") : root.SSDXF;
  const ART = () => (isNode ? require("./entourage.js") : root.SS_ENTOURAGE) || {};
  const PLAN = isNode ? require("./plansymbols.js") : root.SSPLAN;

  // ------------------------------------------------------------------ vocabulary
  const C = {
    ink: [66, 71, 77], grey: [108, 113, 119], light: [205, 207, 210], white: [255, 255, 255],
    ped: [69, 97, 166], pedPlan: [242, 228, 204], pedBand: [125, 146, 197],
    green: [143, 208, 188], greenPlan: [218, 237, 213], greenBand: [133, 188, 170],
    road: [212, 215, 217], roadPlan: [211, 214, 216], vehBand: [180, 184, 190],
    cycle: [205, 140, 112], cyclePlan: [238, 208, 190], cycleBand: [196, 140, 116],
    water: [120, 170, 205], waterPlan: [196, 222, 238], waterBand: [112, 160, 196],
    outer: [122, 158, 181], mass: [226, 227, 224], massPlan: [202, 204, 206], cut: [150, 151, 150],
    red: [200, 40, 30], lamp: [172, 177, 181], dark: [60, 62, 66], treeO: [143, 208, 188], treeI: [168, 220, 204],
    trunk: [214, 150, 96], people: [[110, 134, 196], [214, 138, 100], [214, 180, 84], [150, 122, 172], [84, 150, 132]],
  };
  const ZONES = {
    footpath: ["Footpath", "PEDESTRIAN", "ped"], plaza: ["Plaza / forecourt", "PEDESTRIAN", "ped"],
    shared: ["Shared space", "PEDESTRIAN", "ped"], bus_stop: ["Bus stop", "PEDESTRIAN", "ped"],
    planting: ["Planting strip", "GREEN", "green"], verge: ["Grass verge", "GREEN", "green"],
    median: ["Median", "GREEN", "green"], cycle_track: ["Cycle track", "CYCLE", "cycle"],
    carriageway: ["Carriageway", "VEHICLE", "road"], bus_lane: ["Bus lane", "VEHICLE", "road"],
    parking: ["Parking", "VEHICLE", "road"], water: ["Water", "WATER", "water"],
    setback: ["Setback", "PRIVATE", "ped"],
  };
  // item type -> [label, default cut-out, layer]
  const ITEMS = {
    tree: ["Tree", "veg_tembusu", "L-TREE"], shrub: ["Shrub", "veg_ixora", "L-SHRUB"],
    grass: ["Grass clump", "veg_grassclump", "L-SHRUB"], person: ["Person", "ped_front_3", "V-HUMAN"],
    seated: ["Seated person", "seated_side", "V-HUMAN"], cyclist: ["Cyclist", "cyclist_back", "V-VEHICLE"],
    car: ["Car", "vehback_sedan", "V-VEHICLE"], van: ["Van", "vehfront_van", "V-VEHICLE"],
    bus: ["Bus", "vehfront_bus", "V-VEHICLE"], motorcycle: ["Motorcycle", "vehfront_motorbike", "V-VEHICLE"],
    streetlight: ["Streetlight", null, "U-UTILITY"], bollard: ["Bollard", null, "U-FURNITURE"],
    bench: ["Bench", null, "U-FURNITURE"], shelter: ["Shelter", null, "U-FURNITURE"],
    signal: ["Traffic signal", null, "U-UTILITY"], hydrant: ["Fire hydrant", null, "U-UTILITY"],
  };
  const VARIANTS = {
    tree: { tembusu: "veg_tembusu", frangipani: "veg_frangipani", raintree: "veg_raintree" },
    car: { sedan: "vehback_sedan", suv: "vehback_suv", front: "vehfront_sedan" },
    cyclist: { back: "cyclist_back", front: "cyclist_front" },
    person: { standing: "ped_front_3", walking: "ped_side_man", woman: "ped_side_woman", back: "ped_back_2", family: "ped_mother_child", front: "ped_front_1" },
  };
  const PLAN_LENGTH = { car: 4.5, van: 5.2, bus: 12, motorcycle: 2.1, cyclist: 1.8 };
  const LAYERS = [
    ["A-BUILDING", [35, 35, 35], 50], ["A-FACADE", [95, 95, 95], 18], ["A-FLOOR", [110, 110, 110], 13],
    ["A-HATCH", [200, 200, 200], 5], ["A-SETBACK", [130, 90, 70], 13], ["A-DIM", [45, 45, 45], 13],
    ["A-TEXT", [20, 20, 20], 18], ["A-TEXT-W", [255, 255, 255], 25], ["A-TEXT-G", [108, 113, 119], 13],
    ["A-TITLE", [66, 71, 77], 25], ["A-SECTION", [200, 40, 30], 35], ["R-ROAD", [60, 55, 50], 35],
    ["R-LANE", [190, 150, 20], 25], ["R-KERB", [40, 40, 40], 35], ["P-SIDEWALK", [150, 135, 110], 9],
    ["P-CYCLE", [150, 80, 60], 18], ["L-GREEN", [85, 125, 60], 18], ["L-TREE", [65, 110, 50], 13],
    ["L-SHRUB", [80, 120, 55], 9], ["L-WATER", [70, 120, 160], 18], ["U-FURNITURE", [80, 70, 55], 25],
    ["U-UTILITY", [55, 55, 75], 25], ["V-VEHICLE", [75, 75, 80], 13], ["V-HUMAN", [105, 100, 95], 13],
  ];
  const SURFACE_LAYER = { ped: "P-SIDEWALK", green: "L-GREEN", road: "R-ROAD", cycle: "P-CYCLE", water: "L-WATER" };
  const PAPERS = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
  const CLASSES = { A: "verified", B: "estimated", C: "assumed" };

  // ------------------------------------------------------------------ checking
  const num = (v) => typeof v === "number" && isFinite(v);
  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const round = (v, n = 3) => Math.round(v * 10 ** n) / 10 ** n;

  function check(site) {
    const errors = [], warnings = [], missing = [];
    const need = (what, obj, cls, src) => {
      if (!has(CLASSES, cls)) errors.push(`${what}: give a reliability class "A", "B" or "C".`);
      else if (cls === "A" && !String(src || "").trim()) errors.push(`${what}: class A (verified) needs a "source", for example the survey or tape measurement.`);
    };
    if (!obj(site)) return { errors: ["The site file is empty or is not a site description."], warnings, missing };
    if (["zones", "items", "notes"].some((k) => site[k] != null && !Array.isArray(site[k]))) errors.push('"zones", "items" and "notes" must be lists.');
    else if ((site.zones || []).concat(site.items || []).some((v) => !obj(v))) errors.push("Every zone and item must be an object.");
    ["buildings", "plan", "sheet", "overall"].forEach((k) => { if (site[k] != null && !obj(site[k])) errors.push(`"${k}" must be an object.`); });
    if (Object.values(obj(site.buildings) ? site.buildings : {}).some((v) => v != null && !obj(v))) errors.push("Each building must be an object.");
    if (errors.length) return { errors, warnings, missing };
    if (!String(site.title || "").trim()) errors.push('Give the site a "title".');
    const zones = Array.isArray(site.zones) ? site.zones : [];
    if (!zones.length) errors.push('Add at least one zone to "zones".');
    zones.forEach((z, i) => {
      const n = `Zone ${i + 1} (${z.name || "unnamed"})`;
      if (!has(ZONES, z.type)) errors.push(`${n}: "type" must be one of ${Object.keys(ZONES).join(", ")}.`);
      if (!num(z.width) || z.width <= 0 || z.width > 200) errors.push(`${n}: "width" must be a number of metres between 0 and 200.`);
      need(`${n} width`, z, z.class, z.source);
      if (z.level != null) {
        if (!num(z.level) || Math.abs(z.level) > 3) errors.push(`${n}: "level" must be metres relative to the road, between -3 and 3.`);
        need(`${n} level`, z, z.levelClass || "C", z.source);
      }
    });
    const W = round(zones.reduce((s, z) => s + (num(z.width) ? z.width : 0), 0));
    if (site.overall && num(site.overall.width)) {
      need("Overall width", site.overall, site.overall.class, site.overall.source);
      const diff = round(W - site.overall.width);
      if (Math.abs(diff) > 0.005) warnings.push(`Zone widths add up to ${W} m but the stated overall width is ${site.overall.width} m (difference ${diff > 0 ? "+" : ""}${diff} m). Nothing has been adjusted; check the measurements.`);
    } else missing.push("No independent overall width was given, so the zone widths cannot be cross-checked.");
    ["left", "right"].forEach((side) => {
      const b = (site.buildings || {})[side];
      if (!b) { missing.push(`No building on the ${side} side (drawn as an open edge).`); return; }
      const n = `${side} building (${b.name || "unnamed"})`;
      if (b.depth != null && !(num(b.depth) && b.depth >= 1 && b.depth <= 100)) errors.push(`The ${n}: "depth" must be between 1 and 100 m.`);
      if (b.floors != null && !Array.isArray(b.floors)) errors.push(`The ${n}: "floors" must be a list of heights.`);
      if (b.height == null || b.height === "") missing.push(`Height of the ${n} is not known: drawn as a dashed outline without a dimension.`);
      else {
        if (!num(b.height) || b.height <= 0 || b.height > 1000) errors.push(`The ${n}: "height" must be a number of metres.`);
        need(`Height of the ${n}`, b, b.class, b.source);
      }
      if (!Array.isArray(b.profile) || b.profile.length < 2) missing.push(`No facade profile for the ${n}: drawn as plain massing only. Trace the facade from site photographs.`);
      else if (!b.profile.every((p) => Array.isArray(p) && num(p[0]) && num(p[1]))) errors.push(`The ${n}: "profile" must be a list of [offset, height] pairs in metres.`);
    });
    (site.items || []).forEach((it, i) => {
      const n = `Item ${i + 1} (${it.type})`;
      if (!has(ITEMS, it.type)) errors.push(`${n}: unknown "type". Use one of ${Object.keys(ITEMS).join(", ")}.`);
      if (num(it.height) && !(it.height > 0 && it.height <= 100)) errors.push(`${n}: "height" must be between 0 and 100 m.`);
      if (!num(it.at)) errors.push(`${n}: "at" (metres from the left building face) is required.`);
      else if (it.at < -0.001 || it.at > W + 0.001) warnings.push(`${n}: "at" ${it.at} m is outside the street width of ${W} m.`);
      ["height", "width", "arm", "along", "spacing", "length"].forEach((k) => { if (it[k] != null && !num(it[k])) errors.push(`${n}: "${k}" must be a number.`); });
      if (it.spacing != null && !(it.spacing >= 0.3)) errors.push(`${n}: "spacing" must be at least 0.3 m.`);
      if (it.variant && has(VARIANTS, it.type) && !has(VARIANTS[it.type], it.variant)) warnings.push(`${n}: unknown variant "${it.variant}", the default is used.`);
    });
    const plan = site.plan || {};
    ["cutAt", "north"].forEach((k) => { if (plan[k] != null && !num(plan[k])) errors.push(`"plan.${k}" must be a number.`); });
    zones.forEach((z) => { if (z.lanes != null && !(Number.isInteger(z.lanes) && z.lanes >= 1 && z.lanes <= 12)) errors.push(`"lanes" must be a whole number from 1 to 12.`); });
    if (num((site.sheet || {}).scale) && !(site.sheet.scale >= 10 && site.sheet.scale <= 5000)) errors.push('"sheet.scale" must be between 10 and 5000, or "auto".');
    if (plan.length != null && !(num(plan.length) && plan.length >= 5 && plan.length <= 200)) errors.push('"plan.length" must be between 5 and 200 m.');
    if (!String(site.view || "").trim()) missing.push('Viewing direction of the section ("view") is not recorded.');
    if (plan.north == null) missing.push('North direction ("plan.north") is not recorded, so no north arrow is drawn.');
    if (!zones.some((z) => z.level != null)) missing.push("No surface levels recorded: the section is drawn flat.");
    if (!zones.some((z) => z.class === "A")) warnings.push("No width is class A (verified). The drawing is not a measured survey.");
    return { errors, warnings, missing, width: W };
  }

  // ------------------------------------------------------------------ drawing list
  function Draw() {
    const d = { entities: [], blocks: {}, used: new Set() };
    d.poly = (layer, pts, closed, fill, opt) => {
      if (fill) d.entities.push({ t: "fill", layer: "A-HATCH", rings: [pts], color: fill });
      if (layer) d.entities.push(Object.assign({ t: "poly", layer, pts, closed: closed !== false }, opt));
    };
    d.rect = (layer, x0, y0, x1, y1, fill, opt) => d.poly(layer, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true, fill, opt);
    d.line = (layer, a, b, opt) => d.poly(layer, [a, b], false, null, opt);
    d.circle = (layer, c, r, fill, stroke) => {
      if (fill) {
        const pts = [];
        for (let i = 0; i < 28; i++) pts.push([c[0] + r * Math.cos(i / 28 * 2 * Math.PI), c[1] + r * Math.sin(i / 28 * 2 * Math.PI)]);
        d.entities.push({ t: "fill", layer: "A-HATCH", rings: [pts], color: fill });
      }
      d.entities.push({ t: "circle", layer, c, r, color: stroke });
    };
    d.text = (layer, p, h, s, align, rot, bold) => d.entities.push({ t: "text", layer, p, h, s: String(s), align: align || "c", rot: rot || 0, bold: !!bold });
    d.asset = (name, layer, x, y, height, mirror) => {
      const a = ART()[name];
      if (!a) return false;
      const block = "SS_" + name.toUpperCase();
      if (!d.blocks[block]) {
        const es = a.polys.map((p) => ({ t: "fill", layer: "0", rings: p.rings, color: p.c }));
        (a.sil || []).forEach((ring) => es.push({ t: "poly", layer: "0", pts: ring, closed: true, color: [120, 125, 130], hair: true }));
        d.blocks[block] = es;
      }
      const s = (height || a.h) / a.h;
      d.entities.push({ t: "insert", layer, name: block, p: [x, y], sx: mirror ? -s : s, sy: s, rot: 0 });
      return true;
    };
    // a top-view symbol; one that crosses the plan edge (window = [yMin, yMax]) is trimmed and drawn as loose regions
    d.symbol = (name, layer, x, y, sx, sy, rot, window) => {
      const s = PLAN.symbol(name);
      if (!s) return false;
      const a = rot * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
      const place = ([u, v]) => [x + u * sx * c - v * sy * n, y + u * sx * n + v * sy * c];
      const [u0, v0, u1, v1] = s.bounds;
      const ys = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((q) => place(q)[1]);
      if (window && (Math.min(...ys) < window[0] || Math.max(...ys) > window[1])) {
        s.polys.forEach((q) => {
          const ring = trim(q.rings[0].map(place), window);
          if (ring.length > 2) d.entities.push({ t: "fill", layer, rings: [ring], color: q.c });
        });
        s.edges.forEach((e) => {
          const ring = trim(e.map(place), window);
          if (ring.length > 2) d.entities.push({ t: "poly", layer, pts: ring, closed: true, color: s.edge, hair: true });
        });
        return true;
      }
      const block = "SS_PLAN_" + name.toUpperCase();
      if (!d.blocks[block]) {
        const fills = s.polys.map((q) => ({ t: "fill", layer: "0", rings: q.rings, color: q.c }));
        const lines = s.edges.map((e) => ({ t: "poly", layer: "0", pts: e, closed: true, color: s.edge, hair: true }));
        d.blocks[block] = s.under ? lines.concat(fills) : fills.concat(lines);
      }
      d.entities.push({ t: "insert", layer, name: block, p: [x, y], sx, sy, rot });
      return true;
    };
    return d;
  }
  function trim(ring, [low, high]) {          // keeps the part of a region between two horizontal lines
    const half = (pts, y, keep) => {
      const out = [];
      pts.forEach((q, i) => {
        const r = pts[(i + 1) % pts.length], a = keep(q[1]), b = keep(r[1]);
        if (a) out.push(q);
        if (a !== b) out.push([q[0] + (r[0] - q[0]) * (y - q[1]) / (r[1] - q[1]), y]);
      });
      return out;
    };
    return half(half(ring, low, (v) => v >= low), high, (v) => v <= high);
  }

  const textWidth = (s, h, caps) => String(s).length * h * (caps ? 0.98 : 0.8);
  function wrap(s, h, width) {
    const lines = []; let line = "";
    String(s).split(/\s+/).forEach((w) => {
      const next = line ? line + " " + w : w;
      if (line && textWidth(next, h, next === next.toUpperCase()) > width) { lines.push(line); line = w; } else line = next;
    });
    if (line) lines.push(line);
    return lines;
  }

  // ------------------------------------------------------------------ model
  function model(site) {
    const zones = []; let x = 0;
    site.zones.forEach((z) => {
      const t = ZONES[z.type];
      zones.push(Object.assign({}, z, { x0: x, x1: x + z.width, name: z.name || t[0], cat: t[1], look: t[2], lv: z.level || 0 }));
      x += z.width;
    });
    const W = x, b = site.buildings || {};
    const side = (name) => {
      const s = b[name];
      if (!s) return null;
      const known = num(s.height);
      return Object.assign({ depth: 5 }, s, { side: name, known, drawH: known ? s.height : 7, face: name === "left" ? 0 : W, dir: name === "left" ? 1 : -1 });
    };
    const plan = Object.assign({ length: 20 }, site.plan);
    if (!num(plan.cutAt)) plan.cutAt = plan.length / 2;
    const items = (site.items || []).map((i) => Object.assign({}, i));
    const figures = [];
    if (site.illustrate !== false) zones.forEach((z) => {      // scale figures only: never site features
      if ((site.items || []).some((i) => num(i.at) && i.at >= z.x0 && i.at <= z.x1)) return;
      const mid = (z.x0 + z.x1) / 2, add = (o) => figures.push(Object.assign({ figure: true }, o));
      if (z.cat === "PEDESTRIAN" && z.width >= 1) {
        add({ type: "person", variant: "walking", at: z.x0 + z.width * 0.35 });
        if (z.width >= 2.5) add({ type: "person", variant: "back", at: z.x0 + z.width * 0.68, along: plan.cutAt + 2.5 });
      } else if (z.type === "carriageway" && z.width >= 2.5) add({ type: "car", at: mid });
      else if (z.type === "parking" && z.width >= 2.1) add({ type: "car", variant: "suv", at: mid });
      else if (z.type === "bus_lane" && z.width >= 3) add({ type: "bus", at: mid });
      else if (z.type === "cycle_track" && z.width >= 1) add({ type: "cyclist", at: mid });
      else if (z.cat === "GREEN" && z.width >= 0.8) add({ type: "shrub", at: mid });
    });
    return { site, zones, W, left: side("left"), right: side("right"), plan, items: items.concat(figures), figures: figures.length };
  }
  const zoneAt = (m, x) => m.zones.find((z) => x >= z.x0 - 1e-6 && x <= z.x1 + 1e-6) || m.zones[0];
  const assetFor = (it) => (has(VARIANTS, it.type) && has(VARIANTS[it.type], it.variant) ? VARIANTS[it.type][it.variant] : ITEMS[it.type][1]);
  function itemHeight(it) {
    if (num(it.height)) return it.height;
    const a = ART()[assetFor(it)];
    if (a) return a.h;
    return { streetlight: 8, bollard: 0.9, bench: 0.8, shelter: 3, signal: 3.2, hydrant: 0.65 }[it.type] || 1;
  }

  // ------------------------------------------------------------------ section
  function sectionItem(d, m, it, y) {
    const x = it.at, h = itemHeight(it), layer = ITEMS[it.type][2], name = assetFor(it);
    if (name) { d.asset(name, layer, x, y, h, it.mirror); return; }
    if (it.type === "streetlight") {
      const arm = num(it.arm) ? it.arm : 1.8, end = x + arm;
      d.poly(layer, [[x - 0.11, y], [x + 0.11, y], [x + 0.065, y + h], [x - 0.065, y + h]], true, C.lamp);
      d.rect(layer, x - 0.18, y, x + 0.18, y + 0.35, C.lamp);
      if (arm) {
        d.line(layer, [x, y + h - 0.38], [end, y + h - 0.2]);
        d.rect(layer, Math.min(end, end + Math.sign(arm) * 0.5), y + h - 0.28, Math.max(end, end + Math.sign(arm) * 0.5), y + h - 0.12, C.lamp);
      }
    } else if (it.type === "bollard") {
      d.rect(layer, x - 0.08, y, x + 0.08, y + h, C.white);
      d.rect(layer, x - 0.09, y + h * 0.72, x + 0.09, y + h * 0.84, C.dark);
    } else if (it.type === "bench") {
      d.rect(layer, x - 0.28, y + 0.4, x + 0.28, y + 0.48, C.trunk);
      d.line(layer, [x - 0.2, y], [x - 0.2, y + 0.4]); d.line(layer, [x + 0.2, y], [x + 0.2, y + 0.4]);
      d.line(layer, [x + 0.26, y + 0.48], [x + 0.34, y + h]);
    } else if (it.type === "shelter") {
      const w = num(it.width) ? it.width : 3;
      d.rect(layer, x, y + h - 0.14, x + w, y + h, C.dark);
      [x + 0.2, x + w - 0.2].forEach((px) => d.rect(layer, px - 0.05, y, px + 0.05, y + h - 0.14, C.dark));
    } else if (it.type === "signal") {
      d.rect(layer, x - 0.05, y, x + 0.05, y + h - 0.8, C.lamp);
      d.rect(layer, x - 0.17, y + h - 0.8, x + 0.17, y + h, C.dark);
      [[0.15, C.red], [0.4, [230, 180, 40]], [0.65, [70, 150, 90]]].forEach(([k, c]) => d.circle(layer, [x, y + h - k], 0.08, c));
    } else if (it.type === "hydrant") {
      d.rect(layer, x - 0.13, y, x + 0.13, y + h * 0.82, C.red);
      d.rect(layer, x - 0.2, y + h * 0.45, x + 0.2, y + h * 0.65, C.red);
      d.circle(layer, [x, y + h * 0.84], 0.1, C.red);
    }
  }

  /* All sheet positions below are "reference pixels": the house sheet is 2000 px along its long side. */
  function building(d, m, b, P) {
    const back = b.face - b.dir * b.depth, x0 = Math.min(back, b.face), x1 = Math.max(back, b.face), H = b.drawH;
    const label = (b.name || (b.side === "left" ? "Building, left" : "Building, right")).toUpperCase();
    const solid = Math.min(num(b.wall) ? b.wall : 0.5, b.depth);
    if (!b.known) {
      d.rect("A-BUILDING", x0, 0, x1, H, null, { dashed: true });
    } else if (b.profile && b.profile.length > 1) {
      const inner = b.face - b.dir * solid;
      d.rect("A-BUILDING", Math.min(back, inner), 0, Math.max(back, inner), H, C.mass);
      const pts = [[inner, 0]].concat(b.profile.map(([o, y]) => [b.face + b.dir * o, Math.max(0, Math.min(H, y))]), [[inner, H]]);
      d.poly("A-BUILDING", pts, true, C.cut);
    } else {
      d.rect("A-BUILDING", x0, 0, x1, H, C.mass);
      d.rect("A-BUILDING", Math.min(b.face, b.face - b.dir * 0.3), 0, Math.max(b.face, b.face - b.dir * 0.3), H, C.cut);
    }
    (b.floors || []).filter((y) => num(y) && y > 0 && y < H).forEach((y) => d.line("A-FLOOR", [x0, y], [b.face - b.dir * solid, y]));
    // break line where the drawing cuts the building off
    const q = P(12), mid = H * 0.62;
    d.poly("A-BUILDING", [[back, -P(20)], [back, mid - q], [back + q, mid - q / 3], [back - q, mid + q / 3], [back, mid + q], [back, H + P(32)]], false);
    const cx = (back + b.face) / 2 + b.dir * b.depth * 0.08, room = b.depth * 0.62;
    const h = P(13), lines = wrap(label, h, room).slice(0, 3);
    let y = Math.max(H * 0.52, P(40)) + (lines.length - 1) * P(11);
    lines.forEach((s) => { bandText(d, "A-TITLE", cx, y, h, s, room, true) || d.text("A-TITLE", [cx, y], h * 0.6, s, "c", 0, true); y -= P(23); });
    const sub = !b.known ? "height not known" : !b.profile ? "massing only" : "";
    if (sub) bandText(d, "A-TEXT-G", cx, y - P(3), P(8.5), sub, room);
    if (b.known) {
      const x = back + b.dir * Math.min(b.depth * 0.16, P(110));
      d.entities.push({ t: "dim", layer: "A-DIM", p1: [x, 0], p2: [x, H], at: x, vertical: true, cls: b.class });
    }
  }

  function bandText(d, layer, cx, y, h, s, width, bold) {
    // fits a label into a band: draws it as is or slightly smaller, otherwise reports that it does not fit
    const w = textWidth(s, h, /[A-Z]/.test(s) && s === s.toUpperCase());
    if (w <= width) d.text(layer, [cx, y], h, s, "c", 0, bold);
    else if (w * 0.68 <= width) d.text(layer, [cx, y], h * width / w, s, "c", 0, bold);
    else return false;
    return true;
  }

  // distance beyond the section line of the nearest visible position, or null if it is behind the viewer
  function beyond(it, plan) {
    let z = num(it.along) ? it.along : plan.cutAt;
    const from = plan.cutAt - 0.6;
    if (num(it.spacing)) { z %= it.spacing; if (z < from) z += Math.ceil((from - z) / it.spacing) * it.spacing; if (z > plan.length) return null; }
    return z < from ? null : Math.max(0, z - plan.cutAt);
  }

  // ------------------------------------------------------------------ layout
  const SCALES = [50, 75, 100, 125, 150, 200, 250, 500, 750, 1000];
  const SKY_TOP = 131, BAND = 115, TO_PLAN = 415;
  /* "auto" paper: a sheet 841 mm wide whose height follows the content, so no space is left empty and the
   * street, not the building context, leads the drawing. A named paper keeps its standard size. */
  function fitSheet(m, site) {
    const want = site.sheet || {}, dimsBelow = want.bottomDimensions !== false;
    const u = 841 / 2000, area = [48, 2000 - 404], room = area[1] - area[0];
    const sides = (m.left ? 3 : 0) + (m.right ? 3 : 0);
    const make = (S) => {
      const px = (metres) => metres * 1000 / S / u;
      const top = Math.max(3, m.left ? m.left.drawH : 0, m.right ? m.right.drawH : 0, ...m.items.map(itemHeight));
      const need = SKY_TOP + 24 + BAND + TO_PLAN + (dimsBelow ? 112 : 30) + px(top) + px(m.plan.length) + 30;
      const H = Math.ceil(Math.max(need, 1200)), h = Math.ceil(H * u);
      return { S, paper: `841 x ${h} mm`, w: 841, h, u, W: 2000, H: h / u, area, px, top, spare: h / u - need + 30, dimsBelow,
        fits: px(m.W + sides) <= room - 120, share: px(m.W) / room };
    };
    if (num(want.scale)) return make(want.scale);
    const usable = SCALES.map(make).filter((s) => s.fits && s.share <= 0.68);
    const leading = usable.filter((s) => s.share >= 0.42);
    return leading[leading.length - 1] || usable[0] || make(SCALES[SCALES.length - 1]);
  }

  function chooseSheet(m, site) {
    const want = site.sheet || {};
    if (!has(PAPERS, want.paper)) return fitSheet(m, site);
    const paper = want.paper;
    const dimsBelow = want.bottomDimensions !== false;
    const make = (portrait, S) => {
      const [a, b] = PAPERS[paper], w = portrait ? a : b, h = portrait ? b : a;
      const u = Math.max(w, h) / 2000, W = w / u, H = h / u;     // u = mm per reference pixel
      const area = [48, W - 404], px = (metres) => metres * 1000 / S / u;
      const items = m.items.map(itemHeight);
      const top = Math.max(3, m.left ? m.left.drawH : 0, m.right ? m.right.drawH : 0, ...items);
      const spare = H - (SKY_TOP + 24 + BAND + TO_PLAN + (dimsBelow ? 112 : 30)) - px(top) - px(m.plan.length);
      const sides = (m.left ? 3 : 0) + (m.right ? 3 : 0);
      const fits = spare >= 0 && px(m.W + sides) <= area[1] - area[0] - 120;
      return { S, paper, w, h, u, W, H, area, px, top, spare, fits, dimsBelow };
    };
    const scales = num(want.scale) ? [want.scale] : SCALES;
    // without a stated orientation, the one that allows the larger drawing is used (landscape if equal)
    const turns = want.orientation === "portrait" ? [true] : want.orientation === "landscape" ? [false] : [false, true];
    for (const S of scales) for (const t of turns) { const s = make(t, S); if (s.fits) return s; }
    return make(turns[0], scales[scales.length - 1]);
  }

  function sheet(site) {
    const report = check(site);
    if (report.errors.length) return { report };
    const m = model(site), sh = chooseSheet(m, site), S = sh.S;
    const P = (v) => v * sh.u * S / 1000;                          // reference pixels -> model metres
    if (!sh.fits) report.warnings.push(`The drawing does not fit ${sh.paper} at 1:${S}. Choose a larger paper or a smaller scale, or leave both on "auto".`);
    const spare = Math.max(0, sh.spare);
    const inMM = (site.sheet || {}).dimensions !== "m";
    const fmt = (v) => (inMM ? String(Math.round(v * 1000)) : v.toFixed(2));
    const d = Draw();
    const W = m.W;
    const x0 = W / 2 - P((sh.area[0] + sh.area[1]) / 2);           // left paper edge: zones centred in the drawing area
    const X = (v) => x0 + P(v), Yp = (v) => -P(v);                // reference pixel position -> model
    const left = X(sh.area[0]), right = X(sh.area[1]);

    // buildings are drawn out towards the sheet edges; the extra extent is drawing, not measurement
    let widened = false;
    if ((site.sheet || {}).fill !== false) [m.left, m.right].forEach((b) => {
      if (!b) return;
      const room = (b.dir > 0 ? -left : right - W) - P(62);
      if (room > b.depth) { b.depth = room; widened = true; }
    });

    // title block
    const title = `SECTION A-A AND PLAN - ${site.title}${site.location ? ", " + site.location : ""}`.toUpperCase();
    const fitH = (s, h, width) => Math.min(h, width / textWidth(s, 1, true));
    d.text("A-TITLE", [X(69), Yp(58)], fitH(title, P(20), P(sh.area[1] - 69)), title, "l", 0, true);
    const sub = ["DRAWING 01 - SECTION A-A", "DRAWING 02 - PLAN", `ALL DIMENSIONS IN ${inMM ? "MM" : "M"}`, `1:${S} AT ${sh.paper}`]
      .concat(site.author ? [site.author.toUpperCase()] : [], site.date ? [site.date] : []).join("   ·   ");
    d.text("A-TEXT-G", [X(69), Yp(87)], fitH(sub, P(9), P(sh.area[1] - 69)), sub, "l");
    d.text("A-TITLE", [X(69), Yp(115)], P(12.5), "DRAWING 01 - SECTION A-A", "l", 0, true);

    // ---- section
    const ground = SKY_TOP + 24 + spare * 0.7 + sh.px(sh.top);     // ground line, reference pixels
    const GY = Yp(ground);
    const skyH = P(ground - SKY_TOP);
    for (let i = 0; i < 24; i++) {
      const t = (i / 23) ** 0.8, c = [219, 235, 246].map((a, j) => Math.round(a + ([254, 254, 254][j] - a) * t));
      d.rect(null, left, GY + skyH * i / 24, right, GY + skyH * (i + 1) / 24 + P(0.4), c);
    }
    const shift = (list, from) => {                              // move section geometry to the ground line
      for (let i = from; i < list.length; i++) {
        const e = list[i], mv = (p) => [p[0], p[1] + GY];
        if (e.pts) e.pts = e.pts.map(mv);
        if (e.rings) e.rings = e.rings.map((r) => r.map(mv));
        if (e.c) e.c = mv(e.c);
        if (e.p) e.p = mv(e.p);
        if (e.p1) { e.p1 = mv(e.p1); e.p2 = mv(e.p2); }
      }
    };
    const mark = d.entities.length;
    const depth = P(BAND);
    const surface = (z) => Math.max(-1.5, Math.min(1.5, z.lv));
    d.rect(null, left, -depth, 0, 0, C.outer);
    d.rect(null, W, -depth, right, 0, C.outer);
    m.zones.forEach((z) => d.rect(null, z.x0, -depth, z.x1, surface(z), { ped: C.ped, green: C.green, road: C.road, cycle: C.cycle, water: C.water }[z.look]));
    m.zones.concat([{ x0: W }]).forEach((z) => d.rect(null, z.x0 - P(0.9), -depth, z.x0 + P(0.9), -P(3), C.white));
    [m.left, m.right].forEach((b) => b && building(d, m, b, P));
    const heavy = (a, b) => d.entities.push({ t: "fill", layer: "A-HATCH", color: [24, 26, 28], rings: [[[a[0] - P(1.8), a[1] - P(1.8)], [b[0] + P(1.8), b[1] - P(1.8)], [b[0] + P(1.8), b[1] + P(1.8)], [a[0] - P(1.8), a[1] + P(1.8)]]] });
    const profile = [{ x0: left, x1: 0, y: 0 }].concat(m.zones.map((z) => ({ x0: z.x0, x1: z.x1, y: surface(z), layer: SURFACE_LAYER[z.look] })), [{ x0: W, x1: right, y: 0 }]);
    profile.forEach((s, i) => {
      heavy([s.x0, s.y], [s.x1, s.y]);
      d.line(s.layer || "R-KERB", [s.x0, s.y], [s.x1, s.y]);
      const prev = profile[i - 1];
      if (prev && prev.y !== s.y) { heavy([s.x0, Math.min(prev.y, s.y)], [s.x0, Math.max(prev.y, s.y)]); d.line("R-KERB", [s.x0, prev.y], [s.x0, s.y]); }
    });
    m.zones.forEach((z) => {
      if (z.level != null) bandText(d, z.look === "ped" || z.look === "cycle" ? "A-TEXT-W" : "A-TEXT", (z.x0 + z.x1) / 2, -depth / 2, P(8.5), `${z.lv >= 0 ? "+" : ""}${fmt(z.lv)} (${z.levelClass || "C"})`, z.width - P(6));
    });
    const seen = m.items.filter((it) => it.section !== false && beyond(it, m.plan) !== null);
    seen.sort((a, b) => beyond(b, m.plan) - beyond(a, m.plan) || itemHeight(b) - itemHeight(a)).forEach((it) => {
      sectionItem(d, m, it, surface(zoneAt(m, it.at)));
      if (it.label) d.text("A-TEXT-G", [it.at + (it.type === "shelter" ? (num(it.width) ? it.width : 3) / 2 : 0), surface(zoneAt(m, it.at)) + itemHeight(it) + P(14)], P(8.5), it.label);
    });
    shift(d.entities, mark);

    // zone blocks, category bands, overall width
    const B = ground + BAND;
    [0].concat(m.zones.map((z) => z.x1)).forEach((x) => d.line("A-SETBACK", [x, Yp(B + 4)], [x, Yp(B + 106)], { color: C.light }));
    m.zones.forEach((z) => {
      const cx = (z.x0 + z.x1) / 2, room = z.width - P(8);
      const value = fmt(z.width);
      const names = wrap(z.name.toUpperCase(), P(9.5), room);
      if (names.length <= 2 && names.every((s) => textWidth(s, P(9.5), true) * 0.68 <= room) && textWidth(value, P(15.5)) * 0.68 <= room) {
        names.forEach((s, i) => bandText(d, "A-TITLE", cx, Yp(B + 30 - (names.length - 1) * 7 + i * 14), P(9.5), s, room));
        bandText(d, "A-TITLE", cx, Yp(B + 64), P(15.5), value, room);
        let y = B + 88;
        if (z.use) wrap(z.use, P(8), room).slice(0, 2).forEach((s) => { bandText(d, "A-TEXT-G", cx, Yp(y), P(8), s, room); y += 12; });
        d.text("A-TEXT-G", [cx, Yp(y + 1)], P(7.5), `(${z.class})`);
      } else {
        const h = Math.min(P(9), z.width * 0.34);
        d.text("A-TITLE", [cx - h * 0.8, Yp(B + 56)], h, z.name.toUpperCase().slice(0, 18), "c", 90);
        d.text("A-TITLE", [cx + h * 0.9, Yp(B + 56)], h, `${value} (${z.class})`, "c", 90);
      }
      const band = { PEDESTRIAN: C.pedBand, GREEN: C.greenBand, VEHICLE: C.vehBand, CYCLE: C.cycleBand, WATER: C.waterBand, PRIVATE: C.cut }[z.cat];
      d.rect(null, z.x0 + P(1), Yp(B + 153), z.x1 - P(1), Yp(B + 128), band);
      const catH = Math.min(P(9.5), (z.width - P(4)) / textWidth(z.cat, 1, true));
      if (catH >= P(5.5)) d.text("A-TEXT-W", [cx, Yp(B + 140.5)], catH, z.cat, "c", 0, true);
    });
    d.entities.push({ t: "dim", layer: "A-DIM", p1: [0, Yp(B + 168)], p2: [W, Yp(B + 168)], at: Yp(B + 204), vertical: false, cls: worst(m.zones) });
    d.text("A-TEXT-G", [W / 2, Yp(B + 221)], P(8.5), m.left && m.right ? "OVERALL WIDTH, BUILDING FACE TO BUILDING FACE" : "OVERALL WIDTH OF THE ZONES SHOWN");
    const foot = ["A = verified, B = estimated, C = assumed. Widths are classed under each zone." + (m.zones.some((z) => z.class === "A") ? "" : " Not a measured survey."),
      (widened ? "Buildings are drawn out to the sheet edges for context; that extent is not measured. " : "") + (m.items.length ? "Trees, furniture, people and vehicles are indicative." : "")];
    foot.forEach((s, i) => s && d.text("A-TEXT-G", [X(69), Yp(B + 254 + i * 15)], P(8), s, "l"));

    // ---- plan
    const head = B + 304 + spare * 0.3;
    d.text("A-TITLE", [X(69), Yp(head)], P(12.5), "DRAWING 02 - PLAN", "l", 0, true);
    const planTop = head + (TO_PLAN - 304);
    const pl = m.plan.length, pTop = Yp(planTop), pBot = pTop - pl, Y = (z) => pBot + z;
    const edge0 = m.left ? m.left.face - m.left.depth : 0, edge1 = m.right ? W + m.right.depth : W;
    m.zones.forEach((z) => {
      d.rect(SURFACE_LAYER[z.look], z.x0, pBot, z.x1, pTop, { ped: C.pedPlan, green: C.greenPlan, road: C.roadPlan, cycle: C.cyclePlan, water: C.waterPlan }[z.look]);
      if (z.look === "ped") {
        for (let u = z.x0 + 0.75; u < z.x1 - 0.05; u += 0.75) d.line("P-SIDEWALK", [u, pBot], [u, pTop], { hair: true, color: [225, 207, 176] });
        for (let v = pBot + 0.75; v < pTop - 0.05; v += 0.75) d.line("P-SIDEWALK", [z.x0, v], [z.x1, v], { hair: true, color: [225, 207, 176] });
      } else if (z.look === "green") {
        for (let v = pBot + 0.35, r = 0; v < pTop; v += 0.55, r++) for (let u = z.x0 + (r % 2 ? 0.25 : 0.52); u < z.x1 - 0.15; u += 0.55) d.circle("L-SHRUB", [u, v], 0.045, null, C.greenBand);
      }
      for (let i = 1; i < (z.lanes || 1); i++) {
        const u = z.x0 + z.width * i / z.lanes;
        for (let v = pBot + 0.5; v < pTop - 1.5; v += 4) d.rect(null, u - 0.07, v, u + 0.07, v + 2, C.white);
      }
    });
    [m.left, m.right].forEach((b) => {
      if (!b) return;
      const back = b.face - b.dir * b.depth;
      d.rect("A-BUILDING", Math.min(back, b.face), pBot, Math.max(back, b.face), pTop, C.massPlan);
      const s = (b.name || "Building").toUpperCase(), cx = (back + b.face) / 2, mid = Math.min(cy0(m, Y) + P(26), pTop - P(20));
      if (!bandText(d, "A-TITLE", cx, mid, P(10), s, b.depth - P(16), true)) d.text("A-TITLE", [cx, (pTop + pBot) / 2], Math.min(P(10), pl / textWidth(s, 1, true)), s, "c", 90, true);
    });
    planItems(d, m, Y, report);
    d.rect("A-BUILDING", edge0, pBot, edge1, pTop);
    // zone labels above the plan: level where the zone is wide enough, otherwise turned
    [0].concat(m.zones.map((z) => z.x1)).forEach((x) => {
      for (let v = planTop - 42; v < planTop - 4; v += 12) d.line("A-SETBACK", [x, Yp(v)], [x, Yp(v + 7)], { color: [160, 164, 168] });
    });
    m.zones.forEach((z) => {
      const cx = (z.x0 + z.x1) / 2, room = z.width - P(10);
      const name = z.name.toUpperCase(), value = fmt(z.width);
      const lines = wrap(name, P(9.5), room);
      if (lines.length <= 3 && lines.every((s) => textWidth(s, P(9.5), true) * 0.72 <= room) && textWidth(value, P(12)) * 0.8 <= room) {
        bandText(d, "A-TITLE", cx, Yp(planTop - 22), P(12), value, room, true);
        lines.forEach((s, i) => bandText(d, "A-TEXT-G", cx, Yp(planTop - 40 - (lines.length - 1 - i) * 14), P(9.5), s, room));
      } else {
        const h = Math.min(P(10), z.width * 0.34), fit = (s) => Math.min(h, P(92) / textWidth(s, 1, true));
        d.text("A-TEXT-G", [cx - h * 0.75, Yp(planTop - 52)], fit(name), name, "c", 90);
        d.text("A-TITLE", [cx + h * 0.85, Yp(planTop - 52)], fit(value), value, "c", 90, true);
      }
    });
    // section line A-A, arrows towards the top of the plan (the direction of view)
    const cy = Y(Math.max(0, Math.min(pl, m.plan.cutAt))), ax = edge0 - P(32), bx = edge1 + P(32);
    const dash = (a, b) => d.rect(null, a, cy - P(0.9), Math.min(b, bx), cy + P(0.9), C.red);
    for (let u = ax; u < bx; u += P(34)) { dash(u, u + P(21)); if (u + P(26) < bx) dash(u + P(26), u + P(29)); }
    d.line("A-SECTION", [ax, cy], [bx, cy], { dashed: true });
    [ax, bx].forEach((u) => {
      d.line("A-SECTION", [u, cy], [u, cy + P(20)]);
      d.poly("A-SECTION", [[u - P(6.5), cy + P(18)], [u + P(6.5), cy + P(18)], [u, cy + P(34)]], true, C.red);
      d.text("A-SECTION", [u, cy - P(16)], P(12), "A", "c", 0, false);
    });
    // dimension strings under the plan
    if (sh.dimsBelow) {
      const base = planTop + sh.px(pl);
      m.zones.forEach((z) => d.entities.push({ t: "dim", layer: "A-DIM", p1: [z.x0, pBot], p2: [z.x1, pBot], at: Yp(base + 36), vertical: false, cls: z.class }));
      d.entities.push({ t: "dim", layer: "A-DIM", p1: [0, Yp(base + 44)], p2: [W, Yp(base + 44)], at: Yp(base + 76), vertical: false, cls: worst(m.zones) });
    }

    sideColumn(d, m, sh, { x: X(sh.W - 336), P, X, Yp, S, report, widened });

    // dimension style in model units; text shrinks to suit narrow zones
    const factor = inMM ? 1000 : 1, decimals = inMM ? 0 : 2;
    d.entities.forEach((e) => {
      if (e.t === "dim") { e.post = ` (${e.cls})`; e.factor = factor; e.decimals = decimals; }
    });
    const narrowest = Math.min(...m.zones.map((z) => z.width / (`${fmt(z.width)} (${z.class})`.length * 0.76)));
    const dimText = Math.max(P(6.5), Math.min(P(12), narrowest));
    const drawing = {
      layers: LAYERS.map(([name, rgb, lw]) => ({ name, rgb, lw })), blocks: d.blocks, entities: d.entities,
      dimStyle: { txt: dimText, asz: dimText * 0.85, exo: P(3), exe: P(4), gap: P(3.5) },
      extents: [x0, -P(sh.H), x0 + P(sh.W), 0],
    };
    return {
      report, drawing, paper: sh.paper, scale: S, paperSize: [sh.w, sh.h],
      svg: () => toSVG(drawing, sh), dxf: () => DXF.write(drawing),
      csv: () => schedule(m), text: () => reportText(m, sh, report),
    };
  }
  const cy0 = (m, Y) => Y(Math.max(0, Math.min(m.plan.length, m.plan.cutAt)));
  function worst(zones) { return zones.reduce((w, z) => (z.class > w ? z.class : w), "A"); }

  /* Top view of every item. Things on the ground are drawn first, lamp heads above them and tree
   * canopies last, as they would be seen from above. */
  function planItems(d, m, Y, report) {
    const pl = m.plan.length, window = [Y(0), Y(pl)];
    const level = (t) => (t === "tree" ? 2 : t === "streetlight" || t === "signal" || t === "shelter" ? 1 : 0);
    const clip = (a) => Math.max(window[0], Math.min(window[1], a));
    let outside = 0;
    m.items.map((it, n) => [it, n]).sort((a, b) => level(a[0].type) - level(b[0].type) || a[1] - b[1]).forEach(([it]) => {
      const layer = ITEMS[it.type][2], x = it.at, name = assetFor(it);
      let places = [num(it.along) ? it.along : m.plan.cutAt];
      if (num(it.spacing)) {
        places = [];
        let z = (num(it.along) ? it.along : m.plan.cutAt) % it.spacing;
        for (; z <= pl; z += it.spacing) places.push(z);
      }
      places.forEach((z, j) => {
        if (z < 0 || z > pl) { outside++; return; }
        const v = Y(z);
        if (it.type === "tree" || it.type === "shrub" || it.type === "grass") {
          const a = ART()[name], r = a ? a.w * itemHeight(it) / a.h / 2 : 0.5;
          d.symbol(name, layer, x, v, r, r, (j * 137) % 360, window);          // turned so repeats differ
        } else if (name) {
          const s = PLAN.symbol(name), heading = PLAN.HEADING[name] || 0;
          let sx = 1, sy = 1;
          if (PLAN_LENGTH[it.type]) {
            if (num(it.length)) sy = it.length / PLAN_LENGTH[it.type];
            sx = Math.min(1, zoneAt(m, x).width / (s.bounds[2] - s.bounds[0]));
          }
          d.symbol(name, layer, x, v, it.mirror ? -sx : sx, sy, it.mirror ? -heading : heading, window);
        } else if (it.type === "streetlight") {
          const arm = num(it.arm) ? it.arm : 1.8, k = Math.sign(arm) || 1, end = x + arm;
          d.rect(layer, x - 0.2, clip(v - 0.2), x + 0.2, clip(v + 0.2), C.lamp);
          if (arm) {
            d.poly(layer, [[x, clip(v - 0.07)], [end, clip(v - 0.045)], [end, clip(v + 0.045)], [x, clip(v + 0.07)]], true, C.lamp);
            d.poly(layer, [[end, clip(v - 0.11)], [end + k * 0.42, clip(v - 0.17)], [end + k * 0.58, v], [end + k * 0.42, clip(v + 0.17)], [end, clip(v + 0.11)]], true, [144, 147, 150]);
            d.rect(null, Math.min(end + k * 0.14, end + k * 0.4), clip(v - 0.07), Math.max(end + k * 0.14, end + k * 0.4), clip(v + 0.07), [228, 230, 232]);
          }
          d.circle(layer, [x, v], 0.11, C.white);
        } else if (it.type === "shelter") {
          const w = num(it.width) ? it.width : 3, len = num(it.length) ? it.length : 6;
          const y0 = clip(v - len / 2), y1 = clip(v + len / 2);
          d.rect(layer, x, y0, x + w, y1, null, { dashed: true });               // roof overhead
          [x + 0.2, x + w - 0.2].forEach((u) => [y0 + 0.2, y1 - 0.2].forEach((q) => d.rect(layer, u - 0.09, q - 0.09, u + 0.09, q + 0.09, C.dark)));
        } else d.symbol(it.type, layer, x, v, 1, 1, 0, window);
      });
    });
    if (outside) report.warnings.push(`${outside} item position(s) fall outside the ${pl} m plan strip and are not shown in plan.`);
  }

  function sideColumn(d, m, sh, o) {
    const { x, P, Yp, report } = o;
    let y = 145;                                                   // reference pixels from the paper top
    const at = (v) => Yp(v);
    d.text("A-TITLE", [x, at(y)], P(12.5), "LEGEND", "l", 0, true); y += 34;
    const rows = [];
    const looks = { ped: ["Pedestrian", C.pedPlan, C.ped], green: ["Planting", C.greenPlan, C.green], road: ["Road", C.roadPlan], cycle: ["Cycle track", C.cyclePlan, C.cycle], water: ["Water", C.waterPlan, C.water] };
    Object.keys(looks).filter((l) => m.zones.some((z) => z.look === l)).forEach((l) => {
      const [n, plan, section] = looks[l];
      if (section) rows.push([`${n} (plan)`, "box", plan], [`${n} (section)`, "box", section]); else rows.push([n, "box", plan]);
    });
    if (m.left || m.right) rows.push(["Building (plan)", "box", C.massPlan]);
    if ([m.left, m.right].some((b) => b && b.known)) rows.push(["Cut wall (section)", "box", C.cut]);
    if ([m.left, m.right].some((b) => b && !b.known)) rows.push(["Height not known", "dash"]);
    const order = Object.keys(ITEMS);
    Array.from(new Set(m.items.map((i) => i.type))).sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .forEach((t) => rows.push([ITEMS[t][0] + (t === "shelter" ? " roof (plan)" : ""), t === "shelter" ? "dash" : t === "streetlight" ? "lamp" : "symbol", assetFor(m.items.find((i) => i.type === t)) || t]));
    rows.push(["Section line A-A", "cut"]);
    const pitch = Math.max(19, Math.min(27, (sh.H * 0.5 - y) / rows.length));
    rows.forEach(([label, kind, c]) => {
      const cy = at(y), h = P(Math.min(8, pitch * 0.32));
      if (kind === "box") d.rect("A-SETBACK", x, cy - h, x + P(31), cy + h, c, { color: [190, 192, 195] });
      else if (kind === "symbol") {                       // fitted to the swatch; long symbols lie on their side
        const s = PLAN.symbol(c), [u0, v0, u1, v1] = s.bounds, long = v1 - v0 > (u1 - u0) * 1.25;
        const wide = long ? v1 - v0 : u1 - u0, tall = long ? u1 - u0 : v1 - v0;
        const k = Math.min(P(31) / wide, P(Math.min(22, pitch * 0.9)) / tall), um = (u0 + u1) / 2 * k, vm = (v0 + v1) / 2 * k;
        d.symbol(c, "A-SETBACK", x + P(15.5) + (long ? -vm : -um), cy + (long ? um : -vm), k, k, long ? -90 : 0);
      }
      else if (kind === "dash") d.line("U-FURNITURE", [x, cy], [x + P(31), cy], { dashed: true });
      else if (kind === "lamp") { d.line("U-UTILITY", [x + P(3), cy], [x + P(25), cy]); d.circle("U-UTILITY", [x + P(25), cy], h * 0.6, [144, 147, 150]); }
      else { d.rect(null, x, cy - P(1.3), x + P(19), cy + P(1.3), C.red); d.rect(null, x + P(24), cy - P(1.3), x + P(28), cy + P(1.3), C.red); d.line("A-SECTION", [x, cy], [x + P(31), cy], { dashed: true }); }
      d.text("A-TEXT-G", [x + P(43), cy], P(Math.min(9, pitch * 0.36)), label, "l");
      y += pitch;
    });
    y += 38;
    d.text("A-TITLE", [x, at(y)], P(12.5), "NOTES", "l", 0, true); y += 28;
    const site = m.site, notes = [];
    notes.push(`All dimensions are in ${(site.sheet || {}).dimensions === "m" ? "metres" : "mm"}. A = verified, B = estimated, C = assumed.`);
    if (site.view) notes.push(`Section A-A is ${site.view.replace(/\.$/, "")}. The top of the plan is the direction of view.`);
    if (m.figures) notes.push("People, vehicles and low planting without a recorded position are scale figures (C).");
    if (m.items.length) notes.push("Section figures and planting are traced from AI-generated cut-outs. Plan symbols are drawn by the tool.");
    if ([m.left, m.right].some((b) => b && !b.profile)) notes.push("Buildings without a facade profile are massing only.");
    report.warnings.filter((w) => w.startsWith("Zone widths add up")).forEach((w) => notes.push("CHECK: " + w));
    (site.notes || []).forEach((n) => notes.push(String(n)));
    const bottom = sh.H - 170;
    let cut = false;
    notes.forEach((n) => {
      wrap(n, P(8), P(290)).forEach((line) => {
        if (y > bottom) { cut = true; return; }
        d.text("A-TEXT-G", [x, at(y)], P(8), line, "l"); y += 15.5;
      });
      y += 12;
    });
    if (cut) report.warnings.push("Not all notes fit on the sheet; the full list is in the report.");
    // scale bar and north arrow at the foot of the column
    const unit = [1, 2, 5, 10, 20, 50, 100].find((v) => sh.px(v * 4) >= 140) || 100;
    const by = sh.H - 70;
    for (let i = 0; i < 4; i++) d.rect("A-DIM", x + i * unit, at(by + 5), x + (i + 1) * unit, at(by - 5), i % 2 ? C.white : C.ink);
    [0, 2, 4].forEach((i) => d.text("A-TEXT-G", [x + i * unit, at(by + 22)], P(8), `${i * unit}${i === 4 ? " m" : ""}`));
    d.text("A-TEXT-G", [x, at(by - 22)], P(8.5), `SCALE 1:${o.S} AT ${sh.paper}`, "l");
    if (num(m.plan.north)) {
      const cx = x + P(280), cyy = at(by - 4), a = -m.plan.north * Math.PI / 180, r = P(26);
      const p = (u, v) => [cx + u * Math.cos(a) - v * Math.sin(a), cyy + u * Math.sin(a) + v * Math.cos(a)];
      d.poly("A-TITLE", [p(0, r), p(r * 0.35, -r * 0.5), p(0, -r * 0.2), p(-r * 0.35, -r * 0.5)], true, C.ink);
      d.text("A-TITLE", p(0, r + P(12)), P(11), "N", "c", 0, true);
    }
  }

  // ------------------------------------------------------------------ SVG
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function toSVG(dr, sh) {
    const [x0, y0, x1, y1] = dr.extents, S = sh.S;
    const layer = {}; dr.layers.forEach((l) => { layer[l.name] = l; });
    const n = (v) => Math.round(v * 10000) / 10000;
    const pt = (p) => `${n(p[0])},${n(-p[1])}`;
    const path = (rings) => rings.map((r) => "M" + r.map(pt).join("L") + "Z").join("");
    const stroke = (e, scale) => {
      const l = layer[e.layer] || layer["V-HUMAN"];
      const w = (e.hair ? 0.05 : Math.max(l.lw, 9) / 100) * S / 1000 / (scale || 1);
      return `stroke="${rgb(e.color || l.rgb)}" stroke-width="${n(w)}"${e.dashed ? ` stroke-dasharray="${n(S * 0.002)} ${n(S * 0.001)}"` : ""}`;
    };
    function one(e, inBlock) {
      if (e.t === "fill") return e.color || !inBlock ? `<path d="${path(e.rings)}" fill="${rgb(e.color || [45, 45, 45])}" fill-rule="evenodd"/>` : "";
      if (e.t === "poly") return `<path d="M${e.pts.map(pt).join("L")}${e.closed ? "Z" : ""}" fill="none" ${stroke(e, inBlock)}/>`;
      if (e.t === "circle") return `<circle cx="${n(e.c[0])}" cy="${n(-e.c[1])}" r="${n(e.r)}" fill="none" ${stroke(e, inBlock)}/>`;
      if (e.t === "text") {
        const l = layer[e.layer], anchor = { l: "start", c: "middle", r: "end" }[e.align];
        return `<text transform="translate(${pt(e.p)}) rotate(${-(e.rot || 0)})" y="${n(e.h / 2)}" font-size="${n(e.h / 0.716)}" text-anchor="${anchor}" fill="${rgb(e.color || l.rgb)}"${e.bold ? ' font-weight="700"' : ""}>${xml(e.s)}</text>`;
      }
      if (e.t === "insert") return `<use href="#${e.name}" transform="translate(${pt(e.p)}) rotate(${n(-(e.rot || 0))}) scale(${n(e.sx)},${n(e.sy)})"/>`;
      if (e.t === "dim") return DXF.dimEntities(Object.assign({}, e), dr.dimStyle).map((s) => one(s)).join("");
      return "";
    }
    const defs = Object.keys(dr.blocks).map((name) => `<g id="${name}">${dr.blocks[name].map((e) => one(e, 1)).join("")}</g>`).join("");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${sh.w}mm" height="${sh.h}mm" viewBox="${n(x0)} ${n(-y1)} ${n(x1 - x0)} ${n(y1 - y0)}" font-family="Arial, Helvetica, sans-serif">\n` +
      `<defs>${defs}</defs>\n<rect x="${n(x0)}" y="${n(-y1)}" width="${n(x1 - x0)}" height="${n(y1 - y0)}" fill="white"/>\n` +
      dr.entities.map((e) => one(e)).join("\n") + "\n</svg>\n";
  }

  // ------------------------------------------------------------------ schedule and report
  function rowsOf(m) {
    const rows = [];
    m.zones.forEach((z) => {
      rows.push([`${z.name} - width`, z.width, "m", z.class, z.source || ""]);
      if (z.level != null) rows.push([`${z.name} - level`, z.level, "m", z.levelClass || "C", z.source || ""]);
    });
    rows.push(["Overall width (sum of zones)", round(m.W), "m", worst(m.zones), "calculated"]);
    if (m.site.overall && num(m.site.overall.width)) rows.push(["Overall width (stated independently)", m.site.overall.width, "m", m.site.overall.class, m.site.overall.source || ""]);
    [m.left, m.right].forEach((b) => b && rows.push([`${b.name || b.side + " building"} - height`, b.known ? b.height : "not known", b.known ? "m" : "", b.known ? b.class : "", b.source || ""]));
    (m.site.items || []).forEach((i, n) => rows.push([`Item ${n + 1}: ${ITEMS[i.type][0]} - position from left face`, i.at, "m", i.class || "C", i.source || ""]));
    return rows;
  }
  function schedule(m) {
    const q = (v) => { let s = String(v); if (/^[=+\-@]/.test(s) && !num(v)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return "﻿" + [["Element", "Value", "Unit", "Class", "Source"]].concat(rowsOf(m)).map((r) => r.map(q).join(",")).join("\r\n") + "\r\n";
  }
  function reportText(m, sh, report) {
    const list = (a) => (a.length ? a.map((s) => "- " + s).join("\n") : "- none");
    const of = (c) => rowsOf(m).filter((r) => r[3] === c).map((r) => `${r[0]}: ${r[1]} ${r[2]}${r[4] ? " (" + r[4] + ")" : ""}`);
    return `# Checking report: ${m.site.title}\n\nSheet: ${sh.paper} (${sh.w} x ${sh.h} mm) at 1:${sh.S}\n\n## Warnings\n\n${list(report.warnings)}\n\n## Missing information\n\n${list(report.missing)}\n\n` +
      `## Verified (class A)\n\n${list(of("A"))}\n\n## Estimated (class B)\n\n${list(of("B"))}\n\n## Assumed (class C)\n\n${list(of("C"))}\n\n` +
      `Not recorded individually and therefore assumed (C): building depth as drawn, symbol sizes, plan positions without "along"${m.figures ? `, and ${m.figures} automatically placed scale figure(s)` : ""}.\n\n` +
      "This output is only as accurate as the values entered. It does not check any design standard.\n";
  }

  const api = { sheet, check, ZONES, ITEMS, VARIANTS, CLASSES, PAPERS };
  if (isNode) module.exports = api;
  else root.StreetSection = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
