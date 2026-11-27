#!/usr/bin/env python3
"""Write images/work/manifest.json from image files in that folder."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORK_DIR = ROOT / "images" / "work"
EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}

images = sorted(
    f"images/work/{path.name}"
    for path in WORK_DIR.iterdir()
    if path.is_file() and path.suffix.lower() in EXTENSIONS
)

manifest = WORK_DIR / "manifest.json"
manifest.write_text(json.dumps(images, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {len(images)} image(s) to {manifest.relative_to(ROOT)}")
