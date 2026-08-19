import { Background, Controls, MiniMap, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { StageBands } from './diagram/StageBands'

/**
 * Phase 1: the stage bands a diagram is built on. The palette, the components
 * and the wiring are not here yet — see docs/component-library.md.
 */
export default function App() {
  return (
    <div style={{ height: '100%', width: '100%' }}>
      <ReactFlow nodes={[]} edges={[]} minZoom={0.2} fitView>
        <StageBands />
        <Background gap={16} />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  )
}
