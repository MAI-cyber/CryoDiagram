/**
 * One source of truth for where things sit.
 *
 * The wire path and the components on it are drawn by different components, so
 * the arithmetic lives here rather than twice — a fold that the wire knows
 * about and the components do not is a diagram that lies.
 */

import {
  BAND_HEIGHT,
  BEND_OFFSET,
  PLATE_THICKNESS,
  SLOT_PITCH,
  laneXs,
  sampleBox,
  samplePort,
  slotCell,
  slotsPerRun,
} from './layout'
import { laneColumn, type DiagramModel, type Lane, type PortRef, type Segment } from './model'
import { STAGES, type Stage } from './types'

export function laneX(lanes: Lane[], laneId: string): number {
  const xs = laneXs(lanes.map((lane) => lane.kind))
  return xs[laneColumn(lanes, laneId)] ?? 0
}

export function plateY(stage: Stage): number {
  return STAGES.indexOf(stage) * BAND_HEIGHT + PLATE_THICKNESS / 2
}

/** Number of drive+flux lanes, which share the sample's top edge. */
export function topPortCount(model: DiagramModel): number {
  return model.counts.drive + model.counts.flux
}

/**
 * The sample port a lane terminates at, or null for lanes that do not reach the
 * chip. Pump ends at a circulator inside the fridge, never at the sample.
 */
export function sampleTarget(model: DiagramModel, laneId: string): PortRef | null {
  const lane = model.lanes.find((l) => l.id === laneId)
  if (!lane) return null
  switch (lane.kind) {
    case 'ro_in':
      return { type: 'sample', side: 'left', index: lane.index - 1 }
    case 'ro_out':
      return { type: 'sample', side: 'right', index: lane.index - 1 }
    case 'drive':
      return { type: 'sample', side: 'top', index: lane.index - 1 }
    case 'flux':
      return { type: 'sample', side: 'top', index: model.counts.drive + lane.index - 1 }
    default:
      return null
  }
}

export function samplePortXY(model: DiagramModel, port: PortRef & { type: 'sample' }) {
  const box = sampleBox(topPortCount(model), STAGES.length)
  const count =
    port.side === 'left'
      ? model.counts.ro_in
      : port.side === 'right'
        ? model.counts.ro_out
        : topPortCount(model)
  return samplePort(port.side, port.index, count, box)
}

export interface Run {
  x: number
  endX: number
  yTop: number
  yBottom: number
  per: number
  /** Which edge of the sample box this run lands on, if any. */
  approach?: 'left' | 'right' | 'top'
  box?: { x: number; y: number; width: number; height: number }
}

/** Vertical extent of a segment, including the run from MXC down to the chip. */
export function runFor(model: DiagramModel, segment: Segment): Run | null {
  const x = laneX(model.lanes, segment.laneId)
  const yTop = plateY(segment.from)
  const below = STAGES[STAGES.indexOf(segment.from) + 1]

  if (below) {
    const yBottom = plateY(below)
    return { x, endX: x, yTop, yBottom, per: slotsPerRun(yBottom - yTop) }
  }

  // Below the coldest plate: the run to the sample box.
  const target = sampleTarget(model, segment.laneId)
  if (!target || target.type !== 'sample') return null
  const at = samplePortXY(model, target)
  const box = sampleBox(topPortCount(model), STAGES.length)
  return {
    x,
    endX: at.x,
    yTop,
    yBottom: at.y,
    per: slotsPerRun(box.y - yTop),
    approach: target.side,
    box,
  }
}

/** Centre of a component sitting at `order` on a run. */
export function slotXY(run: Run, order: number): { x: number; y: number } {
  const { col, row } = slotCell(order, run.per)
  return {
    x: run.x + col * BEND_OFFSET,
    y: run.yTop + PLATE_THICKNESS + 28 + row * SLOT_PITCH + 22,
  }
}

/**
 * The wire itself, folding into extra columns once a run is full.
 *
 * Columns alternate direction so the wire reads as one continuous path, and the
 * last column is brought back to the connector it has to land on.
 */
export function runPath(run: Run, count: number): string {
  const cols = Math.max(1, Math.ceil(count / run.per))
  const colTop = run.yTop + PLATE_THICKNESS + 12
  const colBottom = run.yTop + PLATE_THICKNESS + 28 + (run.per - 1) * SLOT_PITCH + 44

  const points: Array<[number, number]> = [[run.x, run.yTop]]

  if (cols > 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = run.x + col * BEND_OFFSET
      const goingDown = col % 2 === 0
      points.push([x, goingDown ? colTop : colBottom])
      points.push([x, goingDown ? colBottom : colTop])
    }
  }

  const currentX = points[points.length - 1][0]

  // Plate to plate: come back to the lane and drop onto the connector.
  if (!run.approach || !run.box) {
    if (currentX !== run.endX) points.push([run.endX, points[points.length - 1][1]])
    points.push([run.endX, run.yBottom])
    return toPath(points)
  }

  // Into the sample box. Route around the outside and meet the port square on,
  // so the wire touches the box at its connector and nowhere else.
  const { box } = run
  const clearance = 26
  const aboveBox = box.y - clearance

  points.push([currentX, aboveBox])

  if (run.approach === 'top') {
    points.push([run.endX, aboveBox])
    points.push([run.endX, box.y])
    return toPath(points)
  }

  const outside =
    run.approach === 'left' ? box.x - clearance : box.x + box.width + clearance
  points.push([outside, aboveBox])
  points.push([outside, run.yBottom])
  points.push([run.endX, run.yBottom])
  return toPath(points)
}

function toPath(points: Array<[number, number]>): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')
}
