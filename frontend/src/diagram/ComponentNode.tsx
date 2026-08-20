import { Handle, Position, type NodeProps, type Node } from '@xyflow/react'

import { Glyph } from './Glyph'
import type { ComponentKind, Stage } from './types'

export interface ComponentNodeData extends Record<string, unknown> {
  kind: ComponentKind
  text: string
  ports: string[]
  portCount: number
  stage: Stage
}

export type ComponentNodeType = Node<ComponentNodeData, 'component'>

/**
 * Ports are placed by index: first on top, second on the bottom, then right
 * and left. Signal runs vertically down the fridge, so top/bottom carries the
 * in/out pair for the two-port components that make up most of a chain.
 */
const SIDES = [Position.Top, Position.Bottom, Position.Right, Position.Left]

export function ComponentNode({ data, selected }: NodeProps<ComponentNodeType>) {
  const isSample = data.kind === 'sample'
  const ports = isSample
    ? Array.from({ length: data.portCount }, (_, i) => `p${i + 1}`)
    : data.ports

  return (
    <div
      style={{
        position: 'relative',
        lineHeight: 0,
        // Opaque, so the fridge behind never shows through a component.
        background: 'white',
        borderRadius: 3,
        outline: selected ? '2px solid #2f6fd0' : 'none',
        outlineOffset: 2,
      }}
    >
      <Glyph kind={data.kind} text={data.text} />

      {isSample
        ? ports.map((port, index) => (
            <Handle
              key={port}
              id={port}
              type="target"
              position={Position.Top}
              style={{ left: `${((index + 1) / (ports.length + 1)) * 100}%` }}
            />
          ))
        : ports.map((port, index) => (
            <Handle
              key={port}
              id={port}
              type={index === 0 ? 'target' : 'source'}
              position={SIDES[index] ?? Position.Right}
            />
          ))}
    </div>
  )
}
