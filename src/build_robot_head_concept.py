"""Render a head-only logo study from the existing Sketchbook robot parts."""
from pathlib import Path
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
print(out)
