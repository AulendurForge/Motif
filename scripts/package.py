"""Assemble the portable download. Never enumerate the user's document folder."""
import argparse
import base64
import hashlib
import json
import re
import subprocess
from datetime import date
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "artifacts" / "release"
PROJECT = "https://github.com/AulendurForge/Motif"
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
RELEASED = date.fromisoformat(re.search(
    r"^date-released: (\d{4}-\d{2}-\d{2})$", (ROOT / "CITATION.cff").read_text(), re.M
).group(1))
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
2. Choose Sketch a pathway or Blank figure above the MAPK example.
   Choose File > Open project to load a .motif.json file from examples.
3. Drag a molecule, double-click its label, or pull one of its blue
   connection points onto another object. Try Insert > Sketch a pathway.
4. Choose Save copy before closing. The editor starts in session-only
   mode. On a trusted device, try File > Recovery & recent projects.
5. Use Export > Publication export for SVG, PNG, TIFF or browser PDF.
   Review the text, science, dimensions and images at the intended size.
   Choose Export > Share a clean copy for a collaborator. Review the
   title, notes and images. Crops keep the full source in SVG and JSON.

Try a revision with a colleague

Open practice/two-conditions.motif.json and compare the P mark in the
two panels. Change the shared label, then move Relay in panel B only.
See Coauthor review.txt for the exercise and practice/proof-89mm.svg
for an example export. The trace is synthetic and the labels are fictional.
Use this version on both devices. Older editors may reject projects
using new features. Keep separate originals before updating older work.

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


def bundle(name, files, directory=KIT):
    archive = directory / (name + ".zip")
    folder = name + "/"
    with ZipFile(archive, "w") as out:
        for path, data in files.items():
            info = ZipInfo(folder + path, (RELEASED.year, RELEASED.month, RELEASED.day, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            out.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as check:
        if check.testzip() or any(check.read(folder + path) != data for path, data in files.items()):
            raise ValueError("Incomplete release kit")


def source_file(name):
    src = ROOT / name
    if not src.is_file() or src.is_symlink() or src.resolve() != src:
        raise ValueError(f"Invalid release input: {name}")
    return src.read_bytes()


def add_practice(files):
    practice = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import { practiceFiles } from './scripts/practice.js';"
        "process.stdout.write(JSON.stringify(practiceFiles()));",
    ], cwd=ROOT))
    files["Coauthor review.txt"] = source_file("docs/coauthor-review.md")
    files["practice/trace.png"] = base64.b64decode(practice["png"], validate=True)
    files["practice/two-conditions.motif.json"] = practice["project"].encode()
    files["practice/proof-89mm.svg"] = practice["proof"].encode()


def preview(files):
    directory = ROOT / "artifacts" / "preview"
    directory.mkdir(exist_ok=True, parents=True)
    files["START HERE.txt"] = b"MOTIF DEVELOPMENT PREVIEW\n\n" + files["START HERE.txt"]
    bundle("Motif-Preview", files, directory)
    (directory / "index.html").write_bytes(files["Motif.html"])
    print(f"Verified {len(files)} files in {directory.relative_to(ROOT)}/Motif-Preview.zip")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true", help="Build a separate local kit for usability reviews")
    args = parser.parse_args()
    files = {"START HERE.txt": INTRO.encode()}
    for name in FILES:
        files[name] = source_file(name)
    add_practice(files)

    if args.preview:
        return preview(files)
    KIT.mkdir(exist_ok=True, parents=True)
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
