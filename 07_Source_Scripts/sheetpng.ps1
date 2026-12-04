$dir = $PSScriptRoot
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
Add-Type -AssemblyName System.Drawing
foreach ($e in @(@('Sheet_01_Section_and_Plan', 3508, 4967), @('Sheet_02_Building_Character', 2480, 3508))) {
  $n, $w, $h = $e
  "<body style='margin:0'><img src='$n.svg' style='width:${w}px;height:${h}px;display:block'>" | Set-Content "$dir\build\p_$n.html"
  Start-Process $edge -Wait -ArgumentList '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', "--user-data-dir=`"$env:TEMP\ss_edge`"", "--screenshot=`"$dir\build\$n.png`"", "--window-size=$w,$h", "`"file:///$($dir -replace '\\','/')/build/p_$n.html`""
  $i = [Drawing.Image]::FromFile("$dir\build\$n.png"); "$n $($i.Width)x$($i.Height)"
  $ph = 2400; $pw = [int]($ph * $i.Width / $i.Height)
  $sm = New-Object Drawing.Bitmap $pw, $ph; $g = [Drawing.Graphics]::FromImage($sm); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($i, 0, 0, $pw, $ph); $sm.Save("$dir\build\v_$n.png"); $g.Dispose(); $sm.Dispose(); $i.Dispose()
}
