$ErrorActionPreference = 'Stop'
$w = $PSScriptRoot; $b = Join-Path $w 'build'; $s = Join-Path $env:TEMP 'street_section_build'; New-Item -ItemType Directory -Force $s | Out-Null
$py = 'C:\Program Files\QGIS 3.34.12\apps\Python312\python.exe'; $env:PYTHONHOME = Split-Path $py
$env:PYTHONDONTWRITEBYTECODE = '1'
& $py (Join-Path $w 'finish.py'); if ($LASTEXITCODE) { throw 'finish.py failed' }
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
function Url($p) { ([Uri](Get-Item $p).FullName).AbsoluteUri }
$bf = (Get-Item $b).FullName
Start-Process $edge -Wait -ArgumentList '--headless','--disable-gpu',"--user-data-dir=`"$s\edgeprof`"",'--hide-scrollbars','--force-device-scale-factor=1','--window-size=3508,4967',"--screenshot=`"$bf\Combined_Street_Drawing.png`"","`"$(Url "$b\png.html")`""
Start-Process $edge -Wait -ArgumentList '--headless','--disable-gpu','--no-pdf-header-footer',"--user-data-dir=`"$s\edgeprof`"","--print-to-pdf=`"$bf\Site_Interpretation_Report.pdf`"","`"$(Url "$b\report.html")`""

# reopen every DWG and DXF in AutoCAD and count entities per layer
$acc = 'C:\Program Files\Autodesk\AutoCAD 2026\accoreconsole.exe'
$chk = @'
(progn (setq t1 (ssget "_X") i 0 acc nil) (if t1 (repeat (sslength t1) (setq l (cdr (assoc 8 (entget (ssname t1 i)))) p (assoc l acc) acc (if p (subst (cons l (1+ (cdr p))) p acc) (cons (cons l 1) acc)) i (1+ i)))) (princ))
(progn (foreach p (vl-sort acc '(lambda (a z) (< (car a) (car z)))) (princ (strcat "\nCOUNT|" (car p) "|" (itoa (cdr p))))) (setq n 0 y (tblnext "LAYER" T)) (while y (setq n (1+ n) y (tblnext "LAYER"))) (princ (strcat "\nLAYERS|" (itoa n))) (princ (strcat "\nUNITS|" (itoa (getvar "INSUNITS")))) (princ "\n"))
_.AUDIT
_N
_.QUIT
_Y
'@
[IO.File]::WriteAllText("$bf\check.scr", ($chk -replace "`r?`n","`r`n") + "`r`n")
$res = @{}
foreach ($f in Get-ChildItem $b -File | Where-Object Extension -in '.dwg','.dxf' | Sort-Object Name) {
  $copy = "$s\chk_$($f.Name)"; Copy-Item $f.FullName $copy -Force
  $log = "$bf\chk_$($f.Name).log"
  $p = Start-Process $acc -ArgumentList "/i `"$copy`" /s `"$bf\check.scr`" /l en-US" -PassThru -NoNewWindow -RedirectStandardOutput $log -WorkingDirectory $bf
  if (-not $p.WaitForExit(120000)) { $p.Kill(); "$($f.Name) TIMEOUT"; continue }
  $l = ([Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($log)) -replace "`0",'' -replace [char]8,'') -split "`r?`n"
  $counts = @($l | Where-Object { $_ -match '^COUNT\|' })
  $res[$f.Name] = $counts -join ';'
  $total = ($counts | ForEach-Object { [int]($_ -split '\|')[2] } | Measure-Object -Sum).Sum
  $audit = $l | Where-Object { $_ -match 'Total errors found' } | Select-Object -First 1
  "$($f.Name): entities=$total $($l | Where-Object { $_ -match '^(LAYERS|UNITS)\|' }) audit=[$audit]"
}
foreach ($n in 'Street_Section_and_Plan_Master','Street_Section','Street_Plan','Facade_Character','Sheet_01_Section_and_Plan','Sheet_02_Building_Character') { "$n DWG/DXF per-layer counts match: $($res["$n.dwg"] -ne '' -and $res["$n.dwg"] -eq $res["$n.dxf"])" }
"master layers used:"; $res['Street_Section_and_Plan_Master.dwg'] -replace 'COUNT\|',''
Add-Type -AssemblyName System.Drawing
$i = [Drawing.Image]::FromFile("$bf\Combined_Street_Drawing.png"); "png $($i.Width)x$($i.Height)"
$sm = New-Object Drawing.Bitmap 1100, 1558; $g = [Drawing.Graphics]::FromImage($sm); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($i, 0, 0, 1100, 1558); $sm.Save("$bf\png_preview.png"); $g.Dispose(); $sm.Dispose(); $i.Dispose()
