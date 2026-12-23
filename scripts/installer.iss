#define ProductName "荔枝直播助手"
#define VoicePackage "Shengban-Voice-Windows-x64.zip"
#define MainExe "{app}\Shengban\荔枝直播助手.exe"

[Setup]
AppId={{6A4BB0BE-C00B-4C3E-BAB2-442BD45B5883}
AppName={#ProductName}
AppVersion=1.0.0
AppVerName={#ProductName} 1.0.0
AppMutex=Local\ShengbanLiveAssistant
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
DefaultDirName={autopf}\LizhiLive
DisableDirPage=no
DefaultGroupName={#ProductName}
DisableProgramGroupPage=yes
UninstallDisplayName={#ProductName}
UninstallDisplayIcon={#MainExe}
SetupIconFile=..\src\desktop\Shengban.ico
OutputDir=..\dist
OutputBaseFilename={#ProductName}-安装
WizardStyle=modern dynamic
Compression=lzma2/fast
SolidCompression=yes
ArchiveExtraction=full
CloseApplications=no

[Languages]
Name: "zhcn"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Messages]
SetupAppRunningError=荔枝直播助手正在运行。%n%n请右键任务栏右下角的助手图标，选择「退出荔枝直播助手」，再点「确定」继续安装。
UninstallAppRunningError=荔枝直播助手正在运行。%n%n请先右键托盘图标，选择「退出荔枝直播助手」，再点「确定」继续卸载。

[Types]
Name: "full"; Description: "完整安装（含本地 AI 情感女声）"; Check: HasVoicePackage
Name: "compact"; Description: "精简安装（含 30 款自然音色）"
Name: "custom"; Description: "自定义安装"; Flags: iscustom

[Components]
Name: "main"; Description: "荔枝直播助手和 30 款自然音色"; Types: full compact custom; Flags: fixed
Name: "voice"; Description: "6 款本地 AI 情感女声（需 NVIDIA CUDA 显卡）"; Types: full; Check: HasVoicePackage

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"

[Files]
Source: "..\dist\Shengban\Shengban.exe"; DestDir: "{app}\Shengban"; DestName: "{#ProductName}.exe"; Flags: ignoreversion
Source: "..\dist\Shengban\*"; Excludes: "\Shengban.exe"; DestDir: "{app}\Shengban"; Flags: ignoreversion recursesubdirs
Source: "{src}\{#VoicePackage}"; DestDir: "{app}"; Components: voice; Check: HasSingleZip; ExternalSize: 7396767728; \
  Hash: "894B48F117A5DD1B3E3AEBD4E5D40265D1667E1329E6B96AAFD1B5330AB82687"; \
  Flags: external extractarchive recursesubdirs ignoreversion
Source: "{src}\LizhiVoice-1of4.zip"; DestDir: "{app}"; Components: voice; Check: UseParts; ExternalSize: 1829344272; \
  Hash: "38f1ba147bbf39aac3dbe8600a90775d974f823b2b55540e2d1088a449f7c526"; \
  Flags: external extractarchive recursesubdirs ignoreversion
Source: "{src}\LizhiVoice-2of4.zip"; DestDir: "{app}"; Components: voice; Check: UseParts; ExternalSize: 1831797590; \
  Hash: "f687f12ba3dbd0e640d49bf68c552f0d16d842929ef0438b0b89d09922bf30ce"; \
  Flags: external extractarchive recursesubdirs ignoreversion
Source: "{src}\LizhiVoice-3of4.zip"; DestDir: "{app}"; Components: voice; Check: UseParts; ExternalSize: 1877695541; \
  Hash: "0b19c801cb44998d246e2833a0a2dd0545539c3a3646eae4656e5a9727852c65"; \
  Flags: external extractarchive recursesubdirs ignoreversion
Source: "{src}\LizhiVoice-4of4.zip"; DestDir: "{app}"; Components: voice; Check: UseParts; ExternalSize: 1857930325; \
  Hash: "45b9bb346690a17906afce462bbbdab535653d0004ac9aab053533f592cf8681"; \
  Flags: external extractarchive recursesubdirs ignoreversion

[Icons]
Name: "{group}\{#ProductName}"; Filename: "{#MainExe}"; WorkingDir: "{app}\Shengban"
Name: "{group}\使用说明"; Filename: "{app}\Shengban\guide.txt"
Name: "{autodesktop}\{#ProductName}"; Filename: "{#MainExe}"; WorkingDir: "{app}\Shengban"; Tasks: desktopicon

[Run]
Filename: "{#MainExe}"; WorkingDir: "{app}\Shengban"; Description: "启动荔枝直播助手"; Flags: postinstall nowait skipifsilent

[Code]
var
  SingleZip, AllParts: Boolean;

function InitializeSetup: Boolean;
var
  I, Found: Integer;
  Part, Missing: String;
begin
  Result := True;
  SingleZip := FileExists(ExpandConstant('{src}\{#VoicePackage}'));
  if SingleZip then Exit;

  Found := 0;
  Missing := '';
  for I := 1 to 4 do begin
    Part := 'LizhiVoice-' + IntToStr(I) + 'of4.zip';
    if FileExists(ExpandConstant('{src}\') + Part) then
      Found := Found + 1
    else
      Missing := Missing + #13#10 + Part;
  end;
  AllParts := Found = 4;
  if (Found > 0) and not AllParts then
    Result := SuppressibleMsgBox(
      'AI 语音包还缺少以下文件：' + Missing + #13#10#13#10 +
      '是否只安装主程序和 30 款自然音色？' + #13#10 +
      '选择「否」将退出安装。请把缺少的文件放到安装程序旁边，再重新打开。',
      mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES;
end;

function HasSingleZip: Boolean;
begin
  Result := SingleZip;
end;

function UseParts: Boolean;
begin
  Result := AllParts;
end;

function HasVoicePackage: Boolean;
begin
  Result := SingleZip or AllParts;
end;
