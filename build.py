"""Zips the extension for each store into dist/."""
import json, pathlib, zipfile

root = pathlib.Path(__file__).parent
manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
files = ["content.css", "content.js", "frames.js", "popup.css", "popup.html",
         "popup.js", "tips.js", "timer.js", "settings.js", "LICENSE",
         *(f"icons/{p.name}" for p in (root / "icons").glob("*.png"))]

(root / "dist").mkdir(exist_ok=True)
for browser in ("firefox", "chrome"):
    built = dict(manifest)
    if browser == "chrome":
        del built["browser_specific_settings"]  # Chrome warns about this key.
    target = root / "dist" / f"ballast-{browser}-{manifest['version']}.zip"
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("manifest.json", json.dumps(built, indent=2))
        for name in files:
            z.write(root / name, name)
    print(target.name)
