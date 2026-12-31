# Windows-only. Supply the official x64 DmdDevice64.dll from a trusted Freezy ZIP.
# No installation, ROMs, tables, real Bluetooth connection or registry changes.
param(
    [Parameter(Mandatory=$true)][string]$FreezyDll,
    [string]$EngineDir = (Join-Path $PSScriptRoot '..\artifacts\standalone'),
    [int]$Port=17891
)
$ErrorActionPreference='Stop'
if(Get-Process -Name iPixelDMD -ErrorAction SilentlyContinue){throw 'Stop the running engine before this test.'}
if($Port -lt 1024 -or $Port -gt 65535){throw 'Invalid port'}
$exe=(Resolve-Path -LiteralPath (Join-Path $EngineDir 'iPixelDMD.exe')).Path
$adapter=(Resolve-Path -LiteralPath (Join-Path $EngineDir 'DmdDevice64.dll')).Path
$free=(Resolve-Path -LiteralPath $FreezyDll).Path
if((Get-FileHash -LiteralPath $free).Hash -eq (Get-FileHash -LiteralPath $adapter).Hash){throw 'Use the Freezy library for the pinball publisher.'}
$work=Join-Path $PSScriptRoot ("..\artifacts\pinball-check-"+[guid]::NewGuid().ToString('N'))
$menu=(New-Item -ItemType Directory -Path (Join-Path $work 'menu') -Force).FullName
$table=(New-Item -ItemType Directory -Path (Join-Path $work 'table') -Force).FullName
$work=Split-Path -Parent $menu
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:exe /platform:x64 "/out:$menu\probe.exe" (Join-Path $PSScriptRoot 'PinballPublisher.cs')
if($LASTEXITCODE -ne 0){throw 'Compiler failed'}
Copy-Item -LiteralPath "$menu\probe.exe" -Destination $table
Copy-Item -LiteralPath $adapter -Destination $menu
Copy-Item -LiteralPath $free -Destination "$table\DmdDevice64.dll"
function Invoke-DmdPublisher([string]$folder,[string]$mode) {
    $child=Start-Process -FilePath "$folder\probe.exe" -ArgumentList $mode -WindowStyle Hidden -WorkingDirectory $folder -PassThru -RedirectStandardOutput "$folder\output.txt" -RedirectStandardError "$folder\error.txt"
    if(!$child.WaitForExit(60000)){Stop-Process -Id $child.Id;throw 'Test publisher timeout'}
    if($child.ExitCode -ne 0){throw "Publisher failed. See $folder\error.txt"}
    Start-Sleep -Milliseconds 250
    $state=(& $exe status | Out-String)
    $state.Trim()
    if($state -notmatch 'SIMULATION'){throw 'Not a simulation'}
    if($mode -eq 'menu' -and $state -notmatch '64 × 16\s+Marquee Manager'){throw 'Missing Marquee Manager frame'}
    if($mode -eq 'table' -and ($state -notmatch '64 × 16\s+Pinball' -or $state -notmatch '90 received frame')){throw 'Missing pinball frames'}
}
$language=$env:IPIXEL_LANG
$oldConfig=$env:DMDDEVICE_CONFIG
$service=$null
try{
    $env:IPIXEL_LANG='en'
    $env:DMDDEVICE_CONFIG=Join-Path $table 'DmdDevice.ini'
    Set-Content -LiteralPath $env:DMDDEVICE_CONFIG -Encoding ascii -Value @('[global]','skipanalytics = true','[virtualdmd]','enabled = false','[alphanumeric]','enabled = false','[networkstream]','enabled = false','url = ws://127.0.0.1/dmd')
    $before=(Get-FileHash -LiteralPath $env:DMDDEVICE_CONFIG).Hash
    & $exe pinball --config $env:DMDDEVICE_CONFIG --port $Port
    if($LASTEXITCODE -ne 0){throw 'Setup failed'}
    $service=Start-Process -FilePath $exe -ArgumentList "serve --simulate --wait --trace --pinball --port $Port" -WindowStyle Hidden -WorkingDirectory $work -PassThru -RedirectStandardOutput "$work\engine.txt" -RedirectStandardError "$work\errors.txt"
    for($i=0;$i -lt 100;$i++){
        if($service.HasExited){throw "Simulation failed. See $work\errors.txt"}
        if(Select-String -LiteralPath "$work\engine.txt" -Quiet -SimpleMatch "127.0.0.1:$Port/dmd"){break}
        Start-Sleep -Milliseconds 200
    }
    if($i -eq 100){throw 'No receiver'}
    Invoke-DmdPublisher $menu 'menu'
    Invoke-DmdPublisher $table 'table'
    Invoke-DmdPublisher $menu 'menu'
    & $exe pinball --disable
    if($LASTEXITCODE -ne 0 -or (& $exe status | Out-String) -match 'ws://'){throw 'Listener still active'}
    & $exe pinball --port $Port --test
    if($LASTEXITCODE -ne 0 -or (& $exe status | Out-String) -notmatch '1 received frame'){throw 'Reactivation failed'}
    & $exe pinball --config $env:DMDDEVICE_CONFIG --restore
    if((Get-FileHash -LiteralPath $env:DMDDEVICE_CONFIG).Hash -ne $before){throw 'INI changed after restore'}
    'OK Marquee Manager -> Freezy -> Marquee Manager, restart, test score and INI recovery'
}finally{
    if($service -and !$service.HasExited){
        & $exe stop
        if(!$service.WaitForExit(15000)){Stop-Process -Id $service.Id}
    }
    $env:IPIXEL_LANG=$language
    $env:DMDDEVICE_CONFIG=$oldConfig
}
