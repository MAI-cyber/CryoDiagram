/**
 * Stage geometry in flow coordinates.
 *
 * Each stage is a flange: a plate at the top of its band, with the band below
 * it as the space components mount in. That matches both the reference render
 * and the drawings — hardware hangs beneath a plate, never above it.
 *
 * Both drawings put attenuators on stage boundaries rather than anywhere
 * within a band, so a dropped component resolves to a stage rather than to a
 * raw y. `stageAt` is that resolution, and it is the only place the band
 * arithmetic lives.
 */

import { STAGES, type Stage } from './types'

export const BAND_HEIGHT = 160
/** Plates span the wiring and a margin, not the whole viewport. */
export const CANVAS_WIDTH = 700  // recomputed from lane count at render time
export const PLATE_THICKNESS = 9
/** Width of the label gutter left of the plates, in flow coordinates. */
export const GUTTER = 250

/**
 * Plate finish, following the reference: steel at the warm end, brass from 4K
 * down. Colour here is material, not temperature coding — the bands stay light
 * so wiring drawn over them reads first.
 */
const STEEL = { face: '#dfe3e8', edge: '#a8b0b8', shine: '#f2f5f8' }
const BRASS = { face: '#e2cd94', edge: '#b39a58', shine: '#f4e9c8' }

const FINISH: Record<Stage, typeof STEEL> = {
  RT: STEEL,
  '50K': STEEL,
  '4K': BRASS,
  Still: BRASS,
  CP: BRASS,
  MXC: BRASS,
}

const TEMPERATURES: Record<Stage, string> = {
  RT: '300 K',
  '50K': '~50 K',
  '4K': '~4 K',
  Still: '~800 mK',
  CP: '~100 mK',
  MXC: '~10 mK',
}

export interface Plate {
  stage: Stage
  label: string
  temperature: string
  finish: typeof STEEL
  /** y of the plate itself — the top of the band. */
  y: number
  height: number
}

export function platesFor(stages: readonly Stage[] = STAGES): Plate[] {
  return stages.map((stage, index) => ({
    stage,
    label: `${stage} flange`,
    temperature: TEMPERATURES[stage],
    finish: FINISH[stage],
    y: index * BAND_HEIGHT,
    height: BAND_HEIGHT,
  }))
}

/** Which stage a point in flow coordinates falls in. Clamped at both ends. */
export function stageAt(y: number, stages: readonly Stage[] = STAGES): Stage {
  const index = Math.floor(y / BAND_HEIGHT)
  const clamped = Math.min(Math.max(index, 0), stages.length - 1)
  return stages[clamped]
}

/** The y a component snaps to when dropped in a stage: below its plate. */
export function snapY(stage: Stage, stages: readonly Stage[] = STAGES): number {
  const index = stages.indexOf(stage)
  return index * BAND_HEIGHT + BAND_HEIGHT / 2
}

/* ---- wires -------------------------------------------------------------- */

export const WIRE_X0 = 90
export const WIRE_SPACING = 130
/** How close a drop has to land to a wire to count as landing on it. */
export const WIRE_SNAP_RADIUS = 85
/** Vertical pitch of stacked components sharing one (wire, stage) slot. */
export const SLOT_PITCH = 62

export function wireX(column: number): number {
  return WIRE_X0 + column * WIRE_SPACING
}

/**
 * Lanes are laid out from a fixed centre with fixed spacing.
 *
 * Adding a line widens the plates outward; it does not squeeze the existing
 * connectors together, and it does not resize the fridge behind them. The
 * photograph is a fixed object — a diagram with eight lines is not a picture
 * of a bigger fridge.
 */
/** Lane headings sit above the warmest plate. */
export const LANE_LABELS_Y = -18

export const CENTER_X = 360
export const FRIDGE_WIDTH = 400
export const PLATE_MARGIN = 70

export const TIGHT_SPACING = 62

/**
 * Absolute x for every lane, centred as a group.
 *
 * Neighbouring drive lines — and neighbouring flux lines — sit at the tighter
 * pitch, because they are a bundle of like things rather than separate
 * subsystems. Any other neighbouring pair keeps the full gap.
 */
export function laneXs(kinds: readonly string[]): number[] {
  const offsets: number[] = []
  let x = 0
  kinds.forEach((kind, index) => {
    if (index > 0) {
      const previous = kinds[index - 1]
      const tight = previous === kind && (kind === 'drive' || kind === 'flux')
      x += tight ? TIGHT_SPACING : WIRE_SPACING
    }
    offsets.push(x)
  })
  const span = offsets.length > 0 ? offsets[offsets.length - 1] : 0
  return offsets.map((offset) => CENTER_X + offset - span / 2)
}

export function laneXAt(index: number, count: number): number {
  return CENTER_X + (index - (count - 1) / 2) * WIRE_SPACING
}

export function plateSpan(xs: number[]): { x0: number; width: number } {
  const reach = xs.length > 0 ? Math.max(...xs.map((x) => Math.abs(x - CENTER_X))) : 0
  const half = Math.max(FRIDGE_WIDTH / 2, reach + PLATE_MARGIN)
  return { x0: CENTER_X - half, width: half * 2 }
}

/* ---- folding a crowded run ---------------------------------------------- */

/**
 * How many components fit down one band before the wire has to fold.
 *
 * A run that overflowed would push components into the next stage, which would
 * be drawing hardware bolted to the wrong plate. Folding keeps them in the band
 * they belong to and lengthens the wire instead.
 */
/** Floor on spacing, so a crowded run stays legible rather than collapsing. */
export const MIN_SLOT_PITCH = 34

export function slotsPerRun(height: number): number {
  return Math.max(1, Math.floor((height - PLATE_THICKNESS - 34) / SLOT_PITCH))
}

/** Column and row for a component, snaking down then back up the next column. */
export function slotCell(order: number, per: number): { col: number; row: number } {
  const col = Math.floor(order / per)
  const raw = order % per
  return { col, row: col % 2 === 1 ? per - 1 - raw : raw }
}

/* ---- the sample box ----------------------------------------------------- */

export const SAMPLE_GAP = 150
export const SAMPLE_HEIGHT = 74

export function sampleBox(topCount: number, stageCount: number) {
  const width = Math.max(240, topCount * 46 + 80)
  return {
    x: CENTER_X - width / 2,
    y: stageCount * BAND_HEIGHT + SAMPLE_GAP,
    width,
    height: SAMPLE_HEIGHT,
  }
}

/** Ports on the sample: RO in down the left, RO out down the right, drive on top. */
export function samplePort(
  side: 'left' | 'right' | 'top',
  index: number,
  count: number,
  box: { x: number; y: number; width: number; height: number },
): { x: number; y: number } {
  const fraction = (index + 1) / (count + 1)
  if (side === 'top') return { x: box.x + box.width * fraction, y: box.y }
  return {
    x: side === 'left' ? box.x : box.x + box.width,
    y: box.y + box.height * fraction,
  }
}

/** Top of the first slot in a band — clear of the plate above it. */
export function slotY(stage: Stage, order: number, stages: readonly Stage[] = STAGES): number {
  const index = stages.indexOf(stage)
  return index * BAND_HEIGHT + PLATE_THICKNESS + 28 + order * SLOT_PITCH
}

/** Nearest wire column to an x, or null if the drop missed every wire. */
export function columnAt(x: number, columns: readonly number[]): number | null {
  let best: number | null = null
  let bestDistance = WIRE_SNAP_RADIUS
  for (const column of columns) {
    const distance = Math.abs(x - wireX(column))
    if (distance <= bestDistance) {
      bestDistance = distance
      best = column
    }
  }
  return best
}

/* ---- background photograph ---------------------------------------------- */

/**
 * Flange positions within fridge.png (789 x 736), measured by eye.
 *
 * The real fridge spaces its plates unevenly and the canvas spaces its bands
 * evenly, so the photograph is drawn one band at a time — each slice stretched
 * from the flange above it to the flange below. That keeps every plate in
 * register instead of letting the whole image drift after the first match.
 *
 * Tune these if the backdrop slides relative to the plates.
 */
export const FRIDGE_SOURCE_Y: Record<Stage, number> = {
  RT: 86,
  '50K': 180,
  '4K': 348,
  Still: 505,
  CP: 600,
  MXC: 712,
}

export const FRIDGE_SOURCE_WIDTH = 789
export const FRIDGE_SOURCE_HEIGHT = 736
/** Downsample width before scaling back up — this is what pixelates it. */
/**
 * Horizontal crop of the source, in image pixels.
 *
 * The reference is a status screen: the fridge sits in the middle with readouts
 * down both sides. Only the hardware belongs behind a wiring diagram, so the
 * lettering is cropped away rather than faded out.
 */
export const FRIDGE_CROP_X0 = 224
export const FRIDGE_CROP_X1 = 578
export const FRIDGE_OPACITY = 0.55

/** Source slice for one band: [top, bottom] in image pixels. */
export function fridgeSlice(stage: Stage, stages: readonly Stage[] = STAGES): [number, number] {
  const index = stages.indexOf(stage)
  const top = FRIDGE_SOURCE_Y[stage]
  const next = stages[index + 1]
  return [top, next ? FRIDGE_SOURCE_Y[next] : FRIDGE_SOURCE_HEIGHT]
}
