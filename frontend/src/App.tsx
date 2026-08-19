import { useCallback, useMemo, useState } from 'react'
import {
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { ComponentNode, type ComponentNodeType } from './diagram/ComponentNode'
import { Palette } from './diagram/Palette'
import { Fridge } from './diagram/Fridge'
import { StagePlates } from './diagram/StagePlates'
import { Wires } from './diagram/Wires'
import { PALETTE_BY_KIND } from './diagram/catalog'
import { BAND_HEIGHT, columnAt, slotY, wireX } from './diagram/layout'
import { EMMY, nextComponentId, type DiagramModel, type PlacedComponent } from './diagram/model'
import { STAGES, type ComponentKind, type Stage } from './diagram/types'

/**
 * Nodes are derived from the model, never the other way round.
 *
 * That is what makes "a component sits on a wire" structural rather than a
 * rule someone has to remember to enforce: there is no position to set that
 * is not a (wire, stage, order) slot.
 */
function nodesFrom(model: DiagramModel): ComponentNodeType[] {
  const columnOf = new Map(model.wires.map((wire) => [wire.id, wire.column]))
  const filled = new Map<string, number>()

  return model.components.map((component) => {
    const key = `${component.wireId}:${component.stage}`
    const order = filled.get(key) ?? 0
    filled.set(key, order + 1)

    const entry = PALETTE_BY_KIND.get(component.kind)
    const isSample = component.kind === 'sample'
    // Matches the sample glyph's fixed box, so it centres on its wire.
    const width = isSample ? 120 : 44

    return {
      id: component.id,
      type: 'component' as const,
      position: {
        x: wireX(columnOf.get(component.wireId) ?? 0) - width / 2,
        y: slotY(component.stage, order),
      },
      draggable: false,
      data: {
        kind: component.kind,
        text: component.text || (entry?.short ?? ''),
        ports: entry?.ports ?? ['in', 'out'],
        portCount: component.portCount ?? 3,
        stage: component.stage,
      },
    }
  })
}

function Editor() {
  const [model, setModel] = useState<DiagramModel>(EMMY)
  const [selected, setSelected] = useState<string[]>([])
  const [hoverColumn, setHoverColumn] = useState<number | null>(null)
  const { screenToFlowPosition } = useReactFlow()

  const nodeTypes = useMemo(() => ({ component: ComponentNode }), [])
  const nodes = useMemo(() => nodesFrom(model), [model])
  const columns = useMemo(() => model.wires.map((wire) => wire.column), [model.wires])

  /** Where a pointer currently sits, as a wire column and a stage. */
  const resolveDrop = useCallback(
    (clientX: number, clientY: number) => {
      const point = screenToFlowPosition({ x: clientX, y: clientY })
      const column = columnAt(point.x, columns)
      if (column === null) return null
      const wire = model.wires.find((w) => w.column === column)
      if (!wire) return null
      const stage = stageWithin(point.y, wire)
      return stage ? { wire, stage } : null
    },
    [columns, model.wires, screenToFlowPosition],
  )

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      setHoverColumn(null)

      const kind = event.dataTransfer.getData('application/cryodiagram') as ComponentKind
      const entry = PALETTE_BY_KIND.get(kind)
      if (!entry) return

      // Missing every wire is a no-op, not a floating component.
      const target = resolveDrop(event.clientX, event.clientY)
      if (!target) return

      const placed: PlacedComponent = {
        id: nextComponentId(),
        kind,
        wireId: target.wire.id,
        stage: target.stage,
        text: entry.variants?.[0] ?? entry.short,
        portCount: entry.defaultPortCount,
      }
      setModel((current) => ({ ...current, components: [...current.components, placed] }))
    },
    [resolveDrop],
  )

  /**
   * Memoised, and a no-op when the selection is unchanged.
   *
   * React Flow re-subscribes whenever this identity changes, so an inline
   * arrow re-fires the handler on every render; returning the previous array
   * when the ids already match is what stops that becoming an update loop.
   */
  const onSelectionChange = useCallback(({ nodes: picked }: { nodes: Node[] }) => {
    const ids = picked.map((node) => node.id)
    setSelected((previous) =>
      previous.length === ids.length && previous.every((id, i) => id === ids[i])
        ? previous
        : ids,
    )
  }, [])

  const removeSelected = useCallback(() => {
    if (selected.length === 0) return
    setModel((current) => ({
      ...current,
      components: current.components.filter((component) => !selected.includes(component.id)),
    }))
    setSelected([])
  }, [selected])

  return (
    <div
      style={{ flex: 1, height: '100%' }}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Delete' || event.key === 'Backspace') removeSelected()
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        onSelectionChange={onSelectionChange}
        onDrop={onDrop}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
          const target = resolveDrop(event.clientX, event.clientY)
          setHoverColumn(target ? target.wire.column : null)
        }}
        onDragLeave={() => setHoverColumn(null)}
        nodesDraggable={false}
        nodesConnectable={false}
        minZoom={0.15}
        defaultViewport={{ x: 300, y: 70, zoom: 0.8 }}
        proOptions={{ hideAttribution: true }}
      >
        <Fridge />
        <StagePlates />
        <Wires wires={model.wires} links={model.links} highlight={hoverColumn} />
        
        <Controls />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </div>
  )
}

/** A stage only counts if the wire actually reaches it. */
function stageWithin(y: number, wire: { from: Stage; to: Stage }): Stage | null {
  const index = Math.floor(y / BAND_HEIGHT)
  const clamped = Math.min(Math.max(index, 0), STAGES.length - 1)
  const first = STAGES.indexOf(wire.from)
  const last = STAGES.indexOf(wire.to)
  return clamped >= first && clamped <= last ? STAGES[clamped] : null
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
