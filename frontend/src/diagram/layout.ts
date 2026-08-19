/**
 * Stage geometry in flow coordinates.
 *
 * Both reference drawings put attenuators on stage boundaries rather than
 * anywhere within a band, so a dropped component resolves to a stage rather
 * than to a raw y. `stageAt` is that resolution, and it is the only place the
 * band arithmetic lives.
 */

import { STAGES, type Stage } from './types'

export const BAND_HEIGHT = 150
export const CANVAS_WIDTH = 1800

/** Colder stages sit lower and read darker, as in the published figure. */
const TINTS: Record<Stage, string> = {
  RT: '#ffffff',
  '50K': '#eaf4fb',
  '4K': '#d6ebf7',
  Still: '#b9dcef',
  CP: '#93c9e6',
  MXC: '#64b0da',
}

const TEMPERATURES: Record<Stage, string> = {
  RT: '300 K',
  '50K': '~50 K',
  '4K': '~4 K',
  Still: '~800 mK',
  CP: '~100 mK',
  MXC: '~10 mK',
}

export interface Band {
  stage: Stage
  label: string
  temperature: string
  tint: string
  y: number
  height: number
}

export function bandsFor(stages: readonly Stage[] = STAGES): Band[] {
  return stages.map((stage, index) => ({
    stage,
    label: stage,
    temperature: TEMPERATURES[stage],
    tint: TINTS[stage],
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

/** The y a component snaps to when dropped in a stage: just below its boundary. */
export function snapY(stage: Stage, stages: readonly Stage[] = STAGES): number {
  const index = stages.indexOf(stage)
  return index * BAND_HEIGHT + BAND_HEIGHT / 2
}
