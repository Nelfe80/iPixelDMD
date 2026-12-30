param([switch]$SkipInstaller)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    & .\native\build.cmd
    if ($LASTEXITCODE -ne 0) { throw 'Échec de compilation des DLL. Vérifier Visual C++ et le SDK Windows.' }
    foreach ($project in @('src\iPixelDMD.csproj','studio\iPixelStudio.csproj','maker\iPixelMaker.csproj','live\iPixelLive.csproj','arcade\iPixelArcade.csproj')) {
        dotnet publish $project -c Release -r win-x64 --self-contained true -p:PublishSingleFile=false -p:DebugType=None -p:SatelliteResourceLanguages=fr -o .\artifacts\standalone
        if ($LASTEXITCODE -ne 0) { throw "Échec de publication $project" }
    }
    Copy-Item -LiteralPath .\dist\DmdDevice.dll,.\dist\DmdDevice64.dll -Destination .\artifacts\standalone -Force
    & .\artifacts\standalone\iPixelDMD.exe selftest
    if ($LASTEXITCODE -ne 0) { throw 'Échec des tests' }
    & .\artifacts\standalone\iPixelArcade.exe selftest
    if ($LASTEXITCODE -ne 0) { throw 'Échec des tests Arcade' }
    & .\installer\package.ps1 -SkipInstaller:$SkipInstaller
} finally { Pop-Location }
