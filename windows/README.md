# Windows x64

The WinForms host runs precisely the same bundled game as the Android edition. It uses a local HTTPS virtual origin in Microsoft's installed Evergreen WebView2 Runtime, not a local web server. The renderer cannot navigate the internet, start downloads, request device permissions or call native bridge methods. Only an explicit click on the creator's exact GitHub URL opens the default browser. Gameplay does not require credentials, online services or administrator rights. The Windows application has no Gemini bridge.

## Build
On Windows x64 with .NET Framework 4.8+ installed, from the repository root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File windows/build.ps1
```

The script verifies the SHA-256 of the Microsoft WebView2 SDK package before extracting it. Its managed assemblies, x64 runtime loader, SDK notices and all shipping game assets are bundled into `out/VibeCoder-<version>-windows-x64.zip`. The version is taken from AndroidManifest.xml; the script rejects a mismatch with the EXE's file version. The system-installed Microsoft runtime is not redistributed.

Add `-SmokeTest` on a Windows machine with an installed WebView2 Runtime to start an isolated instance, check DOM rendering, local storage, the canvas and the absence of the Android bridge, and require a zero exit status before packaging. The check uses a newly allocated temporary profile, not a player's save. An unsigned build is expected. See [WINDOWS.txt](WINDOWS.txt) for player instructions.

For cross-compilation, `crossbuild.py --help` lists the .NET SDK and the two exact Microsoft NuGet packages needed. Provide the original .nupkg files; both SHA-256 values are verified before using their contents. Cross-compilation does not substitute for launching WebView2 on Windows.
