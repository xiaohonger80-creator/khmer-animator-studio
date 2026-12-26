; Inno Setup 6 Installer for Khmer Animator AI Studio (Python Desktop App + shared app-server)
; Build via: iscc /DAppVersion=1.0.0 python-app\installer.iss

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif

[Setup]
AppId={{8D6B5E2A-41C1-43D6-A0D2-64A0D630A719}
AppName=Khmer Animator AI Studio (Python)
AppVersion={#AppVersion}
AppPublisher=Khmer Animator Studio
DefaultDirName={autopf}\KhmerAnimatorStudio
DefaultGroupName=Khmer Animator AI Studio
OutputDir=..\installer_out
OutputBaseFilename=Khmer-Animator-Studio-Python-Setup-{#AppVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesInstallIn64BitMode=x64compatible

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\dist-python\KhmerAnimatorStudio\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Khmer Animator AI Studio (Python)"; Filename: "{app}\KhmerAnimatorStudio.exe"
Name: "{autodesktop}\Khmer Animator AI Studio"; Filename: "{app}\KhmerAnimatorStudio.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\KhmerAnimatorStudio.exe"; Description: "Launch Khmer Animator AI Studio"; Flags: nowait postinstall skipifsilent

[Code]
function HasWebView2Runtime(): Boolean;
var
  Ver: String;
begin
  Result :=
    RegQueryStringValue(HKLM64, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver) or
    RegQueryStringValue(HKLM32, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver) or
    RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssPostInstall) and (not HasWebView2Runtime()) then
  begin
    MsgBox(
      'Microsoft Edge WebView2 Runtime was not detected. The app will fall back to Edge/Chrome app mode until WebView2 is installed.',
      mbInformation,
      MB_OK
    );
  end;
end;

; Note: %LOCALAPPDATA%\KhmerAnimatorStudio and user projects/exports are preserved on uninstall.
