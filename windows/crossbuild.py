#!/usr/bin/env python3
"""Build a portable Windows x64 game on a .NET SDK 8 host. Never packages local credentials."""
import argparse
import hashlib
import pathlib
import subprocess
import struct
import tempfile
import zipfile
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[1]
WIN = ROOT / "windows"
SDK_HASH = "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74"
REF_HASH = "8a7e348538e7eb91351696911689f49e3d4f63f8bab517432bbe159b8b1104a2"
REF_ROOT = "build/.NETFramework/v4.8/"
MANAGED = ["Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll"]
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dotnet", default="dotnet", help="dotnet executable")
    parser.add_argument("--csc", required=True, help="Roslyn/bincore/csc.dll from the .NET SDK")
    parser.add_argument("--webview-sdk", required=True, help="official Microsoft.Web.WebView2 1.0.2903.40 .nupkg")
    parser.add_argument("--framework", required=True, help="official Microsoft.NETFramework.ReferenceAssemblies.net48 1.0.3 .nupkg")
    args = parser.parse_args()
    for path, digest in [(args.webview_sdk, SDK_HASH),(args.framework, REF_HASH)]:
        if hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest() != digest:
            parser.error("Unexpected package hash: " + path)
    version = ET.parse(ROOT / "AndroidManifest.xml").getroot().get("{http://schemas.android.com/apk/res/android}versionName")
    if 'AssemblyFileVersion("%s.0")' % version not in (WIN / "VibeCoder.cs").read_text():
        raise ValueError("Windows and Android versions differ")
    with tempfile.TemporaryDirectory() as work, zipfile.ZipFile(args.webview_sdk) as sdk, zipfile.ZipFile(args.framework) as framework:
        temp = pathlib.Path(work)
        references = []
        bundle = {}
        for filename in ["mscorlib.dll","System.dll","System.Windows.Forms.dll","System.Drawing.dll","System.Core.dll"]:
            target = temp / filename
            target.write_bytes(framework.read(REF_ROOT + filename))
            references.append(target)
        for filename in MANAGED:
            target = temp / filename
            target.write_bytes(sdk.read("lib/net462/" + filename))
            references.append(target)
            bundle[filename] = target.read_bytes()
        exe = temp / "VibeCoder.exe"
        subprocess.run([args.dotnet, args.csc, "/nologo", "/target:winexe", "/platform:x64", "/optimize+", "/deterministic+",
            "/langversion:5","/codepage:65001","/nostdlib+","/noconfig","/out:"+str(exe),"/win32manifest:app.manifest",
            "/win32icon:VibeCoder.ico", *["/r:"+str(r) for r in references], "VibeCoder.cs"], cwd=WIN, check=True)
        bundle[exe.name] = exe.read_bytes()
        bundle["WebView2Loader.dll"] = sdk.read("runtimes/win-x64/native/WebView2Loader.dll")
        for filename in ["LICENSE.txt","NOTICE.txt"]:
            bundle["licenses/"+filename] = sdk.read(filename)
        for filename in ["VibeCoder.exe.config", "WINDOWS.txt"]:
            bundle[filename] = (WIN/filename).read_bytes()
        for asset in (ROOT/"assets").rglob("*"):
            if asset.is_file(): bundle[asset.relative_to(ROOT).as_posix()] = asset.read_bytes()
        output = ROOT / "out" / ("VibeCoder-%s-windows-x64.zip" % version)
        output.parent.mkdir(exist_ok=True)
        with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as out:
            for name in sorted(bundle):
                info = zipfile.ZipInfo(name, (2025,1,1,0,0,0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                out.writestr(info, bundle[name])
        with zipfile.ZipFile(output) as out:
            if out.testzip(): raise ValueError("ZIP integrity failure")
            if set(out.namelist()) != set(bundle) or any(out.read(k) != v for k,v in bundle.items()):
                raise ValueError("ZIP content differs from input snapshot")
            for name in (exe.name, "WebView2Loader.dll"):
                raw = out.read(name)
                off, = struct.unpack_from("<I",raw,60)
                if raw[:2] != b"MZ" or raw[off:off+4] != b"PE\0\0" or struct.unpack_from("<H",raw,off+4)[0] != 0x8664:
                    raise ValueError("Expected Windows x64 module: "+name)
        print("Verified", len(bundle), "files, including", sum(name.startswith("assets/") for name in bundle), "byte-identical game assets; PE x64 host/loader.")
        print(output, output.stat().st_size, hashlib.sha256(output.read_bytes()).hexdigest())
if __name__ == "__main__": main()
