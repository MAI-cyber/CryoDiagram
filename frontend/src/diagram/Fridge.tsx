import { ViewportPortal } from '@xyflow/react'

import fridgeUrl from '../assets/fridge.png'
import {
  FRIDGE_CROP_X0,
  FRIDGE_CROP_X1,
  FRIDGE_OPACITY,
  FRIDGE_SOURCE_HEIGHT,
  FRIDGE_SOURCE_WIDTH,
  fridgeSlice,
} from './layout'
import { STAGES, type Stage } from './types'

const CROP_WIDTH = FRIDGE_CROP_X1 - FRIDGE_CROP_X0

/**
 * The fridge photograph behind the wiring — full resolution, hardware only.
 *
 * The reference is a status screen with readouts down both sides; those columns
 * are cropped away rather than faded, since a label from another diagram is
 * worse than no label.
 *
 * Each band draws its own slice, stretched from the flange above it to the
 * flange below. A real fridge spaces its plates unevenly and the canvas spaces
 * its bands evenly, so anchoring the whole image on one pair of flanges would
 * leave every other plate drifting.
 */
export function Fridge({
  stages = STAGES,
  width,
  left,
  heights,
  tops,
}: {
  stages?: readonly Stage[]
  width: number
  left: number
  heights: number[]
  tops: number[]
}) {
  return (
    <ViewportPortal>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left,
          pointerEvents: 'none',
          opacity: FRIDGE_OPACITY,
          // Behind the nodes. ViewportPortal shares a stacking context with
          // them, so without this the photograph paints over the components.
          zIndex: -3,
        }}
      >
        {stages.map((stage, index) => {
          const [srcTop, srcBottom] = fridgeSlice(stage, stages)
          const bandHeight = heights[index]
          const zoom = bandHeight / (srcBottom - srcTop)

          return (
            <div
              key={stage}
              style={{
                position: 'absolute',
                top: tops[index],
                left: 0,
                width,
                height: bandHeight,
                overflow: 'hidden',
              }}
            >
              <img
                src={fridgeUrl}
                alt=""
                style={{
                  position: 'absolute',
                  top: -srcTop * zoom,
                  left: -FRIDGE_CROP_X0 * (width / CROP_WIDTH),
                  width: FRIDGE_SOURCE_WIDTH * (width / CROP_WIDTH),
                  height: FRIDGE_SOURCE_HEIGHT * zoom,
                }}
              />
            </div>
          )
        })}
      </div>
    </ViewportPortal>
  )
}
