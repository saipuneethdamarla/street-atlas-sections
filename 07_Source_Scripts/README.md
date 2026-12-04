# Source scripts (reference only)

These record how the Training 01 outputs were generated. They were run from a temporary folder and are
not a ready-to-run package from this location: paths and folder layout would need adjusting.

- trace.py, entourage.json: people, tree, planting and vehicles traced from the cut-outs in
  github.com/saipuneethdamarla/Architectural_Section_Rendering (build.ps1 expects a clone in ../ref_repo)
- gen.py: single geometry source; writes the AutoCAD scripts and the SVG files
- build.ps1: runs gen.py and AutoCAD (DWG, DXF, PDF)
- finish.py: dimensional schedule, updated report, PNG page (expects report.html one level above)
- deliver.ps1: PNG and report PDF, DWG/DXF reopen check
- report.html: first-stage report text. The first-stage script (stage01.ps1) is not included.

Prerequisites: AutoCAD 2026 (accoreconsole.exe), Python 3.12 from QGIS 3.34.12 with openpyxl,
Microsoft Edge.
- facades.py: cut profiles of both buildings and the Drawing 03 facade bays, drawn by eye from the site photos (class C)
- compose.py: combined rendered sheet (rendered section, CAD plan, legend, notes, Drawing 03)
- sheets.py: 06_Final_Presentation/Sheet_01_Section_and_Plan (house sheet format) and Sheet_02_Building_Character
- sheetpng.ps1: PNG exports of the two sheets. These two supersede Combined_Rendered_Sheet and Combined_Street_Drawing, now kept in 06_Final_Presentation/superseded.
