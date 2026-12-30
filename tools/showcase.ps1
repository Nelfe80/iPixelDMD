# Run in PowerShell 7 from the repository root after publishing iPixelDMD.
# npm install --prefix .\artifacts\showcase --ignore-scripts --no-save gifenc@1.0.3
$ErrorActionPreference='Stop'
$a=[Reflection.Assembly]::LoadFrom((Resolve-Path .\artifacts\standalone\iPixelDMD.dll))
$m=[Activator]::CreateInstance($a.GetType('IPixelDmd.Matrix'), [object[]]@(64,16))
$v=$a.GetType('IPixelDmd.Visuals')
$c=$a.GetType('IPixelDmd.TextSource').GetMethod('Counter',[Reflection.BindingFlags]'NonPublic,Static')
$all=@{}
function Convert-DisplayFrames($items,$hold){
  foreach($frame in $items){@{rgb=[Convert]::ToBase64String($frame.Rgb);ms=if($hold){$hold}else{$frame.Delay}}}
}
$all.counter=@(Convert-DisplayFrames @($c.Invoke($null,@($m,$true,$true)),$c.Invoke($null,@($m,$false,$true))) 2200)
$all.ticker=@(Convert-DisplayFrames ($v.GetMethod("Scroll").Invoke($null,@("P1 123450    P2 87600",$m,0x63F0C0,16,$false))) 0)
$all.live=@(Convert-DisplayFrames @($v.GetMethod("Text").Invoke($null,@("21.5°C",$m,0xFFBD48)),$v.GetMethod("Text").Invoke($null,@("12:45",$m,0x5EF5BE)),$v.GetMethod("Text").Invoke($null,@('BTC $84K',$m,0xFF8423)),$v.GetMethod("Text").Invoke($null,@("MSFT 435",$m,0x68B6FF))) 1850)
$all | ConvertTo-Json -Depth 4 -Compress |Set-Content -LiteralPath .\artifacts\samples17.json -Encoding utf8NoBOM
node .\tools\showcase.cjs
if($LASTEXITCODE -ne 0){throw "Showcase render failed"}
