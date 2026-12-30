param([switch]$SkipInstaller)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    $out = New-Item -ItemType Directory -Path .\dist -Force
    $win = New-Item -ItemType Directory -Path .\artifacts\win-x64 -Force
    $bin = New-Item -ItemType Directory -Path .\artifacts\win-x64\bin -Force
    Get-ChildItem -LiteralPath .\artifacts\standalone -Force | Copy-Item -Destination $bin.FullName -Recurse -Force
    Copy-Item -LiteralPath .\README.md,.\docs,.\examples -Destination $win.FullName -Recurse -Force
    $zip = Join-Path $out.FullName 'iPixelDMD-win-x64.zip'
    Compress-Archive -Path .\artifacts\win-x64\* -DestinationPath $zip -Force
    $assets = @($zip)
    if (-not $SkipInstaller) {
        $compiler = @("$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe","${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe","$env:ProgramFiles\Inno Setup 7\ISCC.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
        if (!$compiler) { throw 'Inno Setup 6 ou 7 requis.' }
        & $compiler /Qp .\installer\iPixelDMD.iss
        if ($LASTEXITCODE -ne 0) { throw "Échec de la création de l'installateur." }
        $assets += Join-Path $out.FullName 'iPixelDMD-Setup.exe'
    }
    Get-FileHash -LiteralPath $assets -Algorithm SHA256 | ForEach-Object { $_.Hash.ToLowerInvariant() + '  ' + (Split-Path $_.Path -Leaf) } | Set-Content -Encoding ascii .\dist\SHA256SUMS.txt
} finally { Pop-Location }
