# Brand

**Warm, whimsical, wise.** This is the Sketchbook brand for our slides, website, courses and posts.

- **Warm:** cream paper, soft pastel washes and friendly faces. Welcoming, never corporate.
- **Whimsical:** wobbly ink, marker lettering and lopsided doodles. The hand-drawn feel reminds us that people and collaboration matter.
- **Wise:** one idea at a time, in a clear order, with familiar images and everyday words. Explain jargon briefly when it's needed.

Titles use black marker capitals in Luckiest Guy on a pale-yellow highlighter swash, with burst tick marks; headings and step labels use Patrick Hand SC, and body text uses Patrick Hand. Use the [kit's colours and fonts](kit/README.md#tokens) rather than inventing new ones.

## Logo

The approved logo for now is the **Sketchbook robot head**, taken from the existing robot icon. Use the [transparent SVG](assets/logo/robot-head.svg) beside the name “Lean Software Production” for headers and course material. Keep the blue face, pale-yellow eyes, coral antenna and ink outline together; do not recolour or redraw it. The [pale-yellow square](favicon.svg) is for favicons and avatars. Its exports include [favicon.ico](favicon.ico), [Apple touch icon](apple-touch-icon.png), [192 px](assets/logo/icon-192.png) and [512 px](assets/logo/icon-512.png) app icons, and a [social avatar](assets/logo/social-avatar.png). The 16, 32 and 48 px PNGs are in [assets/logo/](assets/logo/).

The robot represents the AI tool in our teaching. People choose what matters and use AI to extend the reach of their decisions. The logo is a current choice, not a change to the kit's robot design. Rebuild the exports with `python3 src/build_robot_head_concept.py` (requires `rsvg-convert`).

**Long-form reading.** On pages meant to be read through, such as blog posts and longer articles, paragraphs, lists and footnotes use Lora, a calm serif with gently brushed curves. Handwriting tires the eye over a long read, and *wise* means the words should be easy to follow. Titles, headings, pull quotes, bylines, buttons and drawings keep the Sketchbook lettering, so the page still looks like ours. Short copy everywhere else (slides, panels, the homepage) stays in Patrick Hand. Use the kit's `.sk-longform` class. Agreed on 11 December 2026, by Aldric.

We design for light mode only: ink text on a paper page. The [bb theme](bb-theme/sketchbook/theme.css) stays light even when bb is set to dark mode.

**Accessibility.** Body text needs a contrast of at least 4.5:1 against what's behind it. Ours is 11.4:1 on paper. Put white numerals only on blue and forest (4.9:1), and ink numerals on mustard, coral and teal. White on those fails (2.1, 2.9 and 3.6:1). Mustard, coral and teal are not text colours on paper (2.0, 2.8 and 3.5:1). For text, mix them with ink: at least 45% ink for mustard and coral, and 30% for teal. The kit's `-text` colours already follow these rules. Never let colour carry meaning alone: a progress meter always has its count in words next to it.

Keep drawings easy to read at small sizes. Objects can overlap, but the object in front must hide the outlines behind it. Avoid visible lines crossing through another object; simplify the composition if the overlap gets cluttered.

Wobbly ink should have smooth edges at its intended display size. The kit softens the displaced outline slightly so the hand-drawn line does not look pixelated.

## Motion

A little movement, used the way a teacher uses a pen: to point at one idea at the moment you say it. Agreed on 30 November 2026, after David, Matt and Aldric each reviewed the first sketches.

- **Motion happens only when the presenter advances.** One thing per advance. It plays once and stops.
- **Every movement starts and ends on a finished drawing,** so a slide is right standing still, printed, or stepped backwards.
- **Still mode is always there.** The presenter can turn movement off, and the page follows the "reduce motion" setting. The content is the same either way.
- **Small travel only.** Nothing crosses the slide, zooms, flashes, or bounces more than once.
- **Motion never overstates a number.** A bar grows to its height and stops.
- **Nothing loops, with one exception:** a living diagram that is alone on its slide may keep running until the next advance. A person at rest may blink now and then.

Reach for ink and words first, arrows and boxes next, and a character only when it stands for someone.

- **Ink and words.** Mark the word you are saying, when you say it. One mark per phrase. A correction is struck through and rewritten above. The pen shows at most once per slide. Words arrive a little ahead of the voice, never behind it.
- **Characters.** A character stands for someone: the owner, the learner, the reviewer. The robot is the agent; a person is a person. One character acts per advance, and never while there is something to read. At most two on a slide. The cat and the dog are extras: one moment in a deck at most.

How to use the pieces is in the [kit](kit/README.md#motion). Choices not yet made are in [TODO.md](TODO.md).

## Voice and tone

We sound like a friendly, experienced colleague sitting next to you.

- **Warm:** talk to "you", and say "we" for us. Be kind and direct, never cutesy or salesy. Notice the effort, and cheer a small win in a few plain words ("That's your first Rule passing."). Never gush.
- **Whimsical:** the play lives in the pictures and the odd light line, never in instructions. One joke at most, and never at the reader's expense.
- **Wise:** one idea per sentence where you can. Say what to do, then why. Use everyday words. When jargon is needed, explain it in a few words the first time ("a Rule: one behaviour the spec describes"). When something is hard, say so.

**Headlines** are short statements or actions: "Check the work", "One Rule at a time". Don't write questions to tease, stack a colon and subtitle, or promise too much.

| Say | Rather than |
|---|---|
| Let's try the next Rule. | Proceed to the next step. |
| That didn't work yet. Here's what we saw. | Error: validation failed. |
| Three Examples hold now. | Amazing job!!! 🎉 |
| A spec is a written description of what the software should do. | Leverage specs to operationalise requirements. |
| You'll need a GitHub account. | Users must authenticate via GitHub. |

**Words we avoid:** leverage, utilise, synergy, seamless, robust, revolutionary, game-changing; "simply", "just", "easy" and "obviously", which make people feel slow when it's hard; "users" when we mean you; "please note"; unexplained acronyms; more than one exclamation mark. Our drawings do the job of emoji, so we rarely use emoji.

## What's in this repo

- [Brand guidelines deck](index.html): open in a browser and use the arrow keys. Published to GitHub Pages on every push to `main`.
- [Sketchbook kit](kit/): reusable CSS, icons, characters and motion. [Browse the gallery](kit/index.html) or [read how to use it](kit/README.md).
- [Logo assets](assets/logo/): approved robot head and icons for browsers, home screens and social profiles.
- [bb theme](bb-theme/sketchbook/theme.css): the brand's paper, ink, teal and handwriting for the bb app. Copy `bb-theme/sketchbook/` into the folder `bb theme dir` prints, then run `bb theme set sketchbook`.
- [Software factory hero concepts](concepts/software-factory/index.html): three homepage illustration directions, with SVG and PNG downloads. The selected open workshop has [three further variations](concepts/software-factory/workshop-variations/index.html).
- [Zoom waiting-room welcome](formats/zoom-waiting-room/welcome.jpg): a generic welcome with the recording warning, 1600 × 800. Upload the JPG; Zoom rejected the PNG. Edit [welcome.html](formats/zoom-waiting-room/welcome.html) and export it again at 2× to change it.
- [Motion demos](concepts/motion/index.html): the thirteen sketches the kit's motion came from, including a living factory diagram that is still a prototype.
- [Decisions still to make](TODO.md).
- [Contributor guide](CONTRIBUTING.md): how to change the kit.

## Use the brand in another project

Copy the [brand skill](skill/lean-software-production-brand/SKILL.md) to `.claude/skills/lean-software-production-brand/SKILL.md` in your project.
