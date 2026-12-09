param(
  [ValidateRange(1,16)][int]$Floor=15,
  [switch]$Golden,
  [string]$Output
)
$root=Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $root
Add-Type -AssemblyName System.Drawing
$maps=[IO.File]::ReadAllText((Resolve-Path 'dist/assets/data/residential-floors.js')).Trim().Replace('window.YetbuiltResidentialFloors=','').TrimEnd(';') | ConvertFrom-Json
$light=if($Golden){'golden'}else{'day'}
$outline=$maps.canopyHighlights.$light[$Floor-1]
$image=[System.Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath "source/heroes/canopy-$light.png").Path)
$graphics=[System.Drawing.Graphics]::FromImage($image)
$graphics.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$mask=$maps.canopyOcclusions.$light."$Floor"
if($mask){$graphics.ExcludeClip([Drawing.Rectangle]::new((599+$mask[0]),0,($mask[1]-$mask[0]),$image.Height))}
$shadow=[System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(115,20,61,55),4)
$pen=[System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(214,255,245),1.4)
$path=[System.Drawing.Drawing2D.GraphicsPath]::new()
foreach($command in [regex]::Matches($outline,'([MLQZ])([0-9. ]*)')){
  $coords=@($command.Groups[2].Value.Trim().Split(' ',[StringSplitOptions]::RemoveEmptyEntries) | ForEach-Object {[single]$_})
  switch($command.Groups[1].Value){
    'M' {$path.StartFigure();$x,$y=$coords}
    'L' {$path.AddLine($x,$y,$coords[0],$coords[1]);$x,$y=$coords}
    'Q' {
      $cx,$cy,$ex,$ey=$coords
      $path.AddBezier($x,$y,$x+2*($cx-$x)/3,$y+2*($cy-$y)/3,$ex+2*($cx-$ex)/3,$ey+2*($cy-$ey)/3,$ex,$ey)
      $x,$y=$ex,$ey
    }
    'Z' {$path.CloseFigure()}
  }
}
$brush=[System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(51,180,242,231))
$graphics.FillPath($brush,$path)
$brush.Dispose()
$graphics.DrawPath($shadow,$path)
$graphics.DrawPath($pen,$path)
$path.Dispose()
if(-not $Output){$Output=Join-Path $env:TEMP "yetbuilt-canopy-floor-$Floor-$light.png"}
$image.Save($Output,[System.Drawing.Imaging.ImageFormat]::Png)
$pen.Dispose();$shadow.Dispose();$graphics.Dispose();$image.Dispose()
Pop-Location
Write-Output $Output
