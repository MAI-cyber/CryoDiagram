/**
 * Fixed dimensions and the drawing constants derived from the reference images.
 *
 * Anything that depends on the diagram's contents — plate positions, lane
 * positions, the sample box — is computed in geometry.ts instead. This file
 * holds only what never changes.
 */

import { STAGES, type Stage } from './types'

/** Minimum band height. A band grows past this to fit its contents. */
export const BAND_HEIGHT = 160
export const PLATE_THICKNESS = 9
/** Room to the left of the plates for their labels. */
export const GUTTER = 250
export const LANE_LABELS_Y = -18

export const WIRE_SPACING = 130
/** Drive and flux lines of the same kind crowd closer than this. */
export const TIGHT_SPACING = 62
export const SLOT_PITCH = 62

export const CENTER_X = 360
export const FRIDGE_WIDTH = 400
export const PLATE_MARGIN = 70

export const SAMPLE_GAP = 150
export const SAMPLE_HEIGHT = 74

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
  y: number
  height: number
}

/** Plate descriptions. Positions are filled in from the computed layout. */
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
const FRIDGE_SOURCE_Y: Record<Stage, number> = {
  RT: 86,
  '50K': 180,
  '4K': 348,
  Still: 505,
  CP: 600,
  MXC: 712,
}

export const FRIDGE_SOURCE_WIDTH = 789
export const FRIDGE_SOURCE_HEIGHT = 736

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
