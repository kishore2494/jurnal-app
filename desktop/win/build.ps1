# Builds Daylog.exe with the C# compiler that is part of Windows. Usage: powershell -File build.ps1 [out folder]
# Microsoft's WebView2 files come from nuget.org once (pinned version) and travel inside the exe.
param([string]$Out = "$PSScriptRoot\out")
$ErrorActionPreference = 'Stop'; $v = '1.0.2903.40'; $pk = "$PSScriptRoot\packages\webview2.$v"
if (!(Test-Path "$pk\build")) { New-Item -ItemType Directory -Force $pk | Out-Null; $z = "$pk.zip"; $ProgressPreference = 'SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol = 'Tls12'; Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$v/microsoft.web.webview2.$v.nupkg" -OutFile $z -UseBasicParsing; Expand-Archive $z $pk -Force; Remove-Item $z }
$lib = "$pk\lib\net462"; if (!(Test-Path $lib)) { $lib = "$pk\lib\net45" }; $rt = "$pk\runtimes"; New-Item -ItemType Directory -Force $Out | Out-Null
$core = "$lib\Microsoft.Web.WebView2.Core.dll"; $wf = "$lib\Microsoft.Web.WebView2.WinForms.dll"
foreach ($f in $core, $wf, "$rt\win-x64\native\WebView2Loader.dll") { $s = Get-AuthenticodeSignature $f; if ($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notmatch 'Microsoft') { throw "not signed by Microsoft: $f" } }
# Google sign-in: id and key of the "Daylog desktop" client, never in the repo. Without the file the program is built without sign-in.
$g = if ($env:GOOGLE_CLIENT) { $env:GOOGLE_CLIENT } else { "$env:USERPROFILE\.config\daylog\google-desktop-client.json" }; $more = @(); if (Test-Path $g) { $more = @("/res:$g,google.json") } else { 'no Google client file: built without Drive sign-in' }
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:anycpu /optimize+ "/out:$Out\Daylog.exe" "/win32icon:$PSScriptRoot\Daylog.ico" "/win32manifest:$PSScriptRoot\app.manifest" `
  "/r:$core" "/r:$wf" /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Security.dll $more "/res:$core,Microsoft.Web.WebView2.Core.dll" "/res:$wf,Microsoft.Web.WebView2.WinForms.dll" `
  "/res:$rt\win-x64\native\WebView2Loader.dll,loader.x64.dll" "/res:$rt\win-x86\native\WebView2Loader.dll,loader.x86.dll" "/res:$rt\win-arm64\native\WebView2Loader.dll,loader.arm64.dll" "/res:$PSScriptRoot\..\bridge.js,bridge.js" "$PSScriptRoot\Daylog.cs"
if ($LASTEXITCODE) { exit 1 }; '{0:N0} KB' -f ((Get-Item "$Out\Daylog.exe").Length / 1KB)
