/**
 * A diagram is built, not declared.
 *
 * Lanes come from counts the user sets. Every lane crosses every plate, and
 * each crossing is a connector. A wire is a segment laid between two connectors
 * on adjacent plates — dragged into place, not assumed — so an empty diagram is
 * genuinely empty and a line only exists where someone drew it.
 *
 * Components sit on segments. Multi-port components carry their own connectors,
 * which can be dragged to a plate or to another multi-port component, because a
 * sample or a coupler is a junction rather than a link in a chain.
 */

import { STAGES, type CableMaterial, type ComponentKind, type Stage } from './types'

export type LaneKind = 'ro_in' | 'pump' | 'drive' | 'flux' | 'ro_out'

export const LANE_ORDER: LaneKind[] = ['ro_in', 'pump', 'drive', 'flux', 'ro_out']

export const LANE_LABEL: Record<LaneKind, string> = {
  ro_in: 'RO in',
  pump: 'Pump',
  drive: 'Drive',
  flux: 'Flux',
  ro_out: 'RO out',
}

export const LANE_COLOR: Record<LaneKind, string> = {
  ro_in: '#3f7f4f',
  pump: '#b8762a',
  drive: '#2f6fd0',
  flux: '#b03a5b',
  ro_out: '#7a4fa8',
}

export interface Lane {
  id: string
  kind: LaneKind
  /** 1-based position within its own kind, for labelling. */
  index: number
}

export interface Segment {
  id: string
  laneId: string
  /** The warmer plate. `to` is always the next stage down. */
  from: Stage
  material: CableMaterial
}

/**
 * A component sits in one of two places, and the distinction is physical.
 *
 * Most hardware hangs on the wire between plates. An attenuator bolts to the
 * plate itself — that is how it is heat-sunk, and it is why both reference
 * drawings put attenuators on the stage boundary and never between them.
 */
export type Placed =
  | {
      id: string
      kind: ComponentKind
      text: string
      on: 'segment'
      segmentId: string
      /** Slot down the run, always contiguous from 0. */
      order: number
    }
  | {
      id: string
      kind: ComponentKind
      text: string
      on: 'plate'
      laneId: string
      stage: Stage
    }

/** Kinds that mount on a plate connector rather than on a run. */
export const PLATE_MOUNTED: ComponentKind[] = ['attenuator']

/**
 * Close the gaps left by a deletion.
 *
 * Orders have to stay contiguous or the next component lands on top of an
 * existing one — the free slot is counted, not searched for.
 */
export function compactOrders(components: Placed[]): Placed[] {
  const next = new Map<string, number>()
  return [...components]
    .sort((a, b) => (a.on === 'segment' && b.on === 'segment' ? a.order - b.order : 0))
    .map((component) => {
      if (component.on !== 'segment') return component
      const order = next.get(component.segmentId) ?? 0
      next.set(component.segmentId, order + 1)
      return { ...component, order }
    })
}

/** A free connection between two ports that are not a plain lane segment. */
export interface Junction {
  id: string
  from: PortRef
  to: PortRef
  material: CableMaterial
}

export type PortRef =
  | { type: 'plate'; laneId: string; stage: Stage }
  | { type: 'component'; componentId: string; port: number }
  /** The fixed sample box below the coldest plate. */
  | { type: 'sample'; side: 'left' | 'right' | 'top'; index: number }

export interface DiagramModel {
  name: string
  /** The day this schematic records, stamped on the copied image. */
  date: string
  counts: Record<LaneKind, number>
  lanes: Lane[]
  segments: Segment[]
  components: Placed[]
  junctions: Junction[]
}

let seq = 0
export const nextId = (prefix: string) => `${prefix}${++seq}`

/** Lanes in drawing order: inputs, pump, drive, then outputs. */
export function lanesFor(counts: Record<LaneKind, number>): Lane[] {
  const lanes: Lane[] = []
  for (const kind of LANE_ORDER) {
    for (let i = 0; i < counts[kind]; i += 1) {
      lanes.push({ id: `${kind}_${i + 1}`, kind, index: i + 1 })
    }
  }
  return lanes
}

export function laneColumn(lanes: Lane[], laneId: string): number {
  return lanes.findIndex((lane) => lane.id === laneId)
}

/** Drive and flux lines of the same kind sit closer to each other than to anything else. */
export const TIGHT_KINDS: LaneKind[] = ['drive', 'flux']

/** The stage below a given one, or null at the bottom of the fridge. */
export function stageBelow(stage: Stage): Stage | null {
  const index = STAGES.indexOf(stage)
  return index >= 0 && index < STAGES.length - 1 ? STAGES[index + 1] : null
}

export function areAdjacent(a: Stage, b: Stage): boolean {
  return Math.abs(STAGES.indexOf(a) - STAGES.indexOf(b)) === 1
}

/** How many ports a component exposes. Three for a coupler, always. */
export function portCountFor(kind: ComponentKind, fallback = 2): number {
  switch (kind) {
    case 'directional_coupler':
    case 'circulator':
    case 'bias_t':
      return 3
    case 'hybrid':
    case 'iq_mixer':
      return 4
    case 'sample':
      return 3
    case 'mw_source':
    case 'dc_source':
    case 'spectrum_analyzer':
      return 1
    default:
      return fallback
  }
}

/** Amplifiers that carry a bias line up to the top of the fridge. */
export const BIASED: ComponentKind[] = ['hemt']

export const MULTIPORT: ComponentKind[] = [
  'directional_coupler',
  'circulator',
  'bias_t',
  'hybrid',
  'iq_mixer',
  'sample',
]

export function emptyDiagram(): DiagramModel {
  const counts: Record<LaneKind, number> = { ro_in: 1, pump: 0, drive: 0, flux: 0, ro_out: 1 }
  return {
    name: 'Untitled',
    date: new Date().toISOString().slice(0, 10),
    counts,
    lanes: lanesFor(counts),
    segments: [],
    components: [],
    junctions: [],
  }
}

/* ---- connector occupancy ------------------------------------------------ */

function samePort(a: PortRef, b: PortRef): boolean {
  if (a.type !== b.type) return false
  if (a.type === 'plate' && b.type === 'plate') {
    return a.laneId === b.laneId && a.stage === b.stage
  }
  if (a.type === 'component' && b.type === 'component') {
    return a.componentId === b.componentId && a.port === b.port
  }
  if (a.type === 'sample' && b.type === 'sample') {
    return a.side === b.side && a.index === b.index
  }
  return false
}

/**
 * Whether a connector already has its one wire.
 *
 * A component port takes exactly one cable. A plate connector is a feedthrough
 * — one wire arrives from above and one leaves below — so it is full only on
 * the side being asked about, and a junction counts against it either way.
 */
export function portIsFull(
  model: DiagramModel,
  port: PortRef,
  side?: 'above' | 'below',
): boolean {
  const junctionUsed = model.junctions.some(
    (j) => samePort(j.from, port) || samePort(j.to, port),
  )

  // A component port and a sample port each take exactly one cable, so the
  // junction check is the whole rule for them.
  if (port.type === 'component' || port.type === 'sample') {
    return junctionUsed
  }

  const index = STAGES.indexOf(port.stage)
  const above = model.segments.some(
    (s) => s.laneId === port.laneId && STAGES.indexOf(s.from) === index - 1,
  )
  // A junction leaves a plate connector on its way out of the lane, so it
  // occupies the downward side. Counting it against the whole connector meant
  // one branch off a line — a pump into a coupler — blocked the run above it
  // as well, and the line could no longer be wired at all.
  const below =
    model.segments.some((s) => s.laneId === port.laneId && s.from === port.stage) || junctionUsed

  if (side === 'above') return above
  if (side === 'below') return below
  return above && below
}

export { samePort }
