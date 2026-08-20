import { useCallback, useMemo, useState } from 'react'
import { Controls, ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { ComponentNode, type ComponentNodeType } from './diagram/ComponentNode'
import { ControlPanel } from './diagram/ControlPanel'
import { Fridge } from './diagram/Fridge'
import { Palette } from './diagram/Palette'
import { StagePlates } from './diagram/StagePlates'
import { Wiring, laneX, plateY } from './diagram/Wiring'
import { PALETTE_BY_KIND } from './diagram/catalog'
import {
  BAND_HEIGHT,
  FRIDGE_WIDTH,
  CENTER_X,
  plateSpan,
  sampleBox,
  samplePort,
  slotY,
} from './diagram/layout'
import {
  MULTIPORT,
  areAdjacent,
  emptyDiagram,
  lanesFor,
  nextId,
  portCountFor,
  portIsFull,
  samePort,
  type DiagramModel,
  type LaneKind,
  type PortRef,
  type Placed,
} from './diagram/model'
import { STAGES, type CableMaterial, type ComponentKind, type Stage } from './diagram/types'

const HIT_RADIUS = 26

function Editor() {
  const [model, setModel] = useState<DiagramModel>(emptyDiagram)
  const [selectedSegments, setSelectedSegments] = useState<string[]>([])
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null)
  const [pending, setPending] = useState<{ from: PortRef; x: number; y: number } | null>(null)
  const { screenToFlowPosition } = useReactFlow()

  // Locked on open, so a stray scroll cannot shift the view before anything
  // has been drawn. The padlock in the controls releases it.
  const [locked, setLocked] = useState(true)

  const nodeTypes = useMemo(() => ({ component: ComponentNode }), [])
  const span = plateSpan(model.lanes.length)

  /* ---- geometry ------------------------------------------------------- */

  const componentPosition = useCallback(
    (component: Placed) => {
      const segment = model.segments.find((s) => s.id === component.segmentId)
      if (!segment) return null
      return {
        x: laneX(model.lanes, segment.laneId),
        y: slotY(segment.from, component.order) + 22,
      }
    },
    [model.lanes, model.segments],
  )

  const portPosition = useCallback(
    (port: PortRef) => {
      if (port.type === 'plate') {
        return { x: laneX(model.lanes, port.laneId), y: plateY(port.stage) }
      }
      if (port.type === 'sample') {
        const box = sampleBox(model.counts.drive, STAGES.length)
        const count =
          port.side === 'left'
            ? model.counts.ro_in
            : port.side === 'right'
              ? model.counts.ro_out
              : model.counts.drive
        return samplePort(port.side, port.index, count, box)
      }
      const component = model.components.find((c) => c.id === port.componentId)
      if (!component) return null
      const centre = componentPosition(component)
      if (!centre) return null
      const total = portCountFor(component.kind)
      const spread = component.kind === 'sample' ? 100 : 40
      const offset = total === 1 ? 0 : (port.port / (total - 1) - 0.5) * spread
      return { x: centre.x + offset, y: centre.y + 26 }
    },
    [componentPosition, model.components, model.counts, model.lanes],
  )

  const nodes = useMemo<ComponentNodeType[]>(() => {
    return model.components.flatMap((component) => {
      const centre = componentPosition(component)
      if (!centre) return []
      const entry = PALETTE_BY_KIND.get(component.kind)
      const isSample = component.kind === 'sample'
      const w = isSample ? 120 : 44
      const h = isSample ? 52 : 44
      return [
        {
          id: component.id,
          type: 'component' as const,
          position: { x: centre.x - w / 2, y: centre.y - h / 2 },
          draggable: false,
          selected: component.id === selectedComponentId,
          data: {
            kind: component.kind,
            text: component.text || (entry?.short ?? ''),
            ports: [],
            portCount: portCountFor(component.kind),
            stage: 'MXC' as Stage,
          },
        },
      ]
    })
  }, [componentPosition, model.components, selectedComponentId])

  /* ---- laying wire ---------------------------------------------------- */

  const onConnectorDown = useCallback(
    (port: PortRef, event: React.PointerEvent) => {
      event.stopPropagation()
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      setPending({ from: port, x: point.x, y: point.y })
    },
    [screenToFlowPosition],
  )

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (!pending) return
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      setPending((current) => (current ? { ...current, x: point.x, y: point.y } : null))
    },
    [pending, screenToFlowPosition],
  )

  /** Which connector, if any, sits under a point in flow coordinates. */
  const connectorAt = useCallback(
    (x: number, y: number): PortRef | null => {
      for (const lane of model.lanes) {
        const lx = laneX(model.lanes, lane.id)
        if (Math.abs(x - lx) > HIT_RADIUS) continue
        for (const stage of STAGES) {
          if (Math.abs(y - plateY(stage)) <= HIT_RADIUS) {
            return { type: 'plate', laneId: lane.id, stage }
          }
        }
      }
      const box = sampleBox(model.counts.drive, STAGES.length)
      const sides: Array<['left' | 'right' | 'top', number]> = [
        ['left', model.counts.ro_in],
        ['right', model.counts.ro_out],
        ['top', model.counts.drive],
      ]
      for (const [side, count] of sides) {
        for (let i = 0; i < count; i += 1) {
          const at = samplePort(side, i, count, box)
          if (Math.hypot(at.x - x, at.y - y) <= HIT_RADIUS) {
            return { type: 'sample', side, index: i }
          }
        }
      }

      for (const component of model.components) {
        if (!MULTIPORT.includes(component.kind)) continue
        const total = portCountFor(component.kind)
        for (let p = 0; p < total; p += 1) {
          const pos = portPosition({ type: 'component', componentId: component.id, port: p })
          if (pos && Math.hypot(pos.x - x, pos.y - y) <= HIT_RADIUS) {
            return { type: 'component', componentId: component.id, port: p }
          }
        }
      }
      return null
    },
    [model.components, model.counts, model.lanes, portPosition],
  )

  const onPointerUp = useCallback(
    (event: React.PointerEvent) => {
      if (!pending) return
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      const target = connectorAt(point.x, point.y)
      setPending(null)
      if (!target) return

      const from = pending.from
      // Same lane, adjacent plates: an ordinary wire run.
      if (
        from.type === 'plate' &&
        target.type === 'plate' &&
        from.laneId === target.laneId &&
        areAdjacent(from.stage, target.stage)
      ) {
        const upper =
          STAGES.indexOf(from.stage) < STAGES.indexOf(target.stage) ? from.stage : target.stage
        setModel((current) => {
          // One wire per connector side: the run already exists, or one of the
          // two connectors has its wire on that side already.
          const taken =
            current.segments.some((s) => s.laneId === from.laneId && s.from === upper) ||
            portIsFull(current, from, from.stage === upper ? 'below' : 'above') ||
            portIsFull(current, target, target.stage === upper ? 'below' : 'above')
          if (taken) return current
          return {
            ...current,
            segments: [
              ...current.segments,
              { id: nextId('s'), laneId: from.laneId, from: upper, material: 'copper' },
            ],
          }
        })
        return
      }

      // Anything else that is not the port it started on: a junction.
      if (samePort(from, target)) return
      setModel((current) => {
        if (portIsFull(current, from) || portIsFull(current, target)) return current
        return {
          ...current,
          junctions: [
            ...current.junctions,
            { id: nextId('j'), from, to: target, material: 'copper' },
          ],
        }
      })
    },
    [connectorAt, pending, screenToFlowPosition],
  )

  /* ---- placing components --------------------------------------------- */

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const kind = event.dataTransfer.getData('application/cryodiagram') as ComponentKind
      const entry = PALETTE_BY_KIND.get(kind)
      if (!entry) return

      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })

      // Find the segment under the cursor: right lane, right band.
      const band = Math.floor(point.y / BAND_HEIGHT)
      const stage = STAGES[Math.min(Math.max(band, 0), STAGES.length - 1)]
      const lane = model.lanes.find(
        (l) => Math.abs(point.x - laneX(model.lanes, l.id)) <= HIT_RADIUS + 12,
      )
      if (!lane) return
      const segment = model.segments.find((s) => s.laneId === lane.id && s.from === stage)
      if (!segment) return

      setModel((current) => {
        const taken = current.components.filter((c) => c.segmentId === segment.id)
        // Attenuators always sit directly beneath the plate; everything else
        // takes the next free slot down.
        const order = kind === 'attenuator' ? 0 : taken.length
        const shifted =
          kind === 'attenuator'
            ? current.components.map((c) =>
                c.segmentId === segment.id ? { ...c, order: c.order + 1 } : c,
              )
            : current.components
        return {
          ...current,
          components: [
            ...shifted,
            {
              id: nextId('c'),
              kind,
              segmentId: segment.id,
              order,
              text: entry.variants?.[0] ?? entry.short,
            },
          ],
        }
      })
    },
    [model.lanes, model.segments, screenToFlowPosition],
  )

  /* ---- selection and edits -------------------------------------------- */

  const onSegmentClick = useCallback((id: string, additive: boolean) => {
    setSelectedComponentId(null)
    setSelectedSegments((current) =>
      additive
        ? current.includes(id)
          ? current.filter((s) => s !== id)
          : [...current, id]
        : [id],
    )
  }, [])

  const setCount = useCallback((kind: LaneKind, value: number) => {
    setModel((current) => {
      const counts = { ...current.counts, [kind]: value }
      const lanes = lanesFor(counts)
      const live = new Set(lanes.map((l) => l.id))
      const segments = current.segments.filter((s) => live.has(s.laneId))
      const segmentIds = new Set(segments.map((s) => s.id))
      return {
        ...current,
        counts,
        lanes,
        segments,
        components: current.components.filter((c) => segmentIds.has(c.segmentId)),
      }
    })
  }, [])

  const setMaterial = useCallback(
    (material: CableMaterial) =>
      setModel((current) => ({
        ...current,
        segments: current.segments.map((s) =>
          selectedSegments.includes(s.id) ? { ...s, material } : s,
        ),
      })),
    [selectedSegments],
  )

  const setAttenuatorValue = useCallback(
    (text: string) =>
      setModel((current) => ({
        ...current,
        components: current.components.map((c) =>
          c.id === selectedComponentId ? { ...c, text } : c,
        ),
      })),
    [selectedComponentId],
  )

  const deleteSelection = useCallback(() => {
    setModel((current) => {
      const gone = new Set(selectedSegments)
      return {
        ...current,
        segments: current.segments.filter((s) => !gone.has(s.id)),
        components: current.components.filter(
          (c) => !gone.has(c.segmentId) && c.id !== selectedComponentId,
        ),
      }
    })
    setSelectedSegments([])
    setSelectedComponentId(null)
  }, [selectedComponentId, selectedSegments])

  const selectedComponent =
    model.components.find((c) => c.id === selectedComponentId) ?? null

  return (
    <>
      <div
        style={{ flex: 1, height: '100%' }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <ReactFlow
          nodes={nodes}
          edges={[]}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => {
            setSelectedSegments([])
            setSelectedComponentId(node.id)
          }}
          onPaneClick={() => {
            setSelectedSegments([])
            setSelectedComponentId(null)
          }}
          onDrop={onDrop}
          onDragOver={(event) => {
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
          }}
          nodesDraggable={false}
          nodesConnectable={false}
          panOnDrag={!pending && !locked}
          zoomOnScroll={!locked}
          zoomOnPinch={!locked}
          zoomOnDoubleClick={false}
          elementsSelectable
          minZoom={0.15}
          defaultViewport={{ x: 340, y: 90, zoom: 0.85 }}
          proOptions={{ hideAttribution: true }}
        >
          <Fridge width={FRIDGE_WIDTH} left={CENTER_X - FRIDGE_WIDTH / 2} />
          <StagePlates x0={span.x0} width={span.width} />
          <Wiring
            model={model}
            selected={selectedSegments}
            pending={pending}
            onConnectorDown={onConnectorDown}
            onSegmentClick={onSegmentClick}
            portPosition={portPosition}
          />
          <Controls onInteractiveChange={(interactive) => setLocked(!interactive)} />
        </ReactFlow>
      </div>

      <ControlPanel
        model={model}
        selectedSegments={selectedSegments}
        selectedComponent={selectedComponent}
        onCount={setCount}
        onMaterial={setMaterial}
        onAttenuatorValue={setAttenuatorValue}
        onDeleteSelection={deleteSelection}
      />
    </>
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
