#define AppVersion "0.1.0"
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
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"

[Tasks]
Name: "desktop"; Description: "Créer les raccourcis Studio, Maker et Live sur le Bureau"; Flags: unchecked

[Files]
Source: "..\artifacts\standalone\*"; DestDir: "{app}\bin"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\docs\*"; DestDir: "{app}\docs"; Flags: ignoreversion recursesubdirs
Source: "..\examples\*"; DestDir: "{app}\examples"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{group}\iPixel Studio"; Filename: "{app}\bin\iPixelStudio.exe"; WorkingDir: "{app}"
Name: "{group}\iPixel Maker"; Filename: "{app}\bin\iPixelMaker.exe"; WorkingDir: "{app}"
Name: "{group}\iPixel Live"; Filename: "{app}\bin\iPixelLive.exe"; WorkingDir: "{app}"
Name: "{group}\Configurer Marquee Manager"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "marquee"; WorkingDir: "{app}"
Name: "{group}\Restaurer la configuration DMD"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "marquee --restore"; WorkingDir: "{app}"
Name: "{group}\Arrêter le moteur"; Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "stop"; WorkingDir: "{app}"
Name: "{group}\Dossier iPixelDMD"; Filename: "{app}"
Name: "{group}\Guide iPixelDMD"; Filename: "https://github.com/Nelfe80/iPixelDMD#readme"
Name: "{userdesktop}\iPixel Studio"; Filename: "{app}\bin\iPixelStudio.exe"; Tasks: desktop
Name: "{userdesktop}\iPixel Maker"; Filename: "{app}\bin\iPixelMaker.exe"; Tasks: desktop
Name: "{userdesktop}\iPixel Live"; Filename: "{app}\bin\iPixelLive.exe"; Tasks: desktop

[Run]
Filename: "{app}\bin\iPixelDMD.exe"; Parameters: "marquee"; Description: "Configurer Marquee Manager en sélectionnant config.ini"; Flags: postinstall unchecked skipifsilent
Filename: "{app}\bin\iPixelStudio.exe"; Description: "Ouvrir iPixel Studio"; Flags: postinstall nowait skipifsilent

[Code]
function IsExtraction: Boolean;
begin
  Result := ExpandConstant('{param:EXTRACTONLY|0}') = '1';
end;
