param([string[]]$Kinds = @('master','section','plan','facades','sheet_street','sheet_character','legend'))
$ErrorActionPreference = 'Stop'
$w = $PSScriptRoot; $b = Join-Path $w 'build'
$py = 'C:\Program Files\QGIS 3.34.12\apps\Python312\python.exe'
$env:PYTHONHOME = Split-Path $py
if (Test-Path $b) { Remove-Item "$b\*" -Recurse -Force }
& 'C:\Program Files\QGIS 3.34.12\bin\python-qgis-ltr.bat' (Join-Path $w 'trace.py') (Join-Path (Split-Path $w) 'ref_repo\entourage') (Join-Path $w 'entourage.json'); if ($LASTEXITCODE) { throw 'trace failed' }
& $py (Join-Path $w 'gen.py'); if ($LASTEXITCODE) { throw 'generator failed' }
$acc = 'C:\Program Files\Autodesk\AutoCAD 2026\accoreconsole.exe'
foreach ($k in $Kinds) {
  $p = Start-Process $acc -ArgumentList "/s `"$b\$k.scr`" /l en-US" -PassThru -NoNewWindow -RedirectStandardOutput "$b\$k.log" -WorkingDirectory $b
  if (-not $p.WaitForExit(420000)) { $p.Kill(); "$k TIMEOUT" }
  $log = ([IO.File]::ReadAllText("$b\$k.log") -replace "`0",'' -replace [char]8,'') -split "`r?`n" | Where-Object { $_.Trim() }
  $bad = $log | Select-String -Pattern 'HATCHFAIL$|error|Unknown command|Invalid|requires|\*Cancel\*|not found' | Select-Object -First 8
  "== $k complete=$([bool]($log -match '^BUILD-COMPLETE')) problems=$(@($bad).Count)"
  $bad | ForEach-Object { "   line $($_.LineNumber): $($_.Line)" }
}
Get-ChildItem $b -File | Where-Object Extension -in '.dwg','.dxf','.pdf','.svg' | ForEach-Object { "{0} {1}" -f $_.Name, $_.Length }
