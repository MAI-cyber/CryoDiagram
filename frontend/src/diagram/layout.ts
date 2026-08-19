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

export const BAND_HEIGHT = 150
export const CANVAS_WIDTH = 1800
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

export const WIRE_X0 = 150
export const WIRE_SPACING = 190
/** How close a drop has to land to a wire to count as landing on it. */
export const WIRE_SNAP_RADIUS = 85
/** Vertical pitch of stacked components sharing one (wire, stage) slot. */
export const SLOT_PITCH = 54

export function wireX(column: number): number {
  return WIRE_X0 + column * WIRE_SPACING
}

/** Top of the first slot in a band — clear of the plate above it. */
export function slotY(stage: Stage, order: number, stages: readonly Stage[] = STAGES): number {
  const index = stages.indexOf(stage)
  return index * BAND_HEIGHT + PLATE_THICKNESS + 24 + order * SLOT_PITCH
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
