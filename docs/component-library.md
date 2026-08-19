# Component library

The palette the editor needs to draw. Taken from the two reference images: the
published legend (canonical) and the whiteboard photo of *Marie* and *Emmy*
(additions, marked below — worth confirming before they're built).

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

## Additions seen on the whiteboard — confirm before building

The `G`-looking box at CP next to the TWPA on both fridges is not a `G` and is
not a new component: it is the legend's **circulator**, drawn by hand, where
the rotation arrow closes into something that reads as a letter. It routes the
TWPA pump in and the amplified signal out. Nothing to add to the palette — but
the glyph needs to survive being drawn small, since at diagram scale a circle
with an arrow in it is exactly what got misread here.

- **KL filter** — `KL` box, appears at MXC on nearly every line in the
  published figure. K&L low-pass. Probably deserves to be its own component
  rather than a Filter variant, given how often it's drawn.
- **Cu powder filter** — `Cu` box, MXC, on readout and flux lines.
- **IR filter** — `IR` box, drawn on Marie's MXC lines.
- **Sample / DUT box** — the rectangle at the bottom holding the chip. In the
  published figure it's a photograph; the editor wants a labelled box with a
  configurable port count.

## Line properties

Not components, but the thing the whiteboard annotates most heavily — these
belong on the edge, not the node.

- **Cable material**: two values, `copper` and `superconducting`. Copper is the
  default — every line is normal copper coax unless it carries an `SC` mark.
  The whiteboard marks `SC` explicitly and leaves copper unlabelled, so the
  editor should do the same: annotate the exception, not the rule. On both
  fridges the `SC` runs are concentrated on the readout-output chain from MXC
  up past the HEMT.
- **Line role**: drive / readout in / readout out / pump / flux / dc bias.
  Distinct colours per role, the way Marie is green and Emmy is purple.
- **Total attenuation**: derived per line by summing the attenuators on it.
  Worth showing as a running total — it's the number the drawing exists to
  communicate.
