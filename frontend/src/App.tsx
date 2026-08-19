import { useCallback, useMemo, useRef } from 'react'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { ComponentNode, type ComponentNodeType } from './diagram/ComponentNode'
import { Palette } from './diagram/Palette'
import { StageBands } from './diagram/StageBands'
import { PALETTE_BY_KIND } from './diagram/catalog'
import { BAND_HEIGHT, snapY, stageAt } from './diagram/layout'
import type { ComponentKind } from './diagram/types'

let nextId = 1

function Editor() {
  const [nodes, setNodes, onNodesChange] = useNodesState<ComponentNodeType>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const { screenToFlowPosition } = useReactFlow()
  const wrapper = useRef<HTMLDivElement>(null)

  const nodeTypes = useMemo(() => ({ component: ComponentNode }), [])

  const onConnect = useCallback(
    (connection: Connection) => setEdges((current) => addEdge(connection, current)),
    [setEdges],
  )

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const kind = event.dataTransfer.getData('application/cryodiagram') as ComponentKind
      const entry = PALETTE_BY_KIND.get(kind)
      if (!entry) return

      const dropped = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      // A component belongs to a stage, not to a raw y — snap to the band.
      const stage = stageAt(dropped.y)

      setNodes((current) =>
        current.concat({
          id: `n${nextId++}`,
          type: 'component',
          position: { x: dropped.x - 22, y: snapY(stage) - 22 },
          data: {
            kind,
            text: entry.variants?.[0] ?? entry.short,
            ports: entry.ports,
            portCount: entry.defaultPortCount ?? 3,
            stage,
          },
        }),
      )
    },
    [screenToFlowPosition, setNodes],
  )

  return (
    <div ref={wrapper} style={{ flex: 1, height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDrop={onDrop}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
        }}
        deleteKeyCode={['Delete', 'Backspace']}
        minZoom={0.15}
        defaultViewport={{ x: 40, y: 20, zoom: 0.75 }}
        proOptions={{ hideAttribution: true }}
      >
        <StageBands />
        <Background gap={BAND_HEIGHT / 6} color="rgba(17,20,24,0.09)" />
        <Controls />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </div>
  )
}

export default function App() {
  return (
    <ReactFlowProvider>
      <div style={{ display: 'flex', height: '100%', width: '100%' }}>
        <Palette />
        <Editor />
      </div>
    </ReactFlowProvider>
  )
}
