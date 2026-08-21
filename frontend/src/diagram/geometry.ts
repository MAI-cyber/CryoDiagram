/**
 * One computed layout, derived from the model.
 *
 * Bands are not a fixed height. A band grows to fit the busiest run that starts
 * at its plate, so components spread out instead of piling up — the alternative
 * was a fixed band with the spacing squeezed until things overlapped, which is
 * where this ended up last time.
 *
 * Everything positional is computed here once and read from the same object, so
 * the wire, the components, the plates and the photograph cannot disagree.
 */

import {
  BAND_HEIGHT,
  CENTER_X,
  FRIDGE_WIDTH,
  PLATE_MARGIN,
  PLATE_THICKNESS,
  SAMPLE_GAP,
  SAMPLE_HEIGHT,
  SLOT_PITCH,
  laneXs as laneOffsets,
  samplePort,
} from './layout'
import { laneColumn, type DiagramModel, type PortRef, type Segment } from './model'
import { STAGES, type Stage } from './types'

/** Clearance above the first component and below the last one. */
const RUN_HEAD = PLATE_THICKNESS + 28
const RUN_TAIL = 40
const COMPONENT_HALF = 22

export interface Layout {
  heights: number[]
  plateYs: number[]
  laneXs: number[]
  box: { x: number; y: number; width: number; height: number }
  plateX0: number
  plateWidth: number
  totalHeight: number
}

function countsOn(model: DiagramModel, laneId: string, stage: Stage): number {
  const segment = model.segments.find((s) => s.laneId === laneId && s.from === stage)
  if (!segment) return 0
  return model.components.filter((c) => c.on === 'segment' && c.segmentId === segment.id).length
}

/** Vertical room a run needs for `count` components at full spacing. */
function neededHeight(count: number): number {
  if (count === 0) return BAND_HEIGHT
  return RUN_HEAD + COMPONENT_HALF + (count - 1) * SLOT_PITCH + COMPONENT_HALF + RUN_TAIL
}

export function computeLayout(model: DiagramModel): Layout {
  const heights = STAGES.map((stage) => {
    const busiest = model.lanes.reduce(
      (most, lane) => Math.max(most, countsOn(model, lane.id, stage)),
      0,
    )
    return Math.max(BAND_HEIGHT, neededHeight(busiest))
  })

  const plateYs: number[] = []
  let y = 0
  for (const height of heights) {
    plateYs.push(y + PLATE_THICKNESS / 2)
    y += height
  }

  const xs = laneOffsets(model.lanes.map((lane) => lane.kind))
  const reach = xs.length > 0 ? Math.max(...xs.map((x) => Math.abs(x - CENTER_X))) : 0
  const half = Math.max(FRIDGE_WIDTH / 2, reach + PLATE_MARGIN)

  // The run down to the chip needs room for its own components too.
  const coldest = STAGES[STAGES.length - 1]
  const belowColdest = model.lanes.reduce(
    (most, lane) => Math.max(most, countsOn(model, lane.id, coldest)),
    0,
  )
  const gap = Math.max(SAMPLE_GAP, neededHeight(belowColdest))
  const topPorts = model.counts.drive + model.counts.flux
  const boxWidth = Math.max(240, topPorts * 46 + 80)

  return {
    heights,
    plateYs,
    laneXs: xs,
    box: {
      x: CENTER_X - boxWidth / 2,
      y: plateYs[plateYs.length - 1] + gap,
      width: boxWidth,
      height: SAMPLE_HEIGHT,
    },
    plateX0: CENTER_X - half,
    plateWidth: half * 2,
    totalHeight: y,
  }
}

export function laneX(layout: Layout, model: DiagramModel, laneId: string): number {
  return layout.laneXs[laneColumn(model.lanes, laneId)] ?? CENTER_X
}

export function plateY(layout: Layout, stage: Stage): number {
  return layout.plateYs[STAGES.indexOf(stage)] ?? 0
}

/** Which band a y falls in, by walking the heights rather than dividing. */
export function stageAtY(layout: Layout, y: number): Stage {
  let top = 0
  for (let i = 0; i < STAGES.length; i += 1) {
    top += layout.heights[i]
    if (y < top) return STAGES[i]
  }
  return STAGES[STAGES.length - 1]
}

export function topPortCount(model: DiagramModel): number {
  return model.counts.drive + model.counts.flux
}

/** The sample port a lane ends at, or null for lanes that never reach the chip. */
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

export function samplePortXY(
  layout: Layout,
  model: DiagramModel,
  port: PortRef & { type: 'sample' },
) {
  const count =
    port.side === 'left'
      ? model.counts.ro_in
      : port.side === 'right'
        ? model.counts.ro_out
        : topPortCount(model)
  return samplePort(port.side, port.index, count, layout.box)
}

export interface Run {
  x: number
  endX: number
  yTop: number
  yBottom: number
  approach?: 'left' | 'right' | 'top'
  box?: Layout['box']
}

export function runFor(layout: Layout, model: DiagramModel, segment: Segment): Run | null {
  const x = laneX(layout, model, segment.laneId)
  const yTop = plateY(layout, segment.from)
  const below = STAGES[STAGES.indexOf(segment.from) + 1]

  if (below) {
    return { x, endX: x, yTop, yBottom: plateY(layout, below) }
  }

  const target = sampleTarget(model, segment.laneId)
  if (!target || target.type !== 'sample') return null
  const at = samplePortXY(layout, model, target)
  return { x, endX: at.x, yTop, yBottom: at.y, approach: target.side, box: layout.box }
}

/**
 * Centre of a component at `order` on a run — always one column, at full
 * spacing, because the band was grown to make room for it.
 */
export function slotXY(run: Run, order: number): { x: number; y: number } {
  return { x: run.x, y: run.yTop + RUN_HEAD + COMPONENT_HALF + order * SLOT_PITCH }
}

export function runPath(run: Run): string {
  const points: Array<[number, number]> = [[run.x, run.yTop]]

  if (!run.approach || !run.box) {
    points.push([run.endX, run.yBottom])
    return toPath(points)
  }

  const { box } = run
  const clearance = 26
  const aboveBox = box.y - clearance
  points.push([run.x, aboveBox])

  if (run.approach === 'top') {
    points.push([run.endX, aboveBox])
    points.push([run.endX, box.y])
    return toPath(points)
  }

  const outside = run.approach === 'left' ? box.x - clearance : box.x + box.width + clearance
  points.push([outside, aboveBox])
  points.push([outside, run.yBottom])
  points.push([run.endX, run.yBottom])
  return toPath(points)
}

function toPath(points: Array<[number, number]>): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')
}

/* ---- port positions ------------------------------------------------------ */

/** Centre of a placed component, wherever it is mounted. */
export function componentXY(
  layout: Layout,
  model: DiagramModel,
  component: DiagramModel['components'][number],
): { x: number; y: number } | null {
  if (component.on === 'plate') {
    return { x: laneX(layout, model, component.laneId), y: plateY(layout, component.stage) }
  }
  const segment = model.segments.find((s) => s.id === component.segmentId)
  if (!segment) return null
  const run = runFor(layout, model, segment)
  return run ? slotXY(run, component.order) : null
}

/**
 * Where a port sits. Shared by the editor and the exporter, so a wire drawn on
 * screen and the same wire in a copied image cannot land in different places.
 */
export function portXY(
  layout: Layout,
  model: DiagramModel,
  port: PortRef,
): { x: number; y: number } | null {
  if (port.type === 'plate') {
    return { x: laneX(layout, model, port.laneId), y: plateY(layout, port.stage) }
  }
  if (port.type === 'sample') return samplePortXY(layout, model, port)

  const component = model.components.find((c) => c.id === port.componentId)
  if (!component) return null
  const centre = componentXY(layout, model, component)
  if (!centre) return null

  const half = 24
  const pumpLane = model.lanes.find((l) => l.kind === 'pump')
  const pumpX = pumpLane ? laneX(layout, model, pumpLane.id) : centre.x + 1
  const towardPump = pumpX >= centre.x ? 1 : -1
  switch (port.port) {
    case 0:
      return { x: centre.x, y: centre.y - half }
    case 1:
      return { x: centre.x, y: centre.y + half }
    case 2:
      return { x: centre.x + half * towardPump, y: centre.y }
    default:
      return { x: centre.x - half * towardPump, y: centre.y }
  }
}
