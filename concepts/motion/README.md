# Motion for the Sketchbook brand: thirteen demos

Sketches of moving building blocks for slides and explainers shown live: people, animals, icons, ink marks and arrows that can be mixed and matched. Video is out of scope.

**The finished pieces are now in the kit.** Ink marks, words, arrows, boxes that draw themselves, the stepper, still mode, the Reveal adapter, nine actions for people, the cat and the dog, and sixteen icon actions live in `kit/sketchbook-motion.css` and `kit/sketchbook-motion.js`, built from `src/motion/` and the Python files in `src/`. How to use them is in `kit/README.md`; how to change them is in `src/README.md`; the rules are in the root `README.md`.

What stays here is the exploration: the demos (which now load the kit's files), the actions that did not make the kit (`bench.js`), and the living factory prototype (`factory.js`). The video test and the feedback walkthrough were part of the exploration and are kept out of the repo.

## Look at it

Open [`index.html`](index.html) in a browser. Demos 4 and 10 are Reveal decks and load Reveal from a CDN, like the brand deck; the rest work offline once the fonts are cached.

| Demo | What it explores |
|---|---|
| [1 · One advance, one cue](01-first-slice.html) | The smallest slide that proves the idea, with the still switch. |
| [2 · The teacher's pen](02-teachers-pen.html) | Ink marks and arrows drawn over any words. |
| [3 · Mix and match people](03-mix-and-match.html) | Any look, any action, and which pairings are awkward. |
| [4 · In a Reveal deck](04-reveal-and-transitions.html) | Reveal fragments driving the cues; four slide changes compared. |
| [5 · Every icon gets one small thing](05-icons-one-small-thing.html) | Sixteen icon actions, four cut, and "draws itself". |
| [6 · A small explainer scene](06-explainer-scene.html) | A Rule, a question, two prediction pauses. |
| [7 · The cat and the dog](07-companions.html) | One animal moment per slide, and what was cut. |
| [8 · Data drawn by hand](08-data-by-hand.html) | Two tiny charts that never overstate a number. |
| [9 · Decisions lab](09-decisions-lab.html) | Line boil, blinking, frame rate, arrivals, corrections. |
| [10 · One Rule at a time](10-capstone-deck.html) | A short deck made from the pieces, with a match cut and a print view. |
| [11 · Ink, arrows and words, finished](11-ink-arrows-words.html) | Words that arrive as you say them, corrections, labelled arrows, boxes that draw themselves, and playing in time with a voice. |
| [12 · A living factory diagram](12-living-factory.html) | A prototype: one work order through Build, Check and Ship, in beats, and a line that can run by itself. |
| [13 · The shrug, redrawn, and rules for characters](13-shrug-and-character-rules.html) | The new shrug beside the old one, and the rules for characters. |

Demos 11 to 13 were made after David, Matt and Aldric each gave feedback on the first ten (see "After the instructors' feedback" below).

Keys on the step-through demos: `→` next, `←` back, `r` replay the step, `m` still mode. `#step=4` deep-links to a step. `?still` opens in still mode.

## The rules the demos follow

- Motion happens only when the presenter advances. It plays once and stops. Nothing loops, with one exception: a living diagram that is alone on its slide may keep running until the next advance (see demo 12).
- One cue per advance. A label may fade in with its mark.
- Every action starts and ends on a drawing that looks finished, so a slide is right in still mode, as a PDF, and going backwards.
- Still mode is a switch the presenter controls, on top of `prefers-reduced-motion`. Every step lands finished, with the same words and counts.
- Small travel only: nothing crosses the slide, zooms, flashes, or bounces more than once.
- Motion never overstates a number.

## How it is built

| File | What it holds |
|---|---|
| `../../kit/sketchbook-motion.js`, `.css` | The kit's motion: everything the demos use to move. Generated; edit `src/motion/` and `src/*.py`. |
| `bench.js` | Poses and actions left out of the kit, with the reason beside each: whoa, blink, talk, glance, turn page, and four icon actions that were cut. |
| `demo.js`, `demo.css` | The bar under a demo slide (back, next, replay, the still switch) and the page around it. |
| `factory.js` | `<sk-factory>`, the living factory diagram of demo 12. |

Names changed when the pieces moved: `skm-` became `sk-` (`<sk-person>`, `<sk-icon>`, `<sk-arrow>`), and the script object `SKM` became `SK`.

The markup a slide uses, a complete page, and how to run it in a Reveal deck are in `kit/README.md` and in the gallery (`kit/index.html`), each with a "Play it" button.

## Things to know

Adding a pose, an action or a cue is described in `src/README.md`. Props limit what fits: there is one gesturing arm and it is the one that holds the mug or the book, so wave, point and think need a free hand; shrug and whoa need both hands free; sip needs the mug.

Things an author would trip over in a Reveal deck:

- **Number every fragment.** Reveal plays fragments with a `data-fragment-index` before those without.
- **A cue looks on its own slide first.** `data-for="#word"`, the far end of an arrow (`data-to`) and the elements a `class` cue changes are all looked up inside the cue's slide, so a copied slide does not point back at the original. Keep ids unique within a slide.
- **A match cut is two things.** `data-match="name"` on two neighbouring slides only removes the fade between them. The phrase that holds the eye must sit at the same position, in the same type, with the same finished mark, on both slides (see slides 2 and 3 of demo 10).
- **Deep links carry the fragment:** `#/1/0/3` is slide 2, fragment 3.
- **Print and PDF.** Set `pdfSeparateFragments: false`. With `?print-pdf` the adapter turns still mode on and lands every cue finished, so each slide prints once, complete.

Three things worth knowing about how the figures are drawn:

- **People are redrawn, not rotated.** A limb in the kit is three stacked strokes (ink, paper, wash), so there is no joint to turn and a stroke can't be drawn on. Here each frame draws the arm fresh from two curve handles and a wrist. The pose numbers and the people's shapes live in `src/characters.py`, so the still images and the moving figures share one source.
- **The wobble stays put while parts move through it.** That is why a moving arm shimmers and the rest of the figure is still, with no change to the wobble itself.
- **Chrome paints a small dark square in the corner of a filtered group whose contents are all fully transparent.** Hidden parts use `visibility`, and fades start at near-zero opacity.

## After the instructors' feedback

David, Matt and Aldric each went through the same fifteen-minute walkthrough. Their answers are kept outside the repo. What came of it:

- **Finished first: ink marks, arrows, and words that arrive as you speak** (demo 11). Aldric called ink and arrows the building blocks to get right before anything else; Matt's pick was text that appears and changes as you say it.
- **A correction is struck and rewritten above.** All three chose it over swapping the word. It is the `correct` cue.
- **A person at rest blinks now and then.** All three chose it over standing still. Add `idle` to the figure.
- **A living factory diagram** (demo 12), asked for by Matt and Aldric. It is a prototype.
- **A living diagram may loop when it is alone.** Decided by David: a diagram such as the factory may keep running if it is the only thing on the slide, and it stops when the presenter advances. Everything else still plays once and stops.
- **The shrug read as "whoa, stop"** to David and Aldric. It is redrawn, and the old pose is kept as `whoa` (demo 13).
- **Still open, with no clear answer from three people:** resting lines still or shimmering (two said still), drawn frames or smooth movement, and how a panel arrives.

### Rules for ink, arrows and words

Confirmed by David on 30 November 2026.

- Mark the word you are saying, when you say it. A mark that arrives early or late makes people wonder why it is there.
- One mark per phrase. A correction replaces a circle; it does not sit on top of it.
- The pen shows at most once per slide.
- Coral means "look here", blue is a label or a way back, forest means done or right. A mark always sits with words, so colour never carries the meaning alone.
- Words arrive a little ahead of the voice, never behind it. If in doubt, bring a whole line in at once.
- One traveller per arrow, once.

### Rules for characters

Confirmed by David on 30 November 2026.

1. **A character stands for someone.** A person is on the slide because they are the owner, the learner, the reviewer. If you cannot say who they are, leave them off.
2. **The robot is the agent, a person is a person.** Keep that the same from slide to slide, and keep one person as the same role for a whole lesson.
3. **One character acts per advance, once.** Then they rest. No acting while there is something to read.
4. **At rest a person may blink, and nothing else.**
5. **A character may arrive with a small action** (a wave, a nod).
6. **Characters are easy to overuse.** At most two on a slide, and not on every slide. In a video, at most one acting at a time.
7. **An action has to read at the size it is shown.** If it needs a label to say what the gesture is, use a different gesture or a speech bubble.
8. **The animals are extras.** One animal moment in a deck at most, never carrying meaning.

Actions in the kit: think (for when a question is put to learners), point, point low, nod, wave, sip, idea, cheer and the redrawn shrug. Matt and Aldric have not seen the redrawn shrug yet. Whoa stays in the demos only. Talk, glance, turn page and a lone blink are dropped.

## How it was made

Ten rounds. Each round one agent built a demo and a second agent (Codex) stepped through it in a real browser and sent back ranked findings and one new idea. `index.html` lists what the review changed and what was cut. Checked in Chromium only: Firefox and Safari, and a real projector laptop, are still to do.
