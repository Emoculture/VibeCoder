param([switch]$SmokeTest)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = (Get-Item (Join-Path $PSScriptRoot '..')).FullName
[xml]$manifest = Get-Content -LiteralPath (Join-Path $root 'AndroidManifest.xml') -Raw
$version = $manifest.DocumentElement.GetAttribute('versionName', 'http://schemas.android.com/apk/res/android')
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Unexpected release version.' }
if (-not [Environment]::Is64BitOperatingSystem) { throw 'Use an x64 Windows build host.' }
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $csc)) { throw 'Install .NET Framework 4.8 (x64) to compile the Windows game.' }
$reg = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full' -Name Release -ErrorAction SilentlyContinue
if (-not $reg -or $reg.Release -lt 528040) { throw '.NET Framework 4.8 or newer is required.' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$out = Join-Path $root 'out'
[void][IO.Directory]::CreateDirectory($out)
$work = Join-Path ([IO.Path]::GetTempPath()) ('VibeCoderBuild-' + [Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($work)
try {
  $package = Join-Path $work 'sdk.nupkg'
  $sdk = Join-Path $work 'sdk'
  $stage = Join-Path $work 'package'
  [void][IO.Directory]::CreateDirectory($stage)
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile $package
  if ((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74') { throw 'WebView2 SDK hash mismatch.' }
  [IO.Compression.ZipFile]::ExtractToDirectory($package, $sdk)
  $core = Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.Core.dll'
  $forms = Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'
  $exe = Join-Path $stage 'VibeCoder.exe'
  & $csc /nologo /target:winexe /platform:x64 /optimize+ /utf8output /codepage:65001 "/out:$exe" "/win32manifest:$PSScriptRoot\app.manifest" "/win32icon:$PSScriptRoot\VibeCoder.ico" /r:System.Windows.Forms.dll /r:System.Drawing.dll "/r:$core" "/r:$forms" "$PSScriptRoot\VibeCoder.cs"
  if ($LASTEXITCODE -ne 0) { throw 'C# compile failed.' }
  if ([Diagnostics.FileVersionInfo]::GetVersionInfo($exe).FileVersion -ne ($version + '.0')) { throw 'EXE version differs from AndroidManifest.' }
  Copy-Item -LiteralPath $core,$forms,(Join-Path $sdk 'runtimes\win-x64\native\WebView2Loader.dll'),(Join-Path $PSScriptRoot 'VibeCoder.exe.config'),(Join-Path $PSScriptRoot 'WINDOWS.txt') -Destination $stage
  $licenses = Join-Path $stage 'licenses'
  [void][IO.Directory]::CreateDirectory($licenses)
  Copy-Item -LiteralPath (Join-Path $sdk 'LICENSE.txt'),(Join-Path $sdk 'NOTICE.txt') -Destination $licenses
  Copy-Item -LiteralPath (Join-Path $root 'assets') -Destination $stage -Recurse
  if ($SmokeTest) {
    $smoke = Start-Process -FilePath $exe -ArgumentList '--smoke-test' -PassThru
    if (-not $smoke.WaitForExit(60000)) { $smoke.Kill(); throw 'Desktop smoke test timed out.' }
    if ($smoke.ExitCode -ne 0) { throw "Desktop smoke test returned $($smoke.ExitCode)." }
  }
  $tempZip = Join-Path $work 'windows.zip'
  [IO.Compression.ZipFile]::CreateFromDirectory($stage,$tempZip,[IO.Compression.CompressionLevel]::Optimal,$false)
  $zip = Join-Path $out "VibeCoder-$version-windows-x64.zip"
  Copy-Item -LiteralPath $tempZip -Destination $zip -Force
  Write-Output "Built: $zip"
  Get-FileHash -Algorithm SHA256 -LiteralPath $zip
} finally {
  if (Test-Path -LiteralPath $work) { Remove-Item -Recurse -Force -LiteralPath $work }
}
