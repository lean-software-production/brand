"""Build the approved robot-head logo and browser/social icon assets."""
from pathlib import Path
import struct
import subprocess
import xml.etree.ElementTree as ET

import icons

ROOT = Path(__file__).resolve().parents[1]
original = ET.parse(ROOT / "kit/icons/robot.svg").getroot()
defs = ET.tostring(next(child for child in original if child.tag.endswith("defs")), encoding="unicode")
colors = {
    "paper": "#FCF9F3", "coral": "#F76C37", "blue": "#1F78A8",
    "slate": "#36545C", "highlighter": "#FFEEB8",
}
parts = icons.ICONS["robot"][:7]
body = icons.render(parts, colors, "#2A2724")
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 -5 124 124" '
       f'role="img" aria-label="Sketchbook robot head">{defs}{body}</svg>')
out = ROOT / "concepts/logo/robot-head.svg"
out.write_text(svg)

assets = ROOT / "assets/logo"
assets.mkdir(parents=True, exist_ok=True)
(assets / "robot-head.svg").write_text(svg)
tile = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">'
        f'{defs}<rect width="128" height="128" rx="26" fill="#FFEEB8"/>'
        f'<g transform="translate(-7 2)">{body}</g></svg>')
(ROOT / "favicon.svg").write_text(tile)

def png(source: Path, destination: Path, size: int) -> None:
    with destination.open("wb") as output:
        subprocess.run(["rsvg-convert", "-w", str(size), "-h", str(size), str(source)],
                       stdout=output, check=True)

for size in (16, 32, 48):
    png(ROOT / "favicon.svg", assets / f"favicon-{size}.png", size)
for name, size in (("apple-touch-icon.png", 180), ("icon-192.png", 192),
                   ("icon-512.png", 512), ("social-avatar.png", 512)):
    png(ROOT / "favicon.svg", ROOT / name if name == "apple-touch-icon.png" else assets / name, size)

# ICO accepts PNG-compressed entries; keep the three sizes browsers commonly request.
entries = [(size, (assets / f"favicon-{size}.png").read_bytes()) for size in (16, 32, 48)]
offset = 6 + 16 * len(entries)
header = bytearray(struct.pack("<HHH", 0, 1, len(entries)))
payload = bytearray()
for size, data in entries:
    header.extend(struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(data), offset))
    payload.extend(data)
    offset += len(data)
(ROOT / "favicon.ico").write_bytes(header + payload)
print("Built logo SVG, favicon SVG/ICO, PNG sizes, and social avatar")
