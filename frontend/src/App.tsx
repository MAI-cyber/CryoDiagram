import { Background, Controls, MiniMap, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'

/**
 * Scaffold canvas. Proves the React Flow toolchain renders and pans/zooms.
 * The stage bands, component palette, and wiring nodes described in
 * docs/component-library.md are not built yet.
 */
export default function App() {
  return (
    <div style={{ height: '100%', width: '100%' }}>
      <ReactFlow nodes={[]} edges={[]} fitView>
        <Background gap={16} />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  )
}
