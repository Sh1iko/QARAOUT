"""Package ../game/dist as a self-contained game launcher for Windows x64."""
import hashlib
import os
import subprocess
import urllib.request
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
GAME = HERE.parent
DIST = GAME / "dist"
SDK = HERE / "webview2.zip"
SHA256 = "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74"
URL = ("https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/"
       "1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg")
FILES = [
    "lib/net462/Microsoft.Web.WebView2.Core.dll",
    "lib/net462/Microsoft.Web.WebView2.WinForms.dll",
    "runtimes/win-x64/native/WebView2Loader.dll",
    "LICENSE.txt",
    "NOTICE.txt",
]


def write_icon():
    # Coordinates from public/mark.svg at 20x resolution, downsampled for Windows.
    image = Image.new("RGBA", (1024, 1024))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, 1023, 1023), 195, fill="#050d16")
    for path in [[(21, 1), (1, 37), (20, 37), (24, 30), (13, 30), (25, 8)],
                 [(27, 12), (16, 28), (27, 28), (22, 38), (43, 38), (29, 14),
                  (25, 21), (31, 31), (28, 31), (32, 25), (23, 25), (29, 16)]]:
        draw.polygon([(20*x+72, 20*y+102) for x, y in path], fill="#ff8a36")
    image.save("mark.ico", sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])


def build():
    os.chdir(HERE)
    for name in ("index.html", "game.js", "style.css", "station.png", "mark.svg"):
        if not (DIST / name).is_file():
            raise SystemExit("Build game/dist first. Missing " + name)
    if not SDK.exists():
        with urllib.request.urlopen(URL, timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != SHA256:
            raise SystemExit("Unexpected WebView2 SDK hash")
        SDK.write_bytes(data)
    if hashlib.sha256(SDK.read_bytes()).hexdigest() != SHA256:
        raise SystemExit("Unexpected WebView2 SDK hash")
    Path("sdk").mkdir(exist_ok=True)
    with zipfile.ZipFile("payload.zip", "w") as target:
        def add(name, content):
            target.writestr(zipfile.ZipInfo(name), content, zipfile.ZIP_DEFLATED)

        with zipfile.ZipFile(SDK) as source:
            for filename in FILES:
                data = source.read(filename)
                name = Path(filename).name
                if name.endswith(".dll"):
                    (HERE / "sdk" / name).write_bytes(data)
                add(name, data)
        for f in sorted(DIST.rglob("*")):
            if f.is_file():
                add("game/" + f.relative_to(DIST).as_posix(), f.read_bytes())
        if (GAME / "CREDITS.md").is_file():
            add("CREDITS.md", (GAME / "CREDITS.md").read_bytes())

    write_icon()
    csc = Path(os.environ["WINDIR"]) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
    subprocess.run([str(csc), "/nologo", "/target:winexe", "/optimize+", "/platform:x64",
                    "/codepage:65001", "/win32icon:mark.ico", "/win32manifest:app.manifest",
                    "/reference:System.IO.Compression.dll", "/reference:System.IO.Compression.FileSystem.dll",
                    "/reference:System.Windows.Forms.dll", "/reference:System.Drawing.dll",
                    "/reference:sdk/Microsoft.Web.WebView2.Core.dll",
                    "/reference:sdk/Microsoft.Web.WebView2.WinForms.dll",
                    "/resource:payload.zip,payload.zip", "/out:QARAOUT.exe", "Program.cs"], check=True)
    exe = HERE / "QARAOUT.exe"
    print(exe, exe.stat().st_size, "bytes")
    print("SHA256", hashlib.sha256(exe.read_bytes()).hexdigest())


if __name__ == "__main__":
    build()
