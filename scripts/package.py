"""Assemble the portable download. Never enumerate the user's document folder."""
import hashlib
import json
import re
import subprocess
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
    "examples/cell-biology.motif.json",
    "examples/cell-biology.pdf",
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

Choose "50 new" in Assets to browse the cell biology collection. Open
examples/cell-biology.motif.json to edit the whole sheet or print
examples/cell-biology.pdf. Find four related assemblies in Templates.

Software is MIT licensed. Original Motif figure artwork and examples are
CC0 1.0. Included Bioicons illustrations are listed as CC0 by Bioicons.
See the LICENSE, LICENSES and artwork files. File > Artwork sources lets
you save credits for a figure. Your own imports keep their existing terms.
Keep personal and unpublished work out of public issues.

Guide, source, feedback and updates
{PROJECT}
"""


def bundle(name, files):
    archive = KIT / (name + ".zip")
    folder = name + "/"
    with ZipFile(archive, "w") as out:
        for path, data in files.items():
            info = ZipInfo(folder + path, (2026, 12, 18, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            out.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as check:
        if check.testzip() or any(check.read(folder + path) != data for path, data in files.items()):
            raise ValueError("Incomplete release kit")


def main():
    KIT.mkdir(exist_ok=True, parents=True)
    files = {"START HERE.txt": INTRO.encode()}
    for name in FILES:
        src = ROOT / name
        if not src.is_file() or src.is_symlink() or src.resolve() != src:
            raise ValueError(f"Invalid release input: {name}")
        files[name] = src.read_bytes()

    bundle("Motif", files)
    drawings = json.loads(subprocess.check_output(["node", "scripts/export-icons.js"], cwd=ROOT))
    if len(drawings) != 50 or any(not re.fullmatch(r"[a-z0-9-]+\.svg", n) for n in drawings):
        raise ValueError("Invalid cell biology collection")
    art = {"svg/" + n: data.encode() for n, data in drawings.items()}
    art["CC0-1.0.txt"] = files["LICENSES/CC0-1.0.txt"]
    art["cell-biology.motif.json"] = files["examples/cell-biology.motif.json"]
    art["cell-biology.pdf"] = files["examples/cell-biology.pdf"]
    bundle("Motif-Cell-Biology", art)
    (KIT / "Motif.html").write_bytes(files["Motif.html"])
    (KIT / "mapk.pdf").write_bytes(files["examples/mapk.pdf"])
    (KIT / "cell-biology.pdf").write_bytes(files["examples/cell-biology.pdf"])
    hashes = []
    for name in ("Motif.html", "Motif.zip", "mapk.pdf", "Motif-Cell-Biology.zip", "cell-biology.pdf"):
        digest = hashlib.sha256((KIT / name).read_bytes()).hexdigest()
        hashes.append(f"{digest}  {name}")
    (KIT / "SHA256SUMS.txt").write_bytes(("\n".join(hashes) + "\n").encode())
    print(f"Verified {len(files)} kit files and {len(drawings)} SVGs for Motif {VERSION} in {KIT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
