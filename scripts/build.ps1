param([switch] $Test)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$out = 'dist/Shengban'
$sdk = '.cache/webview2'
$version = '1.0.3537.50'
$zip = ".cache/webview2-$version.zip"
New-Item -ItemType Directory -Force -Path $out, '.cache', "$out/app" | Out-Null
if (!(Test-Path $zip)) {
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $zip -UseBasicParsing
}
if ((Get-FileHash $zip).Hash -ne '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA') {
    throw 'WebView2 package checksum mismatch'
}
if (!(Test-Path "$sdk/lib/net462/Microsoft.Web.WebView2.Core.dll")) {
    Expand-Archive $zip -DestinationPath $sdk -Force
}
Copy-Item "$sdk/lib/net462/Microsoft.Web.WebView2.Core.dll", "$sdk/lib/net462/Microsoft.Web.WebView2.WinForms.dll", "$sdk/runtimes/win-x64/native/WebView2Loader.dll" -Destination $out -Force
Copy-Item "$sdk/LICENSE.txt" "$out/WebView2-LICENSE.txt"
Copy-Item "$sdk/NOTICE.txt" "$out/WebView2-NOTICE.txt"
Copy-Item 'src/ui','src/core','src/live','src/voice' -Destination "$out/app" -Recurse -Force
& "$PSScriptRoot/voices.ps1" -Destination $out
Copy-Item 'LICENSE' "$out/licenses/LizhiLiveAssistant.txt"

$fx = "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319"
$meta = '.cache\win\ref\netstandard2.0'
if (!(Test-Path '.cache/win.zip')) {
    Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.windows.sdk.contracts/10.0.19041.1/microsoft.windows.sdk.contracts.10.0.19041.1.nupkg' -OutFile '.cache/win.zip' -UseBasicParsing
}
if ((Get-FileHash '.cache/win.zip').Hash -ne '7DC674587605F02B0B22266071834DD6E23EFAEED0D615C2A7F1C2601C18698D') {
    throw 'Windows SDK package checksum mismatch'
}
if (!(Test-Path "$meta\Windows.WinMD")) { Expand-Archive '.cache/win.zip' -DestinationPath '.cache/win' -Force }
$refs = @('System.dll','System.Core.dll','System.Web.Extensions.dll','System.Drawing.dll','System.Windows.Forms.dll',
    'System.Runtime.dll','System.Runtime.WindowsRuntime.dll','System.Runtime.InteropServices.WindowsRuntime.dll','System.Threading.Tasks.dll')
$refs += @("$meta\Windows.WinMD","$meta\Windows.Foundation.FoundationContract.winmd","$meta\Windows.Foundation.UniversalApiContract.winmd",
    "$out\Microsoft.Web.WebView2.Core.dll","$out\Microsoft.Web.WebView2.WinForms.dll","$out\sherpa-onnx.dll")
$argsCsc = $refs | ForEach-Object { "/r:$_" }
$sources = (Get-ChildItem 'src/desktop/*.cs').FullName
& "$fx/csc.exe" /nologo /codepage:65001 /target:winexe /platform:x64 /optimize+ /win32icon:src\desktop\Shengban.ico /out:$out\Shengban.exe @argsCsc @sources
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
if ($Test) {
    node --test tests/core.test.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Rule tests failed' }
    New-Item -ItemType Directory -Path .cache\desktop -Force | Out-Null
    Copy-Item "$out/*" -Destination .cache\desktop -Recurse -Force
    & "$fx/csc.exe" /nologo /codepage:65001 /target:exe /platform:x64 /out:.cache\desktop\VoiceSmoke.exe @argsCsc src\desktop\Speech.cs src\desktop\NeuralSpeech.cs src\desktop\VoiceCatalog.cs src\desktop\SpeechAudio.cs tests\VoiceSmoke.cs
    if ($LASTEXITCODE -ne 0) { throw 'Test compilation failed' }
    & .cache\desktop\VoiceSmoke.exe
    if ($LASTEXITCODE -ne 0) { throw 'Voice test failed' }
    & "$fx/csc.exe" /nologo /codepage:65001 /target:exe /platform:x64 /out:.cache\desktop\Smoke.exe /main:DesktopSmoke @argsCsc @sources tests\DesktopSmoke.cs
    if ($LASTEXITCODE -ne 0) { throw 'Desktop test compilation failed' }
    $result = Start-Process -FilePath "$PWD\.cache\desktop\Smoke.exe" -WorkingDirectory "$PWD\.cache\desktop" -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput .cache\test.log -RedirectStandardError .cache\error.log
    Get-Content .cache\test.log,.cache\error.log -Encoding UTF8
    if ($result.ExitCode -ne 0) { throw "Desktop test failed with code $($result.ExitCode)" }
}
if (Test-Path 'docs/guide.txt') { Copy-Item 'docs/guide.txt' "$out/guide.txt" }
Compress-Archive -Path $out -DestinationPath 'dist/Shengban-Windows-x64.zip' -Force
