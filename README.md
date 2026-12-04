# Site-Based Street Section and Street Plan (CAD)

Coordinated, editable CAD documentation of an existing street: a cross-section along a marked Google Earth section line and the matching street plan, presented with the section on top, the plan below, and dimensions and labels at the bottom.

The full specification is in [PROJECT_BRIEF.md](PROJECT_BRIEF.md).

## Status

Preliminary trial run (Training 01: Parliament Place, Singapore). The drawings are **not a measured survey**: no dimension is class A (verified).

![Sheet 01: section A-A and plan](06_Final_Presentation/Sheet_01_Section_and_Plan.png)

- Sheet 01, section, plan and dimensions (1:100 at A1): [PDF](06_Final_Presentation/Sheet_01_Section_and_Plan.pdf), [DWG](06_Final_Presentation/Sheet_01_Section_and_Plan.dwg), [DXF](06_Final_Presentation/Sheet_01_Section_and_Plan.dxf), [SVG](06_Final_Presentation/Sheet_01_Section_and_Plan.svg)
- Sheet 02, building character (1:100 at A2): [PNG](06_Final_Presentation/Sheet_02_Building_Character.png), [PDF](06_Final_Presentation/Sheet_02_Building_Character.pdf), [DWG](06_Final_Presentation/Sheet_02_Building_Character.dwg), [DXF](06_Final_Presentation/Sheet_02_Building_Character.dxf), [SVG](06_Final_Presentation/Sheet_02_Building_Character.svg)
- [Rendered section (presentation image, not CAD)](08_Rendered_Section)
- [Superseded combined sheets](06_Final_Presentation/superseded)
- [Master CAD](02_CAD_Master), [section](03_Street_Section), [plan](04_Street_Plan)
- [Dimensional schedule and legend](05_Dimensions_and_Legend)
- [Site interpretation report and photograph register](01_Reference_Analysis)

Open points:

- Drawn width is 21.5 m (hand sketch); OpenStreetMap outlines give about 19.3 m.
- The 5 m carriageway conflicts with a two-lane map tag nearby.
- Furniture, planting, storey levels and positions along the street are assumed.
- Facades are drawn by eye from site photos (class C), see Sheet 02. The plan on Sheet 01 is a 22 m strip; the separate plan drawing is 30 m. Neither includes the road junction.
- No graphic reference sheet was supplied, and Singapore (LTA) standards have not been consulted.

## Inputs

Original input files (satellite image, sketch, photographs, reference drawing) are kept outside this repository. The folders under `00_Inputs` hold descriptions only, and `.gitignore` blocks other files there.

## Workflow

| Stage | Work | Status |
|---|---|---|
| 01 | Reference analysis | Preliminary |
| 02 | Dimensional assessment | Preliminary, unmeasured |
| 03 | Initial section and plan | Preliminary |
| 04 | Section and plan coordination | Done for the current geometry |
| 05 | CAD development | DWG, DXF, SVG, PDF produced |
| 06 | Validation | DWG and DXF reopened in AutoCAD core console; site accuracy not verified |
| 07 | Final delivery | Not final |

[Source scripts](07_Source_Scripts) are included for reference. People, trees and vehicles are traced from cut-outs in [Architectural_Section_Rendering](https://github.com/saipuneethdamarla/Architectural_Section_Rendering).

## Conventions

- [CAD layers](docs/cad_layers.csv)
- [Dimensional reliability classes](docs/dimension_confidence.md)
- [Dimensional schedule template](docs/templates/dimensional_schedule.csv)
- [Photograph register template](docs/templates/photograph_register.csv)

Priority order: site accuracy, dimensional consistency, CAD editability, presentation quality.

## Notes

- The output folders mirror the `Street_Section_and_Plan/` structure in section 13 of the brief; this repository root takes the place of that folder. `08_Rendered_Section` is an addition for the presentation render.
- Map data used for checks and the Gallery height: (c) OpenStreetMap contributors (ODbL).
- DWG files are added only when a genuine DWG export has been made and checked.
- CAD, PDF, image and spreadsheet files are treated as binary. If they grow large, consider Git LFS.
- Google Earth imagery and site photographs may carry licensing or privacy limits. Check these before making the repository public.
