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
Source: "{src}\{#VoicePackage}"; DestDir: "{app}"; Components: voice; ExternalSize: 7396767728; \
  Hash: "894B48F117A5DD1B3E3AEBD4E5D40265D1667E1329E6B96AAFD1B5330AB82687"; \
  Flags: external extractarchive recursesubdirs ignoreversion

[Icons]
Name: "{group}\{#ProductName}"; Filename: "{#MainExe}"; WorkingDir: "{app}\Shengban"
Name: "{group}\使用说明"; Filename: "{app}\Shengban\guide.txt"
Name: "{autodesktop}\{#ProductName}"; Filename: "{#MainExe}"; WorkingDir: "{app}\Shengban"; Tasks: desktopicon

[Run]
Filename: "{#MainExe}"; WorkingDir: "{app}\Shengban"; Description: "启动荔枝直播助手"; Flags: postinstall nowait skipifsilent

[Code]
function HasVoicePackage: Boolean;
begin
  Result := FileExists(ExpandConstant('{src}\{#VoicePackage}'));
end;
