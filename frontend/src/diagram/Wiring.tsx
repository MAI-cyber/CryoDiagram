import { ViewportPortal } from '@xyflow/react'

import { LANE_LABELS_Y, samplePort } from './layout'
import {
  laneX as laneXOf,
  plateY as plateYOf,
  runFor,
  runPath,
  topPortCount,
  type Layout,
} from './geometry'
import {
  BIASED,
  LANE_COLOR,
  LANE_LABEL,
  MULTIPORT,
  portCountFor,
  type DiagramModel,
  type PortRef,
  type Segment,
} from './model'
import { STAGES } from './types'

/** Superconducting runs are drawn as a doubled line, copper as a single one. */
function strokeFor(segment: Segment) {
  return segment.material === 'superconducting'
    ? { strokeWidth: 2, dash: undefined, double: true }
    : { strokeWidth: 2, dash: undefined, double: false }
}

export interface WiringProps {
  layout: Layout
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
  layout,
  model,
  selected,
  pending,
  onConnectorDown,
  onSegmentClick,
  portPosition,
}: WiringProps) {
  const { lanes, segments } = model
  const laneX = (id: string) => laneXOf(layout, model, id)
  const plateY = (stage: (typeof STAGES)[number]) => plateYOf(layout, stage)

  return (
    <>
    <ViewportPortal>
      <div style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: -1 }}>
        <svg width={4000} height={layout.totalHeight + 400} style={{ overflow: 'visible' }}>
          {/* laid wire */}
          {segments.map((segment) => {
            const lane = lanes.find((l) => l.id === segment.laneId)
            if (!lane) return null
            const run = runFor(layout, model, segment)
            if (!run) return null

            const d = runPath(run)
            const color = LANE_COLOR[lane.kind]
            const isSelected = selected.includes(segment.id)
            const style = strokeFor(segment)

            return (
              <g key={segment.id}>
                {isSelected && (
                  <path
                    d={d}
                    stroke={color}
                    strokeWidth={13}
                    opacity={0.22}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {style.double ? (
                  <>
                    <path d={d} stroke={color} strokeWidth={4.5} fill="none" strokeLinejoin="round" />
                    <path d={d} stroke="white" strokeWidth={1.4} fill="none" strokeLinejoin="round" />
                  </>
                ) : (
                  <path
                    d={d}
                    stroke={color}
                    strokeWidth={style.strokeWidth}
                    fill="none"
                    strokeLinejoin="round"
                  />
                )}
                {/* fat invisible hit area — a 2px line is not clickable */}
                <path
                  d={d}
                  stroke="transparent"
                  strokeWidth={16}
                  fill="none"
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

          {/* the day this schematic records */}
          <text
            x={layout.plateX0 + layout.plateWidth}
            y={LANE_LABELS_Y - 22}
            textAnchor="end"
            fontSize={13}
            fontWeight={600}
            fill="#555f6b"
          >
            {model.date}
          </text>

          {/* the sample box — always present, below the coldest plate */}
          {(() => {
            const box = layout.box
            const sides: Array<['left' | 'right' | 'top', number, string]> = [
              ['left', model.counts.ro_in, LANE_COLOR.ro_in],
              ['right', model.counts.ro_out, LANE_COLOR.ro_out],
              ['top', topPortCount(model), LANE_COLOR.drive],
            ]
            return (
              <g>
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.width}
                  height={box.height}
                  fill="white"
                  stroke="#111418"
                  strokeWidth={2.4}
                  rx={3}
                />
                <text
                  x={box.x + box.width / 2}
                  y={box.y + box.height / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={14}
                  fontWeight={700}
                  fill="#111418"
                >
                  Sample box
                </text>
                {sides.map(([side, count, color]) =>
                  Array.from({ length: count }, (_, index) => {
                    const at = samplePort(side, index, count, box)
                    return (
                      <circle
                        key={`${side}-${index}`}
                        cx={at.x}
                        cy={at.y}
                        r={5.5}
                        fill="white"
                        stroke={color}
                        strokeWidth={2}
                        style={{ pointerEvents: 'auto', cursor: 'crosshair' }}
                        onPointerDown={(event) =>
                          onConnectorDown({ type: 'sample', side, index }, event)
                        }
                      />
                    )
                  }),
                )}
              </g>
            )
          })()}

          {/* lane headings */}
          {lanes.map((lane) => (
            <text
              key={`label-${lane.id}`}
              x={laneX(lane.id)}
              y={LANE_LABELS_Y}
              textAnchor="middle"
              fontSize={12}
              fontWeight={600}
              fill={LANE_COLOR[lane.kind]}
            >
              {LANE_LABEL[lane.kind]}
              {lane.index > 1 ? ` ${lane.index}` : ''}
            </text>
          ))}
        </svg>
      </div>
    </ViewportPortal>

    {/*
      Connectors ride above the components. An attenuator bolts to the plate and
      covers its connector, so a connector drawn underneath would be unreachable
      exactly where wiring matters most.
    */}
    <ViewportPortal>
      <div style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 6 }}>
        <svg width={4000} height={layout.totalHeight + 400} style={{ overflow: 'visible' }}>
          {lanes.map((lane) =>
            STAGES.map((stage) => {
              const x = laneX(lane.id)
              const y = plateY(stage)
              const mounted = model.components.some(
                (c) => c.on === 'plate' && c.laneId === lane.id && c.stage === stage,
              )
              const port: PortRef = { type: 'plate', laneId: lane.id, stage }

              // A plate component covers the middle of its connector, so the
              // grab points move to its edges — where the cable actually lands
              // — instead of sitting on top of the value.
              const ys = mounted ? [y - 24, y + 24] : [y]

              return ys.map((cy, i) => (
                <circle
                  key={`${lane.id}:${stage}:${i}`}
                  cx={x}
                  cy={cy}
                  r={5.5}
                  fill="white"
                  stroke={LANE_COLOR[lane.kind]}
                  strokeWidth={2}
                  style={{ pointerEvents: 'auto', cursor: 'crosshair' }}
                  onPointerDown={(event) => onConnectorDown(port, event)}
                />
              ))
            }),
          )}

          {/*
            A HEMT carries its bias up to room temperature, as both whiteboard
            fridges draw it. The line follows from the amplifier being there, so
            it is derived rather than something to wire by hand.
          */}
          {model.components.map((component) => {
            if (component.on !== 'segment' || !BIASED.includes(component.kind)) return null
            const at = portPosition({ type: 'component', componentId: component.id, port: 0 })
            if (!at) return null
            const x = at.x + 26
            const top = plateY(STAGES[0]) - 26
            return (
              <g key={`bias-${component.id}`}>
                <path
                  d={`M${at.x} ${at.y} L${x} ${at.y} L${x} ${top}`}
                  stroke="#555f6b"
                  strokeWidth={1.6}
                  fill="none"
                  strokeDasharray="4 3"
                />
                <circle cx={x} cy={top} r={3} fill="#555f6b" />
              </g>
            )
          })}

          {/*
            Ports on multi-port components. Without these drawn there is nothing
            to grab, which is why a coupler or a circulator could be placed but
            never wired to anything.
          */}
          {model.components.map((component) => {
            if (component.on !== 'segment' || !MULTIPORT.includes(component.kind)) return null
            return Array.from({ length: portCountFor(component.kind) }, (_, index) => {
              const at = portPosition({ type: 'component', componentId: component.id, port: index })
              if (!at) return null
              return (
                <circle
                  key={`${component.id}:${index}`}
                  cx={at.x}
                  cy={at.y}
                  r={4.5}
                  fill="white"
                  stroke="#555f6b"
                  strokeWidth={1.8}
                  style={{ pointerEvents: 'auto', cursor: 'crosshair' }}
                  onPointerDown={(event) =>
                    onConnectorDown(
                      { type: 'component', componentId: component.id, port: index },
                      event,
                    )
                  }
                />
              )
            })
          })}
        </svg>
      </div>
    </ViewportPortal>
    </>
  )
}
