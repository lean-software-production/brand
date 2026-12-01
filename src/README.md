# Drawing and changing the kit

How to add icons, people, animals, scenes and layout pieces to the Sketchbook kit. The brand and style rules are in `../README.md`.

## How the drawing works

You draw; the scripts in `src/` apply the brand's look. Each picture is a list of **parts** (SVG paths you write by hand), and the scripts render every part the same way: palette colours, a watercolour wash, wobbly ink. This keeps every picture consistent, so never hand-edit the output in `kit/`.

One command rebuilds everything in `kit/` except `kit/README.md`:

```sh
python3 src/build_kit.py
```

After a change, rebuild, then **look at it**: screenshot `kit/index.html` (e.g. with headless Chromium) and check it before you commit. Commit `src/` and the rebuilt `kit/` together.

**Draw lopsided.** A mirror-image drawing looks machine-made. Tilt the head (wrap it in `("head-start", "rotate(…)")` … `("head-end",)`), make ears, eyes, hands and paws differ, and put the face or the action off centre. See `cat()` and `dog()` in `src/animals.py`. But don't overdo it: one or two touches per drawing, suggested by what the figure is doing, and feet stay on the ground. If every figure has a wobbly head, that looks machine-made too.

**Show the layering.** When a prop overlaps a character, hide the character's covered outline before drawing the prop. No rear line should show through the object in front, including after the wobble is applied. In an icon, put `("front", path)` before the front object's parts, using the same silhouette path as its coloured shape; the renderer covers the rear drawing before painting the front object. Check the result at the size the icon will actually be used.

## Add an object icon

In `src/icons.py`, add an entry to `ICONS`. It's a list of `(colour, path)` parts in a 140×140 box, back to front:

- `("teal", "M…")`: a watercolour wash in that palette colour, with a wobbly ink outline.
- `(None, "M…")`: an ink line only (details, open strokes).
- `("solid", "M…")`: filled ink (pupils, dots).
- `("front", "M…")`: a paper-coloured cover for the silhouette of a front object, drawn over earlier parts so their outlines do not show through.

Colour names are the palette keys in `TOKENS` in `src/build_kit.py`. Use one colour for simple objects, and up to three when the object has distinct parts; variants of an existing icon may reuse that icon's established accents. Also add the name to a list in `GROUPS`, or it won't appear in the gallery, and a one-line description to `ABOUT`. Agents choose icons by that description (it's published in `kit/index.json`), so say what it shows and what it's good for. It's written to `kit/icons/<name>.svg`.

For robot variants, keep the original robot's highlighter-coloured eye discs behind both pupils, coral six-unit antenna tip, and sixteen-unit stem above the head. Change the action or prop without changing those shared features.

## Add a person

People are one body with settings (`src/characters.py`):

- **Settings:** `pose` (`book`, `wave`, `mug`, anything else points), `hair` (`short`, `long`, `bun`, `bald`, `curly`), `skin`, `hairc`, `top`, `trousers`, and optional `glasses`, `headphones`/`phones`, `book`, `mugc`.
- **Adding them:** add a settings `dict` next to the others, then add it to `PEOPLE` in `src/build_kit.py`, with a one-line description in `CHAR_ABOUT`.
- **New poses or hair:** add a branch in `person()`.

Because every person shares one body, they can start to look alike. Before adding many, see the character-variety item in `TODO.md`.

## Add an animal (or any chunky character)

In `src/animals.py`, write a function that returns parts in a 200×200 box:

- `("shape", path, colour)`: a filled shape with a chunky outline.
- `("limb", path, colour, width)`: a thick stroke (tails, legs).
- `("line", path, width)`: an ink detail.
- `("dot", cx, cy, r)`: an eye.
- `("blush", cx, cy)`: a cheek.

Then add a `write_char(...)` call for it in `src/build_kit.py`, and a one-line description to `CHAR_ABOUT`. The same parts work for any chunky figure, not just animals.

## Compose a scene

A **scene** is several pictures in one image. `group.svg` in `src/build_kit.py` is the example: render each figure's parts, wrap each in `<g transform="translate(…)">`, and write the whole thing with `write_char`.

## A one-off drawing

If a slide needs something specific that the kit won't reuse, you can still draw it with the same parts and renderers above, so it matches. Don't add it to the kit unless it'll be reused: the kit should stay a small, useful library.

## A new layout piece (CSS)

Layout pieces are the building blocks like panels, bubbles and ribbons, and they live in the `sketchbook.css` section of `src/build_kit.py`. Class names start with `sk-`. Take colours from the role tokens (`--sk-page`, `--sk-text`, `--sk-heading`, the `-text` colours and so on), and never add new colours. A new role goes in `ROLES`. A colour inside a data-URI can't follow a token, so use the SVG as a `mask` and paint it with `background-color`. Add it to `SNIPPETS` in the same file, which puts it in both the gallery and `kit/index.json`, and to the table in `kit/README.md`.

## Motion

The kit's motion is `kit/sketchbook-motion.css` and `kit/sketchbook-motion.js`. The same command builds them, from hand-written source in `src/motion/` (`motion.css`, `figures.js`, `core.js`) and from data in the Python files, so the still images and the moving figures share one source:

- **People:** their looks and shared shapes (`SHAPES`), the resting pose (`REST`), named poses (`POSES`) and what each action says (`ACTIONS`) are in `src/characters.py`.
- **Cat and dog:** `MOTION` in `src/animals.py`.
- **Icons:** the parts are `ICONS`; each icon's one action is described in `ACTS` in `src/icons.py`.
- **How things move** is in `src/motion/figures.js`, under the same names. The build stops if a description has no movement or a movement has no description.

After any change, rebuild and run the check in a real browser before you commit:

```sh
python3 src/build_kit.py
node src/check_motion.cjs      # needs Playwright; CHROME=/path/to/chromium uses a browser already installed
```

Then open `kit/index.html`, press "Play it" on what you changed, and look at it again with still mode on.

**Add a pose and an action for a person.** Add the pose to `POSES` in `characters.py`, naming only what differs from `REST`: `R` and `L` are the front and back arm (two curve handles, then the wrist), plus small numbers such as `tilt`, `look`, `finger`, `palm`. Add a line to `ACTIONS` saying what it means and what the person needs. Then add the action to `PERSON_ACTIONS` in `figures.js`: a few `await p.to('pose', ms)` and `await p.hold(ms)` lines. An action that holds its last pose sets `end: 'stay'` and `endPose`. Check it on all five people, flipped, at about 150 px tall, in still mode, and by starting another action half-way through.

**Add an icon action.** Describe it in `ACTS` in `icons.py`, then add it to `ICON_ACTS` in `figures.js`. An action addresses parts by their place in the icon's list (`.i2` is the third part, `.s1` its second stroke), so if you reorder an icon's parts, update its action. One action per icon, and it should show what the icon means.

**Add a cue** (a new thing a slide can ask for). Write it in `src/motion/core.js`: its "before" state in `SK.prep`, how it plays in `SK.show`, and what it looks like when `instant` is true. Style it in `motion.css`. Then add an entry to `MOTION` in `build_kit.py` with a snippet that works as it stands, which puts it in the gallery and in `kit/index.json`, and a row to the "What to reach for" table in `kit/README.md`.

**Every cue must land finished.** Still mode, stepping backwards and print all show the end state with no movement, so decide what that drawing is first.

New motion rules, like new colours, are for a person to decide. Things tried and not yet in the kit live in `concepts/motion/` (`bench.js` holds the actions that were left out, with the reason beside each: whoa, blink, talk, glance and turn page).
