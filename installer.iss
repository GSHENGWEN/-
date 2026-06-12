[Setup]
AppId={{A1B2C3D4-E5F6-7890-ABCD-EF1234567890}
AppName=华东办公
AppVersion=4.1
AppVerName=华东办公 4.1
AppPublisher=菏泽森威网络科技有限公司
AppPublisherURL=https://www.hedong-tech.com
AppSupportURL=https://www.hedong-tech.com/support
AppUpdatesURL=https://www.hedong-tech.com/updates
DefaultDirName={autopf}\菏泽华东报价系统
DefaultGroupName=菏泽华东报价系统
AllowNoIcons=yes
LicenseFile=LICENSE.txt
InfoBeforeFile=README.txt
OutputDir=dist\innosetup
OutputBaseFilename=菏泽华东报价系统-4.1-Setup
SetupIconFile=assets\icon_256x256.ico
Compression=lzma
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
MinVersion=10.0
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64

[Languages]
Name: "chinesesimp"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
; 指向 electron-builder 的解包目录
Source: "dist\Huadong Quote System-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
; NOTE: Don't use "Flags: ignoreversion" on any shared system files

[Icons]
Name: "{group}\菏泽华东报价系统"; Filename: "{app}\菏泽华东报价系统.exe"
Name: "{group}\{cm:UninstallProgram,菏泽华东报价系统}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\菏泽华东报价系统"; Filename: "{app}\菏泽华东报价系统.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\菏泽华东报价系统.exe"; Description: "{cm:LaunchProgram,菏泽华东报价系统}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}"

[Code]
procedure InitializeWizard;
begin
  WizardForm.WelcomeLabel1.Caption := '欢迎使用华东办公安装向导';
  WizardForm.WelcomeLabel2.Caption := '这将在您的计算机上安装华东办公 4.1。' + #13#13 +
    '建议您在继续安装前关闭所有其他应用程序。' + #13#13 + 
    '点击"下一步"继续，或点击"取消"退出安装程序。';
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
end;
