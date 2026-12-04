# Source scripts (reference only)

These record how the Training 01 outputs were generated. They were run from a temporary folder and are
not a ready-to-run package from this location: paths and folder layout would need adjusting.

- gen.py: single geometry source; writes the AutoCAD scripts and the SVG files
- build.ps1: runs gen.py and AutoCAD (DWG, DXF, PDF)
- finish.py: dimensional schedule, updated report, PNG page (expects report.html one level above)
- deliver.ps1: PNG and report PDF, DWG/DXF reopen check
- report.html: text of the first-stage report

Prerequisites: AutoCAD 2026 (accoreconsole.exe), Python 3.12 from QGIS 3.34.12 with openpyxl,
Microsoft Edge.
