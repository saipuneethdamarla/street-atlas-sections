# Site-Based Street Section and Street Plan (CAD)

Coordinated, editable CAD documentation of an existing street: a cross-section along a marked Google Earth section line and the matching street plan, presented with the section on top, the plan below, and dimensions and labels at the bottom.

The full specification is in [PROJECT_BRIEF.md](PROJECT_BRIEF.md).

## Status

Repository scaffold only. No site inputs have been added and no analysis or drawings have been produced.

## Inputs needed

| Folder | Content |
|---|---|
| [00_Inputs/01_Google_Earth](00_Inputs/01_Google_Earth) | Satellite image with the yellow section line |
| [00_Inputs/02_Sketch](00_Inputs/02_Sketch) | Hand-drawn section sketch |
| [00_Inputs/03_Site_Photos](00_Inputs/03_Site_Photos) | Site photographs along the study street |
| [00_Inputs/04_Graphic_Reference](00_Inputs/04_Graphic_Reference) | Combined section and plan reference drawing |

Original input files are never modified or overwritten.

## Workflow

| Stage | Work | Output folder | Done |
|---|---|---|---|
| 01 | Reference analysis | `01_Reference_Analysis` | [ ] |
| 02 | Dimensional assessment | `05_Dimensions_and_Legend` | [ ] |
| 03 | Initial section and plan | `03_Street_Section`, `04_Street_Plan` | [ ] |
| 04 | Section and plan coordination | `02_CAD_Master` | [ ] |
| 05 | CAD development | `02_CAD_Master`, `03_Street_Section`, `04_Street_Plan` | [ ] |
| 06 | Validation | all | [ ] |
| 07 | Final delivery | `06_Final_Presentation` | [ ] |

## Conventions

- [CAD layers](docs/cad_layers.csv)
- [Dimensional reliability classes](docs/dimension_confidence.md)
- [Dimensional schedule template](docs/templates/dimensional_schedule.csv)
- [Photograph register template](docs/templates/photograph_register.csv)

Priority order: site accuracy, dimensional consistency, CAD editability, presentation quality.

## Notes

- The output folders mirror the `Street_Section_and_Plan/` structure in section 13 of the brief; this repository root takes the place of that folder.
- DWG files are added only when a genuine DWG export has been made and checked.
- CAD, PDF, image and spreadsheet files are treated as binary. If they grow large, consider Git LFS.
- Google Earth imagery and site photographs may carry licensing or privacy limits. Check these before making the repository public.
