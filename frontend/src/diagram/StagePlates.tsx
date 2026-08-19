import { ViewportPortal } from '@xyflow/react'

import { CANVAS_WIDTH, GUTTER, PLATE_THICKNESS, platesFor } from './layout'
import type { Stage } from './types'

const TOTAL_WIDTH = GUTTER + CANVAS_WIDTH

/**
 * The fridge: a flange per stage, with its name set outside on the left and
 * joined to the plate by a leader line ending in a dot.
 *
 * Drawn through ViewportPortal so the plates live in flow coordinates and pan
 * and zoom with the nodes — a fixed overlay would slide out of register the
 * moment the canvas moved.
 */
export function StagePlates({ stages }: { stages?: readonly Stage[] }) {
  const plates = platesFor(stages)
  const height = plates.length * plates[0].height + 80

  return (
    <ViewportPortal>
      <div style={{ position: 'absolute', top: 0, left: -GUTTER, pointerEvents: 'none' }}>
        <svg width={TOTAL_WIDTH} height={height} style={{ display: 'block', overflow: 'visible' }}>
          <defs>
            {plates.map((plate) => (
              <linearGradient key={plate.stage} id={`finish-${plate.stage}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={plate.finish.shine} />
                <stop offset="45%" stopColor={plate.finish.face} />
                <stop offset="100%" stopColor={plate.finish.edge} />
              </linearGradient>
            ))}
          </defs>

          {plates.map((plate) => {
            const plateLeft = GUTTER
            const dotX = plateLeft + 14
            const labelRight = GUTTER - 26

            return (
              <g key={plate.stage}>
                {/* the space this stage's hardware mounts in */}
                <rect
                  x={plateLeft}
                  y={plate.y}
                  width={CANVAS_WIDTH}
                  height={plate.height}
                  fill="rgba(17,20,24,0.012)"
                />

                {/* leader line out to the label, ending on the plate */}
                <line
                  x1={labelRight + 8}
                  y1={plate.y + PLATE_THICKNESS / 2}
                  x2={dotX}
                  y2={plate.y + PLATE_THICKNESS / 2}
                  stroke="rgba(17,20,24,0.3)"
                  strokeWidth={1}
                />
                <circle cx={dotX} cy={plate.y + PLATE_THICKNESS / 2} r={3.5} fill="#1b4b8f" />

                {/* the flange */}
                <rect
                  x={plateLeft}
                  y={plate.y}
                  width={CANVAS_WIDTH}
                  height={PLATE_THICKNESS}
                  rx={2}
                  fill={`url(#finish-${plate.stage})`}
                  stroke={plate.finish.edge}
                  strokeWidth={0.75}
                />
                <rect
                  x={plateLeft}
                  y={plate.y + PLATE_THICKNESS}
                  width={CANVAS_WIDTH}
                  height={3}
                  fill="rgba(17,20,24,0.07)"
                />

                <text
                  x={labelRight}
                  y={plate.y + 2}
                  textAnchor="end"
                  fontSize={15}
                  fontWeight={600}
                  fill="#111418"
                >
                  {plate.label}
                </text>
                <text
                  x={labelRight}
                  y={plate.y + 21}
                  textAnchor="end"
                  fontSize={13}
                  fontWeight={600}
                  fill="#1b4b8f"
                >
                  {plate.temperature}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </ViewportPortal>
  )
}
