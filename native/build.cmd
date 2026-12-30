@echo off
setlocal
pushd "%~dp0"
for /f "usebackq tokens=*" %%i in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VSROOT=%%i"
if not defined VSROOT exit /b 2
if not exist "..\artifacts\native" mkdir "..\artifacts\native"
if not exist "..\dist" mkdir "..\dist"
call :compile x64 DmdDevice64
if errorlevel 1 exit /b 1
call :compile x86 DmdDevice
if errorlevel 1 exit /b 1
popd
exit /b 0

:compile
setlocal
call "%VSROOT%\VC\Auxiliary\Build\vcvarsall.bat" %1 >nul
if errorlevel 1 exit /b 1
cl.exe /nologo /std:c++17 /O2 /MT /W4 /EHsc /LD /Fo"..\artifacts\native\%2.obj" DmdDevice.cpp /link /DEF:DmdDevice.def /OUT:"..\dist\%2.dll" /IMPLIB:"..\artifacts\native\%2.lib"
exit /b %errorlevel%
