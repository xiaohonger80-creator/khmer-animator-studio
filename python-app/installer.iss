; Inno Setup 6 Installer for Khmer Animator AI Studio (Python Desktop App + shared app-server)
; Build via: iscc /DAppVersion=1.0.0 python-app\installer.iss

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif

[Setup]
AppId={{8D6B5E2A-41C1-43D6-A0D2-64A0D630A719}
AppName=Khmer Animator AI Studio
AppVersion={#AppVersion}
AppPublisher=Khmer Animator Studio
DefaultDirName={autopf}\KhmerAnimatorStudio
DefaultGroupName=Khmer Animator AI Studio
OutputDir=..\installer_out
OutputBaseFilename=Khmer-animator-studio
SetupIconFile=app.ico
UninstallDisplayIcon={app}\KhmerAnimatorStudio.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
CloseApplications=force
RestartApplications=no
ArchitecturesInstallIn64BitMode=x64compatible

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\dist-python\KhmerAnimatorStudio\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Khmer Animator AI Studio"; Filename: "{app}\KhmerAnimatorStudio.exe"; IconFilename: "{app}\app.ico"
Name: "{group}\Buyer Guide (Khmer)"; Filename: "{app}\BUYER_README_KM.txt"
Name: "{autodesktop}\Khmer Animator AI Studio"; Filename: "{app}\KhmerAnimatorStudio.exe"; IconFilename: "{app}\app.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\KhmerAnimatorStudio.exe"; Description: "Launch Khmer Animator AI Studio"; Flags: nowait postinstall skipifsilent

[Code]
var
  SilentInstallOk: Boolean;

function HasWebView2Runtime(): Boolean;
var
  Ver: String;
begin
  Result :=
    RegQueryStringValue(HKLM64, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver) or
    RegQueryStringValue(HKLM32, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver) or
    RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver);
end;

function IsNoRelaunch(): Boolean;
var
  I: Integer;
begin
  Result := False;
  for I := 1 to ParamCount do
  begin
    if CompareText(ParamStr(I), '/KAS_NO_RELAUNCH') = 0 then
    begin
      Result := True;
      Exit;
    end;
  end;
end;

procedure CloseRunningStudio(CheckAppDir: Boolean);
var
  ResultCode: Integer;
  AppPrefix: String;
  PsCmd: String;
begin
  Exec(ExpandConstant('{sys}\taskkill.exe'), '/F /IM KhmerAnimatorStudio.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  if CheckAppDir then
  begin
    AppPrefix := ExpandConstant('{app}');
    if AppPrefix <> '' then
    begin
      PsCmd := '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith(''' + AppPrefix + '\'', [System.StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force"';
      Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), PsCmd, '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    end;
  end;
  Sleep(700);
end;

function InitializeSetup(): Boolean;
begin
  SilentInstallOk := False;
  // {app} is NOT initialized yet during InitializeSetup()!
  CloseRunningStudio(False);
  Result := True;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  CloseRunningStudio(True);
  Result := '';
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssPostInstall) then
  begin
    SilentInstallOk := True;
    if (not WizardSilent()) and (not HasWebView2Runtime()) then
    begin
      MsgBox(
        'Microsoft Edge WebView2 Runtime is required to open the Khmer Animator AI Studio desktop window. Please install WebView2 Runtime from Microsoft before launching the app.',
        mbInformation,
        MB_OK
      );
    end;
  end;
end;

procedure DeinitializeSetup();
var
  ResultCode: Integer;
begin
  if WizardSilent() and SilentInstallOk and (not IsNoRelaunch()) then
  begin
    Exec(ExpandConstant('{app}\KhmerAnimatorStudio.exe'), '--wait-lock', ExpandConstant('{app}'), SW_SHOW, ewNoWait, ResultCode);
  end;
end;

// Note: %LOCALAPPDATA%\KhmerAnimatorStudio and user projects/exports are preserved on uninstall.
