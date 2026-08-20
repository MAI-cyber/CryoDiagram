import { ViewportPortal } from '@xyflow/react'

import { BAND_HEIGHT, PLATE_THICKNESS, WIRE_SPACING, WIRE_X0 } from './layout'
import {
  LANE_COLOR,
  laneColumn,
  type DiagramModel,
  type Lane,
  type PortRef,
  type Segment,
} from './model'
import { STAGES, type Stage } from './types'

export function laneX(lanes: Lane[], laneId: string): number {
  return WIRE_X0 + laneColumn(lanes, laneId) * WIRE_SPACING
}

export function plateY(stage: Stage): number {
  return STAGES.indexOf(stage) * BAND_HEIGHT + PLATE_THICKNESS / 2
}

/** Superconducting runs are drawn as a doubled line, copper as a single one. */
function strokeFor(segment: Segment) {
  return segment.material === 'superconducting'
    ? { strokeWidth: 2, dash: undefined, double: true }
    : { strokeWidth: 2, dash: undefined, double: false }
}

export interface WiringProps {
  model: DiagramModel
  selected: string[]
  pending: { from: PortRef; x: number; y: number } | null
  onConnectorDown: (port: PortRef, event: React.PointerEvent) => void
  onSegmentClick: (id: string, additive: boolean) => void
  portPosition: (port: PortRef) => { x: number; y: number } | null
}

/**
 * Connectors, segments, and the wire currently being dragged.
 *
 * Connectors are the only interactive part of this layer; everything else is
 * pointer-transparent so the canvas underneath still pans.
 */
export function Wiring({
  model,
  selected,
  pending,
  onConnectorDown,
  onSegmentClick,
  portPosition,
}: WiringProps) {
  const { lanes, segments } = model

  return (
    <ViewportPortal>
      <div style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: -1 }}>
        <svg width={4000} height={STAGES.length * BAND_HEIGHT + 200} style={{ overflow: 'visible' }}>
          {/* laid wire */}
          {segments.map((segment) => {
            const lane = lanes.find((l) => l.id === segment.laneId)
            if (!lane) return null
            const below = STAGES[STAGES.indexOf(segment.from) + 1]
            if (!below) return null

            const x = laneX(lanes, lane.id)
            const y1 = plateY(segment.from)
            const y2 = plateY(below)
            const color = LANE_COLOR[lane.kind]
            const isSelected = selected.includes(segment.id)
            const style = strokeFor(segment)

            return (
              <g key={segment.id}>
                {isSelected && (
                  <line
                    x1={x}
                    y1={y1}
                    x2={x}
                    y2={y2}
                    stroke={color}
                    strokeWidth={13}
                    opacity={0.22}
                    strokeLinecap="round"
                  />
                )}
                {style.double ? (
                  <>
                    <line x1={x - 2} y1={y1} x2={x - 2} y2={y2} stroke={color} strokeWidth={1.4} />
                    <line x1={x + 2} y1={y1} x2={x + 2} y2={y2} stroke={color} strokeWidth={1.4} />
                  </>
                ) : (
                  <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={style.strokeWidth} />
                )}
                {/* fat invisible hit area — a 2px line is not clickable */}
                <line
                  x1={x}
                  y1={y1}
                  x2={x}
                  y2={y2}
                  stroke="transparent"
                  strokeWidth={16}
                  style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                  onClick={(event) => onSegmentClick(segment.id, event.shiftKey || event.metaKey)}
                />
              </g>
            )
          })}

          {/* free connections between component ports */}
          {model.junctions.map((junction) => {
            const a = portPosition(junction.from)
            const b = portPosition(junction.to)
            if (!a || !b) return null
            const midY = (a.y + b.y) / 2
            return (
              <path
                key={junction.id}
                d={`M${a.x} ${a.y} L${a.x} ${midY} L${b.x} ${midY} L${b.x} ${b.y}`}
                stroke="#555f6b"
                strokeWidth={2}
                fill="none"
              />
            )
          })}

          {/* the wire being dragged right now */}
          {pending && (() => {
            const a = portPosition(pending.from)
            if (!a) return null
            return (
              <line
                x1={a.x}
                y1={a.y}
                x2={pending.x}
                y2={pending.y}
                stroke="#1b4b8f"
                strokeWidth={2}
                strokeDasharray="5 4"
              />
            )
          })()}

          {/* plate connectors */}
          {lanes.map((lane) =>
            STAGES.map((stage) => {
              const x = laneX(lanes, lane.id)
              const y = plateY(stage)
              return (
                <g key={`${lane.id}:${stage}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={5.5}
                    fill="white"
                    stroke={LANE_COLOR[lane.kind]}
                    strokeWidth={2}
                    style={{ pointerEvents: 'auto', cursor: 'crosshair' }}
                    onPointerDown={(event) =>
                      onConnectorDown({ type: 'plate', laneId: lane.id, stage }, event)
                    }
                  />
                </g>
              )
            }),
          )}

          {/* lane headings */}
          {lanes.map((lane) => (
            <text
              key={`label-${lane.id}`}
              x={laneX(lanes, lane.id)}
              y={-16}
              textAnchor="middle"
              fontSize={12}
              fontWeight={600}
              fill={LANE_COLOR[lane.kind]}
            >
              {lane.kind === 'ro_in'
                ? 'RO in'
                : lane.kind === 'ro_out'
                  ? 'RO out'
                  : lane.kind === 'pump'
                    ? 'Pump'
                    : 'Drive'}
              {lane.index > 1 ? ` ${lane.index}` : ''}
            </text>
          ))}
        </svg>
      </div>
    </ViewportPortal>
  )
}
