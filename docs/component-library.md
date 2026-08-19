# Component library

The palette the editor needs to draw, checked against the three images in
`reference/`: the published legend (canonical for glyphs), the published wiring
figure (canonical for how a real chain is assembled), and the whiteboard photo
of *Marie* and *Emmy* (canonical for the look to aim for).

## Temperature stages

Horizontal bands, top to bottom. Each band is a drop target; a component
belongs to exactly one stage, and a line crossing a band boundary is where
thermalization matters.

| Stage | Label | Typical | Band tint |
| --- | --- | --- | --- |
| RT | Room temperature | 300 K | white |
| 50K | First PT stage | ~50 K | `--stage-50k` |
| 4K | Second PT stage | ~4 K | `--stage-4k` |
| Still | Still plate | ~800 mK | `--stage-still` |
| CP | Cold plate | ~100 mK | `--stage-cp` |
| MXC | Mixing chamber | ~10 mK | `--stage-mxc` |

The published figure omits RT and 50K and starts at 4K. Both whiteboard fridges
draw all six. The editor should let a diagram declare which stages it shows.

## Components (from the legend — canonical)

| Component | Variants | Glyph | Ports |
| --- | --- | --- | --- |
| Attenuator | 20, 10, 6, 3 dB | zigzag in a box, value inside | in, out |
| Filter | HP, LP | box with a slope mark | in, out |
| MW source | — | circle with a sine | out |
| Amplifier | HEMT, TWPA | triangle, label inside | in, out (+ pump for TWPA) |
| IQ mixer | — | circle with a cross | LO, I, Q, RF |
| Circulator | — | circle with a rotation arrow | in, out, terminated |
| Isolator | — | box with an up arrow | in, out |
| Bias T | — | box, dc + ac merge | dc, ac, out |
| Hybrid | — | diamond | 4 ports |
| dc Source | — | box with a battery mark | out |
| Spectrum analyzer | — | box labelled `SA` | in |
| Directional coupler | — | box with a curve | in, out, coupled |

## Used in the figures, absent from the legend

Four glyphs carry real meaning in the drawings and have no legend entry. All
four need confirming before they become palette entries.

- **KL filter** — `KL` box with a low-pass slope, drawn like the legend's LP
  filter but labelled. In the published figure it is on *every* line at MXC,
  and again above the TWPA and below the circulator. K&L low-pass. It earns a
  palette entry of its own rather than a Filter variant purely on how often it
  is drawn.
- **Cu box** — `Cu` with the same low-pass slope. Appears at 4K directly below
  the HEMT, at MXC below the KL on the readout-in chain, and at the foot of the
  pump chain — so **not** MXC-only, as an earlier draft of this file claimed.
  Open question, and it decides a data-model fork: copper powder filter (a
  component, therefore a node) or copper cable segment (an annotation,
  therefore an edge property)? The low-pass slope argues for a filter; sitting
  immediately after the HEMT argues against.
- **IR filter** — `IR` box, on Marie's MXC only. Whiteboard-only; it does not
  appear in the published figure.
- **Sample / DUT box** — the rectangle holding the chip. A photograph in the
  published figure, a plain labelled rectangle on both whiteboard fridges.
  Needs a configurable port count: the published sample takes eight drive lines
  along the bottom plus a readout pair on the right.

The `G` box at CP on both whiteboard fridges is **the circulator**, hand-drawn
— not a new component and not a letter. The published figure draws the same
element properly, as a circle with a rotation arrow, at the foot of the output
chain.

### Glyph collision to resolve

The legend's **LP filter** and **directional coupler** are near-identical: each
is a box with a falling curve, separable in print only by context. At editor
scale they will not be separable at all. One of them needs a label, a colour,
or a redrawn glyph before both are in the palette.

## Reference chain — the acceptance test

The published figure is the fixture worth reproducing exactly. Its eight
identical drive lines each run:

| Stage | Element |
| --- | --- |
| 4K | 20 dB |
| Still | 10 dB |
| CP | 6 dB |
| MXC | 3 dB, then 20 dB, then KL |

59 dB total. Eight lines identical to each other is also the argument for a
duplicate-line action early on — nobody wants to place those forty components
by hand.

The output chain, bottom to top: circulator → isolator → filter → TWPA (`T`) →
KL → isolator → Cu → HEMT (`H`) → out at 4K.

Note where the attenuators sit: in the published figure just *below* each stage
boundary, on the whiteboard *on* the boundary line. Either way an attenuator
belongs to a (line, stage) pair rather than to a free position, which is what
makes the table above expressible as data.

## Line properties

Not components, but the thing the whiteboard annotates most heavily — these
belong on the edge, not the node.

- **Cable material**: two values, `copper` and `superconducting`. Copper is the
  default — every line is normal copper coax unless it carries an `SC` mark.
  The whiteboard marks `SC` explicitly and leaves copper unlabelled, so the
  editor should do the same: annotate the exception, not the rule. On both
  fridges the `SC` runs are concentrated on the readout-output chain from MXC
  up past the HEMT.
- **Line role**: the whiteboard names three per fridge — `RO in`, `Pump`,
  `RO out` — plus a fourth line tied to ground at RT. The published figure adds
  eight drive/flux lines it does not name. Colour is per *fridge* there (Marie
  green, Emmy purple), not per role; per-role colour is a choice the editor
  gets to make rather than one the drawings already made.
- **Total attenuation**: derived per line by summing the attenuators on it.
  Worth showing as a running total — it's the number the drawing exists to
  communicate.
