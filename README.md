# Street Section and Plan

A free tool for urban design studies: enter the measurements of any street and get a **section on top, a plan below and dimensions at the bottom**, as editable CAD and print-ready files.

**[Open the tool in your browser](https://saipuneethdamarla.github.io/street-section-plan-cad/app/)**

To work offline, download this repository (Code > Download ZIP), unzip it and open `app/index.html`. There is nothing to install, and no site data is uploaded.

![Reference sheet of a hypothetical collector street: section on top, plan below](examples/collector_street/output/sheet.png)

*Reference example: a **hypothetical** collector street made to show the sheet layout and zone types. None of its values describe a real place.* Files: [site file](examples/collector_street/site.json), [outputs](examples/collector_street/output).

## What you get

| Output | Use |
|---|---|
| DXF | Editable CAD drawing in metres, with layers and live dimension entities |
| SVG, PNG, PDF | Illustration software, slides and printing (PDF through the browser's print dialog) |
| Schedule (CSV) | Every width and height with its reliability class and source |
| Checking report | Warnings, missing information, and all estimated or assumed values |

DWG is not written directly: open the DXF in your CAD program and save it as DWG.

## How it works

1. Record the street on site ([field sheet](templates/field_measurement_sheet.csv), [photograph register](templates/photograph_register.csv)).
2. Open the tool, load the blank template and enter the zones from left to right, the buildings and the street items.
3. Read the checks, then download the files. Use **Save site file** to keep your work as a small `.json` file you can share or reopen.

The full walk-through is in the [user guide](docs/guide.md).

## Rules the tool follows

- Every width and height needs a class: **A** verified (with a source), **B** estimated, **C** assumed.
- It never adjusts your numbers. If zone widths do not add up to an independently measured overall width, it says so.
- An unknown building height is drawn as a dashed outline, not guessed.
- Buildings are plain massing unless you supply a facade profile traced from your own photographs.
- Automatically placed people, vehicles and low planting are scale figures only. It never adds trees or street furniture you did not enter.
- It does not check any design standard. Compare your proposal with your local authority's street design guidance.

## Examples

| Example | Files |
|---|---|
| Collector street (hypothetical reference, shown above) | [site file](examples/collector_street/site.json), [outputs](examples/collector_street/output) |
| Parliament Place, Singapore (preliminary; not a measured survey) | [site file](examples/parliament_place/site.json), [outputs](examples/parliament_place/output), [hand-built case study](examples/parliament_place/case_study) |

## Repository layout

| Path | Contents |
|---|---|
| `app/` | The browser tool |
| `templates/` | Blank site file and recording sheets |
| `examples/` | Worked examples |
| `docs/` | User guide, reliability classes, CAD layers, original project brief |
| `00_Inputs/` | Place for your own maps, sketches and photographs (ignored by Git) |
| `tools/` | Optional command line build and cut-out tracer |

## Command line (optional)

With [Node.js](https://nodejs.org) installed:

```
node tools/build.js examples/collector_street/site.json my_output
```

## Tested

The DXF files made from both examples and the blank template were opened in AutoCAD 2026 (core console) and audited with no errors, and edited dimensions kept their format. GDAL (used by QGIS) also reads the example DXF. The page was tested in Microsoft Edge (Chromium). Other browsers and CAD programs have not been tested; please report problems as an issue.

## Licence and credits

- Code (`app/*.js`, `app/index.html`, `index.html`, `tools/`, scripts): [MIT](LICENSE).
- Documents, templates, example site files and drawings: [CC BY 4.0](LICENSE-CC-BY-4.0.md). Credit "Street Section and Plan, saipuneethdamarla".
- Section people, trees and vehicles are traced from AI-generated cut-outs; the plan symbols are drawn by the tool: see [the entourage note](app/ENTOURAGE.md) before commercial use.
- The Parliament Place example uses map data (c) OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)), which keeps its own licence. Site photographs and map imagery are not included.

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
