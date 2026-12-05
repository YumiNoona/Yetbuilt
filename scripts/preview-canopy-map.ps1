param(
  [ValidateRange(1,16)][int]$Floor=15,
  [switch]$Golden,
  [string]$Output
)
$root=Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $root
Add-Type -AssemblyName System.Drawing
$mapText = & node -e "const fs=require('fs');const state={variant:'canopy'};const s=fs.readFileSync('dist/hero-variants.js','utf8');process.stdout.write(JSON.stringify(new Function('state',s+';return canopyFloorContours')(state)))"
$map = $mapText | ConvertFrom-Json
$light=if($Golden){'golden'}else{'day'}
$image=[System.Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath "source/heroes/canopy-$light.png").Path)
$graphics=[System.Drawing.Graphics]::FromImage($image)
$graphics.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$brush=[System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(90,209,245,232))
$pen=[System.Drawing.Pen]::new([System.Drawing.Color]::White,3)
foreach($part in @('left','right')){
  if($part -eq 'left' -and $Floor -gt 12){continue}
  $top=$map.$part.$Floor
  $bottom=$map.$part.([string]($Floor-1))
  $points=[System.Collections.Generic.List[System.Drawing.PointF]]::new()
  foreach($item in $top){$points.Add([System.Drawing.PointF]::new([float]$item[0],[float]$item[1]))}
  for($i=$bottom.Count-1;$i -ge 0;$i--){$points.Add([System.Drawing.PointF]::new([float]$bottom[$i][0],[float]$bottom[$i][1]))}
  $graphics.FillPolygon($brush,$points.ToArray())
  $graphics.DrawPolygon($pen,$points.ToArray())
}
if(-not $Output){$Output=Join-Path $env:TEMP "yetbuilt-canopy-floor-$Floor-$light.png"}
$image.Save($Output,[System.Drawing.Imaging.ImageFormat]::Png)
$pen.Dispose();$brush.Dispose();$graphics.Dispose();$image.Dispose()
Pop-Location
Write-Output $Output
