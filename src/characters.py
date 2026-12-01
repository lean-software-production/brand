# People for the kit: their shapes (person) and how they are drawn (render). Used by build_kit.py.
INK = "#2a2724"

# Shapes every person shares. The moving figures in kit/sketchbook-motion.js are drawn from these same paths
# (build_kit.py writes them out), so a change here reaches the still images and the moving ones.
SHAPES = {
    "torso": "M96 140 C 104 132, 156 132, 164 140 L 176 246 C 177 256, 172 262, 162 262 L 98 262 C 88 262, 83 256, 84 246 Z",
    "hair_long_back": "M86 100 C 78 50, 110 36, 130 38 C 150 36, 182 50, 174 100 L 180 158 C 168 164, 156 158, 154 146 L 106 146 C 104 158, 92 164, 80 158 Z",
    "hair_short": "M88 96 C 82 52, 110 40, 134 42 C 162 44, 178 62, 172 96 C 164 74, 144 68, 126 72 C 108 74, 96 82, 88 96 Z",
    "hair_long": "M88 92 C 90 58, 112 48, 134 50 C 156 50, 172 64, 172 92 C 160 72, 140 66, 124 70 C 108 72, 96 80, 88 92 Z",
    "hair_bun": "M88 94 C 84 60, 108 48, 132 50 C 158 50, 176 66, 172 94 C 162 76, 144 70, 128 72 C 110 74, 96 82, 88 94 Z",
    "hair_bald": "M100 62 C 110 56, 122 54, 132 54",
    "hair_curly": "M84 104 C 68 94, 72 66, 90 62 C 88 42, 112 32, 126 42 C 138 28, 164 34, 164 52 C 184 54, 190 82, 176 104 C 170 82, 152 72, 130 72 C 108 72, 92 84, 84 104 Z",
    "phones_band": "M90 92 C 86 40, 174 40, 170 92",
    "phones_left": "M78 80 h14 a6 6 0 0 1 6 6 v18 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 v-18 a6 6 0 0 1 6 -6 Z",
    "phones_right": "M168 80 h14 a6 6 0 0 1 6 6 v18 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 v-18 a6 6 0 0 1 6 -6 Z",
}

def person(p):
    """Geometry for one standing person in a 260x380 box, as layered parts (back to front)."""
    parts = []
    L = lambda d, col, w: parts.append(("limb", d, col, w))
    S = lambda d, col: parts.append(("shape", d, col))
    C = lambda cx, cy, r, col: parts.append(("shape", f"M{cx-r} {cy} a{r} {r} 0 1 0 {2*r} 0 a{r} {r} 0 1 0 {-2*r} 0 Z", col))
    D = lambda d, w=3.5: parts.append(("line", d, w))
    Dot = lambda cx, cy, r: parts.append(("dot", cx, cy, r))
    shoe = lambda x, y: S(f"M{x} {y} h26 a10 10 0 0 1 0 20 h-26 a10 10 0 0 1 0 -20 Z", INK)
    # legs + shoes, feet together or apart
    if p.get("stance") == "wide":
        L("M112 256 L102 330", p["trousers"], 26); L("M148 256 L158 330", p["trousers"], 26)
        shoe(80, 330); shoe(154, 330)
    else:
        L("M112 256 L110 330", p["trousers"], 26); L("M148 256 L150 330", p["trousers"], 26)
        shoe(88, 330); shoe(146, 330)
    # back (left) arm: hanging, or swung out
    if p.get("arm") == "out":
        L("M98 152 C 80 170, 70 192, 64 214", p["top"], 22)
        C(62, 222, 11, p["skin"])
    else:
        L("M98 152 C 84 178, 80 204, 82 228", p["top"], 22)
        C(82, 236, 11, p["skin"])
    # torso
    S(SHAPES["torso"], p["top"])
    D("M114 140 Q130 152 146 140")
    # front (right) arm + prop
    if p["pose"] == "book":
        L("M162 152 C 184 172, 188 196, 170 210", p["top"], 22)
        S("M114 186 L160 176 L204 184 L202 234 L160 228 L116 238 Z", p["book"])
        S("M120 188 L160 180 L198 188 L196 228 L160 222 L122 232 Z", "#ffffff")
        D("M160 180 L160 222", 3)
        D("M130 196 L150 192 M130 206 L150 202 M170 194 L188 197 M170 204 L186 207", 2.5)
        C(160, 226, 10, p["skin"])
    elif p["pose"] == "wave":
        L("M162 150 C 186 142, 198 120, 202 98", p["top"], 22)
        C(203, 88, 12, p["skin"])
        D("M218 70 C 226 78, 226 92, 220 100 M226 62 C 238 74, 238 98, 228 108", 3.5)
    elif p["pose"] == "mug":
        L("M162 152 C 184 172, 184 196, 168 206", p["top"], 22)
        S("M142 186 L174 186 L172 224 L144 224 Z", p.get("mugc", "#F76C37"))
        D("M174 194 C 186 194, 186 214, 173 214", 3.5)
        C(160, 212, 10, p["skin"])
        D("M152 176 C 148 168, 156 164, 152 156 M164 176 C 160 168, 168 164, 164 156", 3)
    else:  # pointing up
        L("M162 150 C 186 134, 196 108, 198 82", p["top"], 22)
        L("M199 70 L203 48", p["skin"], 8)
        C(199, 72, 11, p["skin"])
        D("M186 40 L180 32 M212 36 L218 28 M200 26 L200 16", 3.5)
    # head
    # head: tilted, with the face turned a little to one side (look)
    parts.append(("head-start", f"rotate({p.get('tilt', 0)} 130 134)"))
    dx = p.get("look", 0)
    if p["hair"] == "long":
        S(SHAPES["hair_long_back"], p["hairc"])
    if p["hair"] == "bun":
        C(130, 44, 17, p["hairc"])
    C(130, 92, 42, p["skin"])
    if p["hair"] == "short":
        S(SHAPES["hair_short"], p["hairc"])
    elif p["hair"] == "long":
        S(SHAPES["hair_long"], p["hairc"])
    elif p["hair"] == "bun":
        S(SHAPES["hair_bun"], p["hairc"])
    elif p["hair"] == "bald":
        D(SHAPES["hair_bald"], 2.5)
    else:  # curly
        S(SHAPES["hair_curly"], p["hairc"])
    Dot(116 + dx, 98, 4.5); Dot(144 + dx, 98, 4.5)
    D(f"M{119 + dx} 113 Q{130 + dx} 122 {141 + dx} 113")
    parts.append(("blush", 106 + dx, 110)); parts.append(("blush", 154 + dx, 110))
    if p.get("glasses"):
        D(f"M{106 + dx} 98 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M{134 + dx} 98 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M{126 + dx} 97 L{134 + dx} 97", 3)
    if p.get("headphones"):
        L(SHAPES["phones_band"], p["phones"], 7)
        S(SHAPES["phones_left"], p["phones"])
        S(SHAPES["phones_right"], p["phones"])
    parts.append(("head-end",))
    return parts

def dark(col):
    """Very dark colours (hair, shoes) keep their weight instead of washing out to grey."""
    if not col.startswith("#"): return False
    r, g, b = (int(col[i:i+2], 16) for i in (1, 3, 5))
    return 0.2126*r + 0.7152*g + 0.0722*b < 60

def render(parts, paper="var(--paper)"):
    """Chunky wobbly ink outline over a pastel watercolour wash, on an opaque paper layer."""
    out = []
    for part in parts:
        k = part[0]
        if k == "head-start":
            out.append(f'<g transform="{part[1]}">' if len(part) > 1 else '<g>'); continue
        if k == "head-end":
            out.append("</g>"); continue
        if k == "shape":
            d, col = part[1], part[2]
            out.append(f'<path d="{d}" fill="{paper}"/><path d="{d}" fill="{col}" opacity="{'.88' if dark(col) else '.6'}" transform="translate(2 2)" filter="url(#wash)"/>'
                       f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="5" stroke-linejoin="round" filter="url(#wob-bubble)"/>')
        elif k == "limb":
            d, col, w = part[1], part[2], part[3]
            out.append(f'<g fill="none" stroke-linecap="round"><path d="{d}" stroke="{INK}" stroke-width="{w+10}" filter="url(#wob-bubble)"/><path d="{d}" stroke="{paper}" stroke-width="{w}"/>'
                       f'<path d="{d}" stroke="{col}" stroke-width="{w-2}" opacity=".6" filter="url(#wash)"/></g>')
        elif k == "line":
            out.append(f'<path d="{part[1]}" fill="none" stroke="{INK}" stroke-width="{part[2] + 1}" stroke-linecap="round" stroke-linejoin="round"/>')
        elif k == "dot":
            out.append(f'<circle cx="{part[1]}" cy="{part[2]}" r="{part[3]}" fill="{INK}"/>')
        elif k == "blush":
            out.append(f'<ellipse cx="{part[1]}" cy="{part[2]}" rx="8" ry="5" fill="#f28c7a" opacity=".45"/>')
    return "\n".join(out)

# Optional: tilt (head angle, degrees), look (face offset in px, + is our right), stance="wide", arm="out".
# Give each person one or two of these, suggested by what they're doing, not all of them.
learner = dict(pose="book", tilt=8, look=4, skin="#f3c9a8", hair="short", hairc="#6b4a2e", top="#4a7d4b", trousers="#36545c",
               book="#1f78a8", headphones=True, phones="#f76c37")
waver = dict(pose="wave", stance="wide", arm="out", skin="#e8b48f", hair="long", hairc="#3b2a20", top="#039695", trousers="#36545c")
coffee = dict(pose="mug", look=3, skin="#7a4b30", hair="bald", hairc="#2b2320", glasses=True, top="#1f78a8",
              trousers="#36545c", mugc="#F76C37")
bun = dict(pose="point", tilt=-6, skin="#f0c2a0", hair="bun", hairc="#c0612b", top="#f76c37", trousers="#4a7d4b")
explainer = dict(pose="point", skin="#a8704a", hair="curly", hairc="#2b2320", top="#eea306", trousers="#1f78a8",
                 glasses=True)

# ------------------------------------------------ poses and actions for the moving figures
# A pose is a handful of numbers. R and L are the front and back arm: two curve handles, then the wrist.
# REST is standing still; a named pose only lists what differs from it. src/motion/figures.js draws them
# and holds the actions (a short run of poses). Add a pose here, then its action there.
REST = {
    "R": [176, 178, 180, 204, 178, 228], "L": [84, 178, 80, 204, 82, 228],
    "tilt": 0, "look": 0, "lookY": 0, "headY": 0, "eyes": 1, "smile": 9, "mouthO": 0, "brow": 0,
    "bob": 0, "lean": 0, "finger": 0, "palm": 0, "handRot": 0, "palmL": 0, "handRotL": 0, "cup": 0, "cupL": 0,
    "shrug": 0, "mouthTilt": 0, "marks": 0, "propRot": 0, "steam": 0, "page": 0, "over": 0, "markKind": "rays",
}
POSES = {
    "rest": {},
    "out": {"L": [80, 170, 70, 192, 64, 214]},
    # The wave: the elbow is held out to the side, the forearm tips a little, and the open hand rocks at the wrist.
    "waveA": {"R": [204, 166, 214, 132, 208, 104], "palm": 1, "handRot": 4, "over": 1, "markKind": "arcs"},
    "waveB": {"R": [204, 166, 220, 134, 220, 106], "palm": 1, "handRot": 30, "over": 1, "markKind": "arcs"},
    "waveC": {"R": [204, 166, 210, 132, 198, 104], "palm": 1, "handRot": -24, "over": 1, "markKind": "arcs"},
    "pointUp": {"R": [186, 134, 196, 108, 198, 82], "finger": 1},
    "pointSide": {"R": [186, 152, 206, 150, 224, 146], "finger": 1, "look": 5},
    "pointLow": {"R": [188, 160, 208, 172, 224, 184], "finger": 1, "look": 5, "lookY": 2},
    "hold": {"R": [184, 172, 184, 196, 168, 206], "steam": 1},
    "sip": {"R": [194, 178, 192, 142, 168, 130], "propRot": -24, "over": 1, "tilt": -5, "eyes": 0, "steam": 0},
    "think": {"R": [190, 180, 186, 144, 156, 134], "over": 1, "look": -4, "lookY": -3, "tilt": 6, "smile": 3},
    "read": {"R": [184, 172, 188, 196, 170, 210], "lookY": 2},
    "cheer": {"R": [186, 130, 198, 100, 200, 74], "L": [74, 130, 62, 100, 60, 74], "smile": 13, "bob": -3},
    # The shrug: shoulders up to the ears, elbows in at the sides, forearms out low with the palms turned up, head to one side.
    # Hands up at shoulder height with the fingers spread reads as "whoa, stop" instead: the first try did.
    "shrug": {"R": [174, 184, 184, 212, 211, 197], "L": [86, 184, 76, 212, 49, 197], "cup": 1, "cupL": 1, "shrug": 1,
              "tilt": 10, "headY": 4, "brow": 1, "smile": 0, "mouthTilt": 1, "lookY": -1},
}
# The actions in the kit: what each one says, and what the person needs. Published in kit/index.json,
# so say when to use it. The movement itself is in src/motion/figures.js under the same name.
ACTIONS = {
    "think": ("Hand to the chin, working it out, and stays that way. Use it when a question is put to the learners.", "a free hand"),
    "point": ("Points across at something and stays pointing. Look over here.", "a free hand"),
    "pointLow": ("Points down and across at something and stays pointing. Look down there.", "a free hand"),
    "nod": ("Two small nods. Yes, agreed, that holds.", "nothing"),
    "wave": ("A wave with an open hand. Hello, welcome, goodbye: good for the moment a person arrives.", "a free hand"),
    "sip": ("Sips from the mug and lowers it. A pause, a break.", "the mug"),
    "idea": ("A finger goes up, and stays up. A tip or an insight. It reads as pointing up, so put what it is about above the person.", "a free hand"),
    "cheer": ("Both arms up and two little bobs, never a jump. A win worth marking: it is big, so use it rarely.", "both hands free"),
    "shrug": ("Shoulders up, palms turned up, head to one side. Not sure yet, who knows, and that is fine.", "both hands free"),
}
