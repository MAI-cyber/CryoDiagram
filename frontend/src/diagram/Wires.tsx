import { ViewportPortal } from '@xyflow/react'

import { BAND_HEIGHT, PLATE_THICKNESS, wireX } from './layout'
import type { Wire } from './model'
import { STAGES } from './types'

/** Line colour by role — the whiteboard colours per fridge; the editor per role. */
const ROLE_COLOR: Record<string, string> = {
  readout_in: '#3f7f4f',
  readout_out: '#7a4fa8',
  pump: '#b8762a',
  drive: '#2f6fd0',
  flux: '#b03a5b',
  dc_bias: '#555f6b',
  ground: '#8a939c',
}

/**
 * The wires, drawn beneath the components.
 *
 * A wire spans plate to plate: it starts at its warmest stage's flange and
 * stops at its coldest, so a line that terminates at CP visibly stops there
 * rather than running off the bottom of the fridge.
 */
export function Wires({ wires, highlight }: { wires: Wire[]; highlight?: number | null }) {
  return (
    <ViewportPortal>
      <div style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
        <svg width={2000} height={STAGES.length * BAND_HEIGHT + 120} style={{ overflow: 'visible' }}>
          {wires.map((wire) => {
            const x = wireX(wire.column)
            const top = STAGES.indexOf(wire.from) * BAND_HEIGHT + PLATE_THICKNESS
            const bottom = (STAGES.indexOf(wire.to) + 1) * BAND_HEIGHT - 18
            const color = ROLE_COLOR[wire.role] ?? '#111418'
            const active = highlight === wire.column

            return (
              <g key={wire.id}>
                {active && (
                  <line
                    x1={x}
                    y1={top}
                    x2={x}
                    y2={bottom}
                    stroke={color}
                    strokeWidth={16}
                    strokeLinecap="round"
                    opacity={0.16}
                  />
                )}
                <line x1={x} y1={top} x2={x} y2={bottom} stroke={color} strokeWidth={2} />
                <text
                  x={x}
                  y={top - 14}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={600}
                  fill={color}
                >
                  {wire.name}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </ViewportPortal>
  )
}

export { ROLE_COLOR }
