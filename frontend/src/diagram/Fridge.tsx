import { useEffect, useState } from 'react'
import { ViewportPortal } from '@xyflow/react'

import fridgeUrl from '../assets/fridge.png'
import {
  BAND_HEIGHT,
  CANVAS_WIDTH,
  FRIDGE_OPACITY,
  FRIDGE_PIXEL_WIDTH,
  FRIDGE_SOURCE_HEIGHT,
  FRIDGE_SOURCE_WIDTH,
  fridgeSlice,
} from './layout'
import { STAGES, type Stage } from './types'

/**
 * The fridge photograph, pixelated, behind the wiring.
 *
 * Pixelation is done by drawing the image into a small canvas and scaling that
 * back up — `image-rendering: pixelated` alone does nothing here, because the
 * photograph is being scaled *down* to canvas width and downscaling has no
 * pixels to enlarge.
 *
 * Each band draws its own slice of the source, stretched from the flange above
 * to the flange below. The real fridge spaces its plates unevenly; the canvas
 * spaces its bands evenly. Slicing per band is what keeps every plate aligned
 * rather than only the two you happened to anchor on.
 */
export function Fridge({ stages = STAGES }: { stages?: readonly Stage[] }) {
  const [pixelated, setPixelated] = useState<string | null>(null)

  useEffect(() => {
    const image = new Image()
    image.src = fridgeUrl
    image.onload = () => {
      const height = Math.round(
        FRIDGE_PIXEL_WIDTH * (FRIDGE_SOURCE_HEIGHT / FRIDGE_SOURCE_WIDTH),
      )
      const canvas = document.createElement('canvas')
      canvas.width = FRIDGE_PIXEL_WIDTH
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) return
      context.imageSmoothingEnabled = true
      context.drawImage(image, 0, 0, FRIDGE_PIXEL_WIDTH, height)
      setPixelated(canvas.toDataURL())
    }
  }, [])

  if (!pixelated) return null

  const scale = FRIDGE_PIXEL_WIDTH / FRIDGE_SOURCE_WIDTH

  return (
    <ViewportPortal>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          pointerEvents: 'none',
          opacity: FRIDGE_OPACITY,
        }}
      >
        {stages.map((stage, index) => {
          const [srcTop, srcBottom] = fridgeSlice(stage, stages)
          const srcHeight = (srcBottom - srcTop) * scale
          const zoom = BAND_HEIGHT / srcHeight

          return (
            <div
              key={stage}
              style={{
                position: 'absolute',
                top: index * BAND_HEIGHT,
                left: 0,
                width: CANVAS_WIDTH,
                height: BAND_HEIGHT,
                overflow: 'hidden',
              }}
            >
              <img
                src={pixelated}
                alt=""
                style={{
                  position: 'absolute',
                  top: -srcTop * scale * zoom,
                  left: 0,
                  width: CANVAS_WIDTH,
                  height: FRIDGE_SOURCE_HEIGHT * scale * zoom,
                  imageRendering: 'pixelated',
                }}
              />
            </div>
          )
        })}
      </div>
    </ViewportPortal>
  )
}
