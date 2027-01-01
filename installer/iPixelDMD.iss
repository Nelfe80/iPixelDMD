#define AppVersion "0.1.16"
[Setup]
AppId={{76679458-605A-4033-AB00-419A8F7575BB}
AppName=iPixelDMD
AppVersion={#AppVersion}
AppPublisher=Nelfe80
AppPublisherURL=https://github.com/Nelfe80/iPixelDMD
AppSupportURL=https://github.com/Nelfe80/iPixelDMD/issues
DefaultDirName={localappdata}\Programs\iPixelDMD
DefaultGroupName=iPixelDMD
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.19041
OutputDir=..\dist
OutputBaseFilename=iPixelDMD-Setup
UninstallDisplayIcon={app}\bin\iPixelStudio.exe
Compression=lzma2/normal
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no
Uninstallable=not IsExtraction
VersionInfoVersion={#AppVersion}.0

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"

[CustomMessages]
en.RetroBatSetup=Set up RetroBat pinball
fr.RetroBatSetup=Configurer les flippers RetroBat
en.PinballSetup=Set up pinball
fr.PinballSetup=Configurer le flipper
en.PinballStart=Start pinball input
fr.PinballStart=Démarrer l’entrée flipper
en.PinballTest=Test pinball score
fr.PinballTest=Tester le score du flipper
en.PinballDisable=Disable pinball input
fr.PinballDisable=Désactiver l’entrée flipper
en.PinballRestore=Restore pinball settings
fr.PinballRestore=Restaurer les réglages du flipper
en.Shortcuts=Create desktop shortcuts for Studio, Maker, Live and Arcade
fr.Shortcuts=Créer les raccourcis Studio, Maker, Live et Arcade sur le Bureau
en.SetupDmd=Set up Marquee Manager
fr.SetupDmd=Configurer Marquee Manager
en.RestoreDmd=Restore DMD settings
fr.RestoreDmd=Restaurer la configuration DMD
en.EngineStop=Stop engine
fr.EngineStop=Arrêter le moteur
en.AppFolder=iPixelDMD folder
fr.AppFolder=Dossier iPixelDMD
en.Docs=iPixelDMD guide
fr.Docs=Guide iPixelDMD
en.Configure=Choose config.ini to set up Marquee Manager
fr.Configure=Configurer Marquee Manager en sélectionnant config.ini
en.Launch=Launch iPixel Studio
fr.Launch=Ouvrir iPixel Studio

[Tasks]
Name: "desktop"; Description: "{cm:Shortcuts}"; Flags: unchecked

[Files]
Source: "..\artifacts\standalone\*"; DestDir: "{app}\bin"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\docs\*"; DestDir: "{app}\docs"; Flags: ignoreversion recursesubdirs
Source: "..\examples\*"; DestDir: "{app}\examples"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{group}\{cm:RetroBatSetup}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "pinball --retrobat"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:PinballSetup}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "pinball --setup"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:PinballStart}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "pinball --dialog"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:PinballTest}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "pinball --test --dialog"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:PinballDisable}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "pinball --disable --dialog"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:PinballRestore}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "pinball --restore"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\iPixel Arcade"; Filename: "{app}\bin\iPixelArcade.exe"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{userdesktop}\iPixel Arcade"; Filename: "{app}\bin\iPixelArcade.exe"; Tasks: desktop; Check: not IsExtraction
Name: "{group}\iPixel Studio"; Filename: "{app}\bin\iPixelStudio.exe"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\iPixel Maker"; Filename: "{app}\bin\iPixelMaker.exe"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\iPixel Live"; Filename: "{app}\bin\iPixelLive.exe"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:SetupDmd}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "marquee"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:RestoreDmd}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "marquee --restore"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:EngineStop}"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "stop"; WorkingDir: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:AppFolder}"; Filename: "{app}"; Check: not IsExtraction
Name: "{group}\{cm:Docs}"; Filename: "https://github.com/Nelfe80/iPixelDMD#readme"; Check: not IsExtraction
Name: "{userdesktop}\iPixel Studio"; Filename: "{app}\bin\iPixelStudio.exe"; Tasks: desktop; Check: not IsExtraction
Name: "{userdesktop}\iPixel Maker"; Filename: "{app}\bin\iPixelMaker.exe"; Tasks: desktop; Check: not IsExtraction
Name: "{userdesktop}\iPixel Live"; Filename: "{app}\bin\iPixelLive.exe"; Tasks: desktop; Check: not IsExtraction

[Run]
Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "pinball --retrobat"; Description: "{cm:RetroBatSetup}"; Flags: postinstall unchecked skipifsilent; Check: not IsExtraction
Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "marquee"; Description: "{cm:Configure}"; Flags: postinstall unchecked skipifsilent; Check: not IsExtraction
Filename: "{app}\bin\iPixelStudio.exe"; Description: "{cm:Launch}"; Flags: postinstall nowait skipifsilent; Check: not IsExtraction

[Code]
function IsExtraction: Boolean;
begin
  Result := ExpandConstant('{param:EXTRACTONLY|0}') = '1';
end;
