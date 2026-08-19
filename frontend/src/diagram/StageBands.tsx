import { ViewportPortal } from '@xyflow/react'

import { CANVAS_WIDTH, bandsFor } from './layout'
import type { Stage } from './types'

/**
 * The temperature bands behind the diagram.
 *
 * Rendered through ViewportPortal so the bands live in flow coordinates and
 * pan and zoom with the nodes — a fixed overlay would slide out of register
 * the moment the canvas moved.
 */
export function StageBands({ stages }: { stages?: readonly Stage[] }) {
  const bands = bandsFor(stages)

  return (
    <ViewportPortal>
      <div style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
        {bands.map((band) => (
          <div
            key={band.stage}
            style={{
              position: 'absolute',
              top: band.y,
              left: 0,
              width: CANVAS_WIDTH,
              height: band.height,
              background: band.tint,
              borderTop: '1px solid rgba(17, 20, 24, 0.35)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 8,
                left: 12,
                fontSize: 20,
                fontWeight: 600,
                color: '#111418',
              }}
            >
              {band.label}
              <span style={{ fontSize: 12, fontWeight: 400, opacity: 0.65, marginLeft: 8 }}>
                {band.temperature}
              </span>
            </div>
          </div>
        ))}
      </div>
    </ViewportPortal>
  )
}
