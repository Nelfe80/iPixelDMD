param([switch]$SkipInstaller)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    $out = New-Item -ItemType Directory -Path .\dist -Force
    $stage = Join-Path .\artifacts ([Guid]::NewGuid().ToString('N'))
    $ext = New-Item -ItemType Directory -Path (Join-Path $stage 'iPixel-Chrome') -Force
    Copy-Item -LiteralPath .\chrome\manifest.json,.\chrome\worker.js,.\chrome\_locales,.\docs\attract-clock.js,.\docs\index.html,.\docs\app.js,.\docs\editor.js,.\docs\style.css,.\docs\arcade.js,.\docs\arcade.wav,.\docs\pixel.js,.\docs\samples -Destination $ext.FullName -Recurse -Force
    $chromeZip = Join-Path $out.FullName 'iPixel-Chrome.zip'
    Compress-Archive -Path (Join-Path $ext.FullName '*') -DestinationPath $chromeZip -Force
    $notices = New-Item -ItemType Directory -Path .\artifacts\standalone\notices -Force
    Copy-Item -LiteralPath .\arcade\Jint-LICENSE.txt,.\arcade\NAudio-LICENSE.txt,.\arcade\Acornima-LICENSE.txt,.\arcade\QRCoder-LICENSE.txt -Destination $notices.FullName -Force
    $packages = if ($env:NUGET_PACKAGES) { $env:NUGET_PACKAGES } else { Join-Path $env:USERPROFILE '.nuget\packages' }
    $runtime=Get-Content -LiteralPath .\artifacts\standalone\iPixelArcade.runtimeconfig.json -Raw | ConvertFrom-Json
    foreach($fx in $runtime.runtimeOptions.includedFrameworks) {
        $id=$fx.name.ToLowerInvariant()+'.runtime.win-x64'
        $package=Join-Path $packages "$id\$($fx.version)"
        if(Test-Path $package){
            Get-ChildItem -LiteralPath $package -File | Where-Object Name -Match '^(license|third-party-notices)' | ForEach-Object {
                Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $notices.FullName "$id-$($_.Name)") -Force
            }
        }
    }
    $win = New-Item -ItemType Directory -Path (Join-Path $stage 'win-x64') -Force
    $bin = New-Item -ItemType Directory -Path (Join-Path $win.FullName 'bin') -Force
    Get-ChildItem -LiteralPath .\artifacts\standalone -Force | Copy-Item -Destination $bin.FullName -Recurse -Force
    Copy-Item -LiteralPath .\README.md,.\docs,.\examples -Destination $win.FullName -Recurse -Force
    $zip = Join-Path $out.FullName 'iPixelDMD-win-x64.zip'
    Compress-Archive -Path (Join-Path $win.FullName '*') -DestinationPath $zip -Force
    $assets = @($zip,$chromeZip)
    if (-not $SkipInstaller) {
        $compiler = @("$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe","${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe","$env:ProgramFiles\Inno Setup 7\ISCC.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
        if (!$compiler) { throw 'Inno Setup 6 ou 7 requis.' }
        & $compiler /Qp .\installer\iPixelDMD.iss
        if ($LASTEXITCODE -ne 0) { throw "Échec de la création de l'installateur." }
        $assets += Join-Path $out.FullName 'iPixelDMD-Setup.exe'
    }
    Get-FileHash -LiteralPath $assets -Algorithm SHA256 | ForEach-Object { $_.Hash.ToLowerInvariant() + '  ' + (Split-Path $_.Path -Leaf) } | Set-Content -Encoding ascii .\dist\SHA256SUMS.txt
} finally { Pop-Location }
