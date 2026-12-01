#!/usr/bin/env python3
"""Extract the two faces of the printed business card (85x55 mm print PDF) into the 3D card textures.
Usage: python3 tools/card-from-pdf.py path/to/STOP-FIRE-carte.pdf
Page 1 = back (contact side), page 2 = front (orange side). Needs poppler (pdfimages) + Pillow."""
import subprocess, sys, tempfile, glob, os
from PIL import Image

pdf = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
with tempfile.TemporaryDirectory() as d:
    subprocess.run(["pdfimages", "-png", pdf, os.path.join(d, "p")], check=True)
    pages = sorted(glob.glob(os.path.join(d, "p-*.png")))
    for name, path in zip(["back", "front"], pages):
        im = Image.open(path).convert("RGB")
        for w in (700, 1040, 1400):   # matched to 1x/2x/3x screens so the text stays crisp
            o = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            out = os.path.join(root, "public", "assets", f"card-{name}-{w}.webp")
            o.save(out, "WEBP", quality=90, method=6)
            print("wrote", out, o.size)
