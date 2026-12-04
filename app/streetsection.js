/* Street Section and Plan: turns one site description (see templates/site_template.json) into a
 * section + plan sheet (SVG, DXF), a dimensional schedule (CSV) and a checking report.
 * Runs in the browser or in Node. No dependencies. MIT licence.
 * Geometry is in metres; sheet sizes are given in paper millimetres and scaled. */
(function (root) {
  "use strict";
  const isNode = typeof module !== "undefined" && module.exports;
  const DXF = isNode ? require("./dxf.js") : root.SSDXF;
  const ART = () => (isNode ? require("./entourage.js") : root.SS_ENTOURAGE) || {};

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
    return d;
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

  function building(d, m, b, mm) {
    const back = b.face - b.dir * b.depth, x0 = Math.min(back, b.face), x1 = Math.max(back, b.face), H = b.drawH;
    const label = (b.name || (b.side === "left" ? "Building, left" : "Building, right")).toUpperCase();
    if (!b.known) {
      d.rect("A-BUILDING", x0, 0, x1, H, null, { dashed: true });
      const lines = wrap("HEIGHT NOT KNOWN", mm(2.2), b.depth - mm(2));
      lines.forEach((s, i) => d.text("A-TEXT", [(x0 + x1) / 2, H * 0.4 - i * mm(3.4)], mm(2.2), s));
    } else if (b.profile && b.profile.length > 1) {
      const wall = num(b.wall) ? b.wall : 0.5, inner = b.face - b.dir * wall;
      d.rect("A-BUILDING", Math.min(back, inner), 0, Math.max(back, inner), H, C.mass);
      const pts = [[inner, 0]].concat(b.profile.map(([o, y]) => [b.face + b.dir * o, Math.max(0, Math.min(H, y))]), [[inner, H]]);
      d.poly("A-BUILDING", pts, true, C.cut);
    } else {
      d.rect("A-BUILDING", x0, 0, x1, H, C.mass);
      d.rect("A-BUILDING", Math.min(b.face, b.face - b.dir * 0.3), 0, Math.max(b.face, b.face - b.dir * 0.3), H, C.cut);
    }
    (b.floors || []).filter((y) => num(y) && y > 0 && y < H).forEach((y) => d.line("A-FLOOR", [x0, y], [x1 - 0.001, y]));
    // break line on the cut-off back edge
    const q = mm(2);
    d.poly("A-SECTION", [[back, H * 0.55 + 2 * q], [back, H * 0.55 + q], [back - q, H * 0.55 + q / 2], [back + q, H * 0.55 - q / 2], [back, H * 0.55 - q], [back, H * 0.55 - 2 * q]], false);
    const lines = wrap(label, mm(2.6), b.depth - mm(2)), top = b.known ? H * 0.45 : H * 0.7;
    lines.forEach((s, i) => d.text("A-TEXT", [(x0 + x1) / 2, top - i * mm(3.8)], mm(2.6), s));
    if (!b.profile && b.known) wrap("massing only", mm(1.8), b.depth - mm(1)).forEach((s, i) => d.text("A-TEXT", [(x0 + x1) / 2, top - lines.length * mm(3.8) - mm(1) - i * mm(2.8)], mm(1.8), s));
    if (b.known) {
      d.entities.push({ t: "dim", layer: "A-DIM", p1: [back, 0], p2: [back, H], at: b.dir > 0 ? back - mm(7) : back + mm(7), vertical: true, cls: b.class });
    }
  }

  function bandText(d, layer, cx, y, h, s, width, bold) {
    // fits a label into a narrow band: shrinks, then turns it upright
    const w = textWidth(s, h, s === s.toUpperCase());
    if (w <= width) d.text(layer, [cx, y], h, s, "c", 0, bold);
    else if (w * 0.7 <= width) d.text(layer, [cx, y], h * width / w, s, "c", 0, bold);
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
  function metrics(m, S, site) {
    const mm = (v) => v * S / 1000;
    const bwL = m.left ? m.left.depth : 0, bwR = m.right ? m.right.depth : 0;
    const items = m.items.map(itemHeight);
    const top = Math.max(3, m.left ? m.left.drawH : 0, m.right ? m.right.drawH : 0, ...items);
    const drawW = (m.W + bwL + bwR) / S * 1000 + 36;                         // mm, with dimension space
    const column = 78;
    const sectionMM = top / S * 1000 + 8 + 18 + 30 + 8 + 18;
    const planMM = m.plan.length / S * 1000 + 36;
    return { mm, bwL, bwR, top, drawW, column, needW: drawW + column + 24, needH: 12 + 22 + 10 + sectionMM + 14 + planMM + 12 + 8 };
  }
  function chooseSheet(m, site) {
    const want = site.sheet || {};
    const scales = num(want.scale) ? [want.scale] : [100, 200, 250, 500, 1000];
    const papers = has(PAPERS, want.paper) ? [want.paper] : ["A3", "A2", "A1"];
    const turns = want.orientation === "portrait" ? [0] : want.orientation === "landscape" ? [1] : [0, 1];
    const size = (p, t) => (t ? [PAPERS[p][1], PAPERS[p][0]] : PAPERS[p]);
    for (const S of scales) {
      const k = metrics(m, S, site);
      for (const p of papers) for (const t of turns) {
        const [w, h] = size(p, t);
        if (k.needW <= w && k.needH <= h) return { S, paper: p, w, h, k, fits: true };
      }
    }
    const S = scales[scales.length - 1], k = metrics(m, S, site), paper = has(PAPERS, want.paper) ? want.paper : "A0";
    const t = turns.length === 1 ? turns[0] : (k.needW > k.needH ? 1 : 0), [w, h] = size(paper, t);
    return { S, paper, w, h, k, fits: k.needW <= w && k.needH <= h };
  }

  function sheet(site) {
    const report = check(site);
    if (report.errors.length) return { report };
    const m = model(site), sh = chooseSheet(m, site), S = sh.S, k = sh.k, mm = k.mm;
    if (!sh.fits) report.warnings.push(`The drawing does not fit ${sh.paper} at 1:${S}. Choose a larger paper or a smaller scale, or leave both on "auto".`);
    const inMM = (site.sheet || {}).dimensions !== "m";
    const fmt = (v) => (inMM ? String(Math.round(v * 1000)) : v.toFixed(2));
    const d = Draw();
    const W = m.W, PW = mm(sh.w), PH = mm(sh.h);
    const spare = Math.max(0, sh.w - 24 - k.column - k.drawW);
    const x0 = -(k.bwL + mm(18) + mm(12) + mm(spare / 2));      // left paper edge
    const topY = 0, L = x0 + mm(12), R = x0 + PW - mm(12);
    let y = topY - mm(12);                                       // running position, paper top down
    d.rect("A-TITLE", x0 + mm(5), topY - PH + mm(5), x0 + PW - mm(5), topY - mm(5));

    const spare_h = Math.max(0, sh.h - (k.top / S * 1000 + m.plan.length / S * 1000 + 196));
    // title
    const title = `SECTION A-A AND PLAN - ${site.title}${site.location ? ", " + site.location : ""}`.toUpperCase();
    const th = Math.min(mm(7), (R - L) / textWidth(title, 1, true));
    y -= mm(9); d.text("A-TITLE", [L, y], th, title, "l", 0, true);
    const sub = ["DRAWING 01 - SECTION A-A", "DRAWING 02 - PLAN", `ALL DIMENSIONS IN ${inMM ? "MM" : "M"}`, `1:${S} AT ${sh.paper}`]
      .concat(site.author ? [site.author.toUpperCase()] : [], site.date ? [site.date] : []).join("  ·  ");
    const subH = Math.min(mm(2.4), (R - L) / textWidth(sub, 1, true));
    y -= mm(9); d.text("A-TEXT-G", [L, y], subH, sub, "l");
    y -= mm(11); d.text("A-TITLE", [L, y], mm(3.8), "DRAWING 01 - SECTION A-A", "l", 0, true);
    const columnTop = y;
    y -= mm(Math.min(spare_h * 0.25, 22));

    // ---- section
    const GY = y - mm(10) - k.top;                               // ground line
    const left = -k.bwL - mm(16), right = W + k.bwR + mm(16);
    for (let i = 0; i < 20; i++) {
      const t = (i / 19) ** 0.8, c = [219, 235, 246].map((a, j) => Math.round(a + ([254, 254, 254][j] - a) * t));
      const hh = (k.top + mm(6)) / 20;
      d.rect(null, left, GY + hh * i, right, GY + hh * (i + 1) + mm(0.1), c);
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
    const depth = mm(18);
    const surface = (z) => Math.max(-1.5, Math.min(1.5, z.lv));
    if (k.bwL || !m.left) d.rect(null, left, -depth, 0, 0, C.outer);
    d.rect(null, W, -depth, right, 0, C.outer);
    m.zones.forEach((z) => {
      const s = surface(z);
      d.rect(null, z.x0, -depth, z.x1, s, { ped: C.ped, green: C.green, road: C.road, cycle: C.cycle, water: C.water }[z.look]);
      d.line(SURFACE_LAYER[z.look], [z.x0, s], [z.x1, s]);
      if (z.level != null) bandText(d, "A-TEXT", (z.x0 + z.x1) / 2, -depth / 2, mm(1.9), `${z.lv >= 0 ? "+" : ""}${fmt(z.lv)} (${z.levelClass || "C"})`, z.width - mm(1));
    });
    m.zones.slice(1).forEach((z, i) => {
      const a = surface(m.zones[i]), b = surface(z);
      if (a !== b) d.line("R-KERB", [z.x0, Math.min(a, b)], [z.x0, Math.max(a, b)]);
    });
    d.line("R-KERB", [left, 0], [0, 0]); d.line("R-KERB", [W, 0], [right, 0]);
    [m.left, m.right].forEach((b) => b && building(d, m, b, mm));
    const seen = m.items.filter((it) => it.section !== false && beyond(it, m.plan) !== null);
    seen.sort((a, b) => beyond(b, m.plan) - beyond(a, m.plan) || itemHeight(b) - itemHeight(a)).forEach((it) => {
      sectionItem(d, m, it, surface(zoneAt(m, it.at)));
      if (it.label) d.text("A-TEXT", [it.at + (it.type === "shelter" ? (num(it.width) ? it.width : 3) / 2 : 0), surface(zoneAt(m, it.at)) + itemHeight(it) + mm(3)], mm(1.9), it.label);
    });
    shift(d.entities, mark);

    // zone blocks, category bands, overall width
    const zt = GY - depth;
    const xs = [0].concat(m.zones.map((z) => z.x1));
    xs.forEach((x) => d.line("A-SETBACK", [x, zt], [x, zt - mm(30)]));
    m.zones.forEach((z) => {
      const cx = (z.x0 + z.x1) / 2, room = z.width - mm(1.5);
      const value = `${fmt(z.width)} (${z.class})`;
      const narrow = textWidth(value, mm(2.6)) > room;
      if (!narrow) {
        let ty = zt - mm(5);
        wrap(z.name.toUpperCase(), mm(2.2), room).slice(0, 2).forEach((s) => { bandText(d, "A-TEXT-G", cx, ty, mm(2.2), s, room); ty -= mm(3.4); });
        bandText(d, "A-TEXT-G", cx, zt - mm(15.5), mm(4.2), fmt(z.width), room);
        d.text("A-TEXT-G", [cx, zt - mm(20.5)], mm(1.9), `(${z.class})`);
        if (z.use) wrap(z.use, mm(1.7), room).slice(0, 2).forEach((s, i) => bandText(d, "A-TEXT-G", cx, zt - mm(24.5 + i * 2.8), mm(1.7), s, room));
      } else {
        const h = Math.min(mm(2), z.width * 0.38);
        d.text("A-TEXT-G", [cx - h * 0.75, zt - mm(15)], h, z.name.toUpperCase().slice(0, 22), "c", 90);
        d.text("A-TEXT-G", [cx + h * 0.9, zt - mm(15)], h, value, "c", 90);
      }
      const band = { PEDESTRIAN: C.pedBand, GREEN: C.greenBand, VEHICLE: C.vehBand, CYCLE: C.cycleBand, WATER: C.waterBand, PRIVATE: C.cut }[z.cat];
      d.rect(null, z.x0 + mm(0.15), zt - mm(38), z.x1 - mm(0.15), zt - mm(32), band);
      bandText(d, "A-TEXT-W", cx, zt - mm(35), mm(1.9), z.cat, room, true);
    });
    d.entities.push({ t: "dim", layer: "A-DIM", p1: [0, zt - mm(39)], p2: [W, zt - mm(39)], at: zt - mm(47), vertical: false, cls: worst(m.zones) });
    d.text("A-TEXT-G", [W / 2, zt - mm(52)], mm(1.9), m.left && m.right ? "OVERALL WIDTH, BUILDING FACE TO BUILDING FACE" : "OVERALL WIDTH OF THE ZONES SHOWN");

    // ---- plan
    y = zt - mm(64 + Math.min(spare_h * 0.25, 22));
    d.text("A-TITLE", [L, y], mm(3.8), "DRAWING 02 - PLAN", "l", 0, true);
    const pTop = y - mm(10), pl = m.plan.length, pBot = pTop - pl, Y = (z) => pBot + z;
    m.zones.forEach((z) => {
      d.rect(SURFACE_LAYER[z.look], z.x0, pBot, z.x1, pTop, { ped: C.pedPlan, green: C.greenPlan, road: C.roadPlan, cycle: C.cyclePlan, water: C.waterPlan }[z.look]);
      if (z.look === "ped") {
        for (let u = z.x0 + 1; u < z.x1 - 0.05; u += 1) d.line("P-SIDEWALK", [u, pBot], [u, pTop]);
        for (let v = pBot + 1; v < pTop - 0.05; v += 1) d.line("P-SIDEWALK", [z.x0, v], [z.x1, v]);
      } else if (z.look === "green") {
        for (let v = pBot + 0.5, r = 0; v < pTop; v += 0.8, r++) for (let u = z.x0 + (r % 2 ? 0.35 : 0.75); u < z.x1 - 0.2; u += 0.8) d.circle("L-SHRUB", [u, v], 0.07, C.greenBand);
      }
      for (let i = 1; i < (z.lanes || 1); i++) {
        const u = z.x0 + z.width * i / z.lanes;
        for (let v = pBot + 0.5; v < pTop - 1.5; v += 4) d.rect(null, u - 0.06, v, u + 0.06, v + 2, C.white);
      }
      bandText(d, "A-TEXT", (z.x0 + z.x1) / 2, pTop + mm(3), mm(2), z.name.toUpperCase(), z.width - mm(0.5));
    });
    [m.left, m.right].forEach((b) => {
      if (!b) return;
      const back = b.face - b.dir * b.depth;
      d.rect("A-BUILDING", Math.min(back, b.face), pBot, Math.max(back, b.face), pTop, C.massPlan);
      const s = (b.name || "Building").toUpperCase(), h = Math.min(mm(2.4), pl / textWidth(s, 1, true), b.depth * 0.3);
      d.text("A-TEXT", [(back + b.face) / 2, (pTop + pBot) / 2], h, s, "c", 90);
    });
    planItems(d, m, Y, report);
    // section line A-A, arrows towards the top of the plan (the direction of view)
    const cy = Y(Math.max(0, Math.min(pl, m.plan.cutAt))), ax = -k.bwL - mm(9), bx = W + k.bwR + mm(9);
    for (let u = ax; u < bx; u += mm(9)) { d.line("A-SECTION", [u, cy], [Math.min(u + mm(5.5), bx), cy]); d.line("A-SECTION", [Math.min(u + mm(7), bx), cy], [Math.min(u + mm(7.7), bx), cy]); }
    [ax, bx].forEach((u) => {
      d.line("A-SECTION", [u, cy], [u, cy + mm(6)]);
      d.poly("A-SECTION", [[u - mm(1.8), cy + mm(5)], [u + mm(1.8), cy + mm(5)], [u, cy + mm(10)]], true, C.red);
      d.text("A-SECTION", [u, cy - mm(4)], mm(3.2), "A", "c", 0, true);
    });
    // dimension strings and labels under the plan
    m.zones.forEach((z) => d.entities.push({ t: "dim", layer: "A-DIM", p1: [z.x0, pBot], p2: [z.x1, pBot], at: pBot - mm(7), vertical: false, cls: z.class }));
    m.zones.forEach((z, i) => {
      const cx = (z.x0 + z.x1) / 2, s = z.name.toUpperCase();
      if (!bandText(d, "A-TEXT", cx, pBot - mm(13), mm(1.9), s, z.width - mm(1))) d.text("A-TEXT", [cx, pBot - mm(i % 2 ? 15.5 : 12)], mm(1.6), String(i + 1));
    });
    d.entities.push({ t: "dim", layer: "A-DIM", p1: [0, pBot - mm(16)], p2: [W, pBot - mm(16)], at: pBot - mm(23), vertical: false, cls: worst(m.zones) });
    d.text("A-TEXT", [W / 2, pBot - mm(28)], mm(2.1), "OVERALL");

    sideColumn(d, m, sh, { x: R - mm(70), top: columnTop, bottom: topY - PH + mm(14), mm, S, report });

    // dimension style in model units
    const factor = inMM ? 1000 : 1, decimals = inMM ? 0 : 2;
    d.entities.forEach((e) => {
      if (e.t === "dim") { e.post = ` (${e.cls})`; e.factor = factor; e.decimals = decimals; }
    });
    const narrowest = Math.min(...m.zones.map((z) => (z.width / S * 1000) / (`${fmt(z.width)} (${z.class})`.length * 0.74)));
    const dimText = Math.max(1.4, Math.min(2.4, narrowest));
    const drawing = {
      layers: LAYERS.map(([name, rgb, lw]) => ({ name, rgb, lw })), blocks: d.blocks, entities: d.entities,
      dimStyle: { txt: mm(dimText), asz: mm(dimText * 0.8), exo: mm(0.8), exe: mm(1.2), gap: mm(0.8) },
      extents: [x0, topY - PH, x0 + PW, topY],
    };
    return {
      report, drawing, paper: sh.paper, scale: S, paperSize: [sh.w, sh.h],
      svg: () => toSVG(drawing, sh), dxf: () => DXF.write(drawing),
      csv: () => schedule(m), text: () => reportText(m, sh, report),
    };
  }
  function worst(zones) { return zones.reduce((w, z) => (z.class > w ? z.class : w), "A"); }

  function planItems(d, m, Y, report) {
    const pl = m.plan.length;
    let outside = 0;
    m.items.forEach((it, n) => {
      const layer = ITEMS[it.type][2], x = it.at;
      let places = [num(it.along) ? it.along : m.plan.cutAt];
      if (num(it.spacing)) {
        places = [];
        let z = (num(it.along) ? it.along : m.plan.cutAt) % it.spacing;
        for (; z <= pl; z += it.spacing) places.push(z);
      }
      places.forEach((z, j) => {
        if (z < 0 || z > pl) { outside++; return; }
        const v = Y(z), clip = (a) => Math.max(Y(0), Math.min(Y(pl), a));
        if (it.type === "tree" || it.type === "shrub" || it.type === "grass") {
          const a = ART()[assetFor(it)], r = a ? a.w * itemHeight(it) / a.h / 2 : 0.5;
          const rr = Math.min(r, z, pl - z) > 0.2 ? Math.min(r, Math.max(z, 0.2), Math.max(pl - z, 0.2)) : 0.2;
          d.circle(layer, [x, v], rr, C.treeO, C.greenBand);
          if (it.type === "tree") { d.circle(layer, [x, v], rr * 0.55, C.treeI); d.circle(layer, [x, v], 0.12, C.trunk); }
        } else if (it.type === "person" || it.type === "seated") {
          d.circle(layer, [x, v], 0.27, C.people[(n + j) % C.people.length]);
        } else if (PLAN_LENGTH[it.type]) {
          const a = ART()[assetFor(it)];
          const w = it.type === "motorcycle" || it.type === "cyclist" ? 0.7 : Math.min(a ? a.w * 0.9 : 1.9, zoneAt(m, x).width);
          const len = num(it.length) ? it.length : PLAN_LENGTH[it.type];
          const q = Math.min(0.35, w / 3);
          d.poly(layer, [[x - w / 2 + q, clip(v - len / 2)], [x + w / 2 - q, clip(v - len / 2)], [x + w / 2, clip(v - len / 2 + q)], [x + w / 2, clip(v + len / 2 - q)],
            [x + w / 2 - q, clip(v + len / 2)], [x - w / 2 + q, clip(v + len / 2)], [x - w / 2, clip(v + len / 2 - q)], [x - w / 2, clip(v - len / 2 + q)]], true,
          it.type === "bus" ? [143, 192, 160] : [196, 200, 205]);
        } else if (it.type === "streetlight") {
          const arm = num(it.arm) ? it.arm : 1.8;
          d.line(layer, [x, v], [x + arm, v]);
          d.circle(layer, [x, v], 0.18, C.lamp);
          if (arm) d.rect(layer, Math.min(x + arm, x + arm + Math.sign(arm) * 0.5), v - 0.12, Math.max(x + arm, x + arm + Math.sign(arm) * 0.5), v + 0.12, C.dark);
        } else if (it.type === "bollard") d.circle(layer, [x, v], 0.12, C.white);
        else if (it.type === "bench") d.rect(layer, x - 0.25, clip(v - 0.9), x + 0.25, clip(v + 0.9), C.trunk);
        else if (it.type === "shelter") {
          const w = num(it.width) ? it.width : 3, len = num(it.length) ? it.length : 6;
          d.rect(layer, x, clip(v - len / 2), x + w, clip(v + len / 2), null, { dashed: true });
        } else if (it.type === "signal") d.rect(layer, x - 0.18, v - 0.18, x + 0.18, v + 0.18, C.dark);
        else if (it.type === "hydrant") d.circle(layer, [x, v], 0.2, C.red);
      });
    });
    if (outside) report.warnings.push(`${outside} item position(s) fall outside the ${pl} m plan strip and are not shown in plan.`);
  }

  function sideColumn(d, m, sh, o) {
    const { x, mm, report } = o;
    let y = o.top;
    d.text("A-TITLE", [x, y], mm(4.2), "LEGEND", "l", 0, true); y -= mm(9);
    const rows = [];
    const looks = { ped: ["Pedestrian", C.pedPlan, C.ped], green: ["Planting", C.greenPlan, C.green], road: ["Road", C.roadPlan, C.road], cycle: ["Cycle", C.cyclePlan, C.cycle], water: ["Water", C.waterPlan, C.water] };
    Object.keys(looks).filter((l) => m.zones.some((z) => z.look === l)).forEach((l) => rows.push([`${looks[l][0]} (plan / section)`, "pair", looks[l][1], looks[l][2]]));
    if (m.left || m.right) rows.push(["Building (plan / cut wall)", "pair", C.massPlan, C.cut]);
    if ([m.left, m.right].some((b) => b && !b.known)) rows.push(["Height not known", "dash"]);
    const kinds = Array.from(new Set(m.items.map((i) => i.type)));
    const swatch = { tree: ["disc", C.treeO], shrub: ["disc", C.treeI], grass: ["disc", C.greenBand], person: ["disc", C.people[0]], seated: ["disc", C.people[1]], cyclist: ["box", [196, 200, 205]], car: ["box", [196, 200, 205]], van: ["box", [196, 200, 205]], bus: ["box", [143, 192, 160]], motorcycle: ["box", [150, 153, 158]], streetlight: ["lamp"], bollard: ["disc", C.white], bench: ["box", C.trunk], shelter: ["dash"], signal: ["box", C.dark], hydrant: ["disc", C.red] };
    kinds.forEach((t) => rows.push([ITEMS[t][0] + (t === "shelter" ? " roof (plan)" : ""), swatch[t][0], swatch[t][1]]));
    rows.push(["Section line A-A", "cut"]);
    rows.forEach(([label, kind, c1, c2]) => {
      if (kind === "pair") { d.rect("A-SETBACK", x, y - mm(1.8), x + mm(5), y + mm(1.8), c1); d.rect("A-SETBACK", x + mm(6), y - mm(1.8), x + mm(11), y + mm(1.8), c2); }
      else if (kind === "disc") d.circle("A-SETBACK", [x + mm(5.5), y], mm(1.7), c1);
      else if (kind === "box") d.rect("A-SETBACK", x + mm(2), y - mm(1.6), x + mm(9), y + mm(1.6), c1);
      else if (kind === "dash") d.line("U-FURNITURE", [x, y], [x + mm(11), y], { dashed: true });
      else if (kind === "lamp") { d.line("U-UTILITY", [x + mm(2), y], [x + mm(9), y]); d.circle("U-UTILITY", [x + mm(9), y], mm(1.2), C.lamp); }
      else { d.line("A-SECTION", [x, y], [x + mm(7), y]); d.line("A-SECTION", [x + mm(8.5), y], [x + mm(11), y]); }
      d.text("A-TEXT-G", [x + mm(14), y], mm(2.1), label, "l");
      y -= mm(5.4);
    });
    // scale bar and north
    y -= mm(5);
    const unit = [1, 2, 5, 10, 20, 50].find((u) => 4 * u / o.S * 1000 >= 30) || 50;
    for (let i = 0; i < 4; i++) d.rect("A-DIM", x + i * unit, y - mm(1), x + (i + 1) * unit, y + mm(1), i % 2 ? C.white : C.ink);
    [0, 2, 4].forEach((i) => d.text("A-TEXT-G", [x + i * unit, y - mm(4)], mm(1.8), `${i * unit}${i === 4 ? " m" : ""}`));
    if (num(m.plan.north)) {
      const cx = x + mm(60), cyy = y + mm(1), a = -m.plan.north * Math.PI / 180, r = mm(6);
      const p = (u, v) => [cx + u * Math.cos(a) - v * Math.sin(a), cyy + u * Math.sin(a) + v * Math.cos(a)];
      d.poly("A-TITLE", [p(0, r), p(r * 0.35, -r * 0.5), p(0, -r * 0.2), p(-r * 0.35, -r * 0.5)], true, C.ink);
      d.text("A-TITLE", p(0, r + mm(2.8)), mm(2.6), "N", "c", 0, true);
    }
    y -= mm(14);
    d.text("A-TITLE", [x, y], mm(4.2), "NOTES", "l", 0, true); y -= mm(7);
    const site = m.site, notes = [];
    notes.push("A = verified, B = estimated, C = assumed." + (m.zones.some((z) => z.class === "A") ? "" : " No width on this sheet is class A: not a measured survey."));
    if (site.view) notes.push(`Section A-A is ${site.view.replace(/\.$/, "")}. The top of the plan is the direction of view.`);
    if (m.figures) notes.push("People, vehicles and low planting without a recorded position are illustrative scale figures (C).");
    if (m.items.length) notes.push("Street furniture, trees, people and vehicles are indicative; cut-outs are AI-generated.");
    if ([m.left, m.right].some((b) => b && !b.profile)) notes.push("Buildings without a facade profile are massing only.");
    report.warnings.filter((w) => w.startsWith("Zone widths add up")).forEach((w) => notes.push("CHECK: " + w));
    (site.notes || []).forEach((n) => notes.push(String(n)));
    let cut = false;
    notes.forEach((n) => {
      wrap(n, mm(2), mm(69)).forEach((line) => {
        if (y < o.bottom) { cut = true; return; }
        d.text("A-TEXT-G", [x, y], mm(2), line, "l"); y -= mm(3.9);
      });
      y -= mm(2.2);
    });
    if (cut) report.warnings.push("Not all notes fit on the sheet; the full list is in the report.");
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
      if (e.t === "insert") return `<use href="#${e.name}" transform="translate(${pt(e.p)}) scale(${n(e.sx)},${n(e.sy)})"/>`;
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
