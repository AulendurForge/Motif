"""Assemble the portable download. Never enumerate the user's document folder."""
import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "artifacts" / "release"
PROJECT = "https://github.com/AulendurForge/Motif"
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
FILES = (
    "Motif.html",
    "LICENSE",
    "LICENSES/CC0-1.0.txt",
    "LICENSES/Zod.txt",
    "LICENSES/esbuild.txt",
    "CITATION.cff",
    "artwork/bioicons.csv",
    "examples/mapk.motif.json",
    "examples/mapk.pdf",
    "examples/animal-cell.motif.json",
    "examples/gene-expression.motif.json",
    "examples/membrane.motif.json",
    "examples/sketch.motif.json",
)
INTRO = f"""Motif {VERSION} by Aulendur
An open-source figure editor for biology

1. Extract the entire ZIP. Open Motif.html in a desktop web browser.
   No installation, account or network connection is required.
2. Start with the displayed MAPK figure, or choose File > Open project
   and select one of the .motif.json files in the examples folder.
3. Drag a molecule, double-click its label, or pull one of its blue
   connection points onto another object. Try Insert > Sketch a pathway.
4. Choose Save copy BEFORE closing the tab. The editor holds changes
   in memory. Your downloaded .motif.json project is the editable copy.
5. Use Export > Publication export for SVG, PNG or browser PDF.
   Check the science, text, final dimensions and any imported images.

Software is MIT licensed. Original Motif figure artwork and examples are
CC0 1.0. Included Bioicons illustrations are listed as CC0 by Bioicons.
See the LICENSE, LICENSES and artwork files. File > Artwork sources lets
you save credits for a figure. Your own imports keep their existing terms.
Keep personal and unpublished work out of public issues.

Guide, source, feedback and updates
{PROJECT}
"""


def main():
    KIT.mkdir(exist_ok=True, parents=True)
    files = {"START HERE.txt": INTRO.encode()}
    for name in FILES:
        src = ROOT / name
        if not src.is_file() or src.is_symlink() or src.resolve() != src:
            raise ValueError(f"Invalid release input: {name}")
        files[name] = src.read_bytes()

    archive = KIT / "Motif.zip"
    with ZipFile(archive, "w") as out:
        for name, data in files.items():
            info = ZipInfo("Motif/" + name, (2026, 12, 18, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            out.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as bundle:
        if bundle.testzip() or any(bundle.read("Motif/" + name) != data for name, data in files.items()):
            raise ValueError("Incomplete release kit")

    (KIT / "Motif.html").write_bytes(files["Motif.html"])
    (KIT / "mapk.pdf").write_bytes(files["examples/mapk.pdf"])
    hashes = []
    for name in ("Motif.html", "Motif.zip", "mapk.pdf"):
        digest = hashlib.sha256((KIT / name).read_bytes()).hexdigest()
        hashes.append(f"{digest}  {name}")
    (KIT / "SHA256SUMS.txt").write_bytes(("\n".join(hashes) + "\n").encode())
    print(f"Verified {len(files)} kit files for Motif {VERSION} in {KIT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
