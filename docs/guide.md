# User guide

## 1. Before the site visit

- Choose where the section is cut and which way you are looking. Left and right in the drawing are your left and right.
- Print the [field measurement sheet](../templates/field_measurement_sheet.csv) and the [photograph register](../templates/photograph_register.csv).
- Follow your institution's safety and ethics rules. Do not stand in traffic to measure, and avoid identifiable people and vehicle plates in published photographs.

## 2. On site

Measure across the street from one building face (or boundary) to the other, zone by zone: footpath, planting, cycle track, carriageway, median, parking and so on. Also measure the overall width separately if you can: it is your check.

Record kerb levels relative to the road, building heights, and the position of trees, lamps and furniture measured from the left face. Photograph each facade as squarely as possible.

## 3. Reliability classes

| Class | Meaning | Example |
|---|---|---|
| A verified | Directly measured or from reliable survey data | Tape or laser measurement, survey drawing |
| B estimated | Interpreted from photographs, maps or sketches | Scaled from a map |
| C assumed | Provisional value | A typical size used until measured |

Class A needs a source. Never present an estimate as a measurement. Check the terms of any map or imagery service before copying or publishing from it.

## 4. Enter the site

Open [the tool](https://saipuneethdamarla.github.io/street-section-plan-cad/app/) (or `app/index.html` from a download), choose **Blank template** and **Load**.

| Part | What to enter |
|---|---|
| Describe the street | Name, area, viewing direction, your name, date |
| Zones | Left to right: type, name, width, class, source; optional use, level and lane count |
| Overall width | Optional independent measurement used as a check |
| Buildings | Name, height (leave empty if unknown), class, source, depth to draw |
| Items | Type, distance from the left face; optional position along the plan, repeat spacing, height, label |
| Plan, sheet and notes | Plan length, section line position, north, scale, paper, mm or m |

Notes on positions:

- **From left face** is measured across the street.
- **Along plan** is measured from the bottom edge of the plan towards the top. The top of the plan is the direction you look in the section. Items on or beyond the section line appear in the section; items behind it appear only in plan. Without a value, an item sits on the section line.
- **North** is the angle in degrees, clockwise, from the top of the plan to north.

## 5. Facade profiles

Without a profile a building is drawn as massing. To show its section character, trace the facade edge from your photographs as a list of `[offset, height]` pairs from the ground up, in metres. A positive offset projects into the street, for example a cornice:

```
[[0.2, 0], [0.2, 1.1], [0, 1.1], [0, 8.4], [0.4, 8.6], [0.4, 9], [0, 9], [0, 10]]
```

Optional in the site file: `wall` (cut wall thickness) and `floors` (floor heights). Add these only if you know or have estimated them, and say so in the notes.

## 6. Read the checks

- **Fix before drawing:** the sheet is not made until these are solved.
- **Warnings:** for example widths that do not add up. Go back to your records; do not just change a number to make it fit.
- **Missing information:** state these limits when you present the drawing.

Download the checking report and submit it with your drawing.

## 7. Outputs

**Sheet layout:** section on top, plan below on the same width axis, dimensions under the plan, legend, notes and scale in a right column.

- **Paper `auto`** (the default) makes a sheet 841 mm wide (the long side of A1) whose height follows the content, so the street fills the page. The title block states the size and scale.
- **A named paper** (A0 to A4 in the list) gives a standard sheet. With orientation `auto`, the tool uses whichever of landscape or portrait allows the larger drawing. A narrow street between tall buildings then occupies less of the page.
- A shorter plan length gives a lower, wider sheet.
- Buildings are drawn out towards the sheet edges for context; that extent is not a measurement and the sheet says so.

- **DXF:** model units are metres. It opens at full size; the sheet is laid out for the paper size and scale shown under Download. Plot at that scale (at 1:100, 1 drawing unit = 10 mm on paper). Dimensions are real dimension entities, so they can be edited.
- **PDF:** choose Print / PDF, then "Save as PDF" with margins none and scale 100%.
- **PNG:** about 150 to 200 dpi.
- **CSV:** opens in any spreadsheet program.

## 8. Existing and proposed

For a design proposal, keep two site files, for example `my-street-existing.json` and `my-street-proposed.json`. Mark proposed values as class C and say "proposed" in the title and notes.

## Site file reference

See [templates/site_template.json](../templates/site_template.json). In `sheet`, set `"bottomDimensions": false` to leave out the dimension strings under the plan, or `"fill": false` to draw buildings only to their entered depth. Zone types: footpath, plaza, shared, bus_stop, planting, verge, median, cycle_track, carriageway, bus_lane, parking, water, setback. Item types: tree, shrub, grass, person, seated, cyclist, car, van, bus, motorcycle, streetlight, bollard, bench, shelter, signal, hydrant.

## Limits

One section and one straight plan strip per sheet. Junctions, curves, slopes along the street and underground services are not drawn. Facade elevations are not generated; the hand-built example in the case study shows one way to add them.
