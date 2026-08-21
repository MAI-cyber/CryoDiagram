import { useCallback, useMemo, useState } from 'react'
import { Controls, ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { ComponentNode, type ComponentNodeType } from './diagram/ComponentNode'
import { ControlPanel } from './diagram/ControlPanel'
import { Fridge } from './diagram/Fridge'
import { Palette, type DragPayload } from './diagram/Palette'
import { copyDiagram } from './diagram/exportImage'
import { diagramFromUrl } from './diagram/share'
import { StagePlates } from './diagram/StagePlates'
import { Wiring } from './diagram/Wiring'
import {
  computeLayout,
  laneX as laneXOf,
  plateY as plateYOf,
  runFor,
  sampleTarget,
  samplePortXY,
  slotXY,
  stageAtY,
  topPortCount,
} from './diagram/geometry'
import { PALETTE_BY_KIND } from './diagram/catalog'
import { CENTER_X, FRIDGE_WIDTH, PLATE_THICKNESS, WIRE_SPACING, samplePort } from './diagram/layout'
import {
  MULTIPORT,
  PLATE_MOUNTED,
  areAdjacent,
  compactOrders,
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
import { STAGES, type CableMaterial, type Stage } from './diagram/types'

const HIT_RADIUS = 26

function Editor() {
  // A link carrying a diagram wins over a blank one, so a pasted image opens
  // the thing it was a picture of.
  const [model, setModel] = useState<DiagramModel>(() => diagramFromUrl() ?? emptyDiagram())
  const [copyState, setCopyState] = useState<'idle' | 'working' | 'html' | 'image' | 'failed'>(
    'idle',
  )
  const [selectedSegments, setSelectedSegments] = useState<string[]>([])
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null)
  const [pending, setPending] = useState<{ from: PortRef; x: number; y: number } | null>(null)
  const { screenToFlowPosition } = useReactFlow()

  // Locked on open, so a stray scroll cannot shift the view before anything
  // has been drawn. The padlock in the controls releases it.
  const [locked, setLocked] = useState(true)

  const nodeTypes = useMemo(() => ({ component: ComponentNode }), [])
  const layout = useMemo(() => computeLayout(model), [model])
  const laneX = useCallback((id: string) => laneXOf(layout, model, id), [layout, model])
  const plateY = useCallback((stage: Stage) => plateYOf(layout, stage), [layout])
  const bandTops = useMemo(
    () => layout.plateYs.map((y) => y - PLATE_THICKNESS / 2),
    [layout.plateYs],
  )

  /* ---- geometry ------------------------------------------------------- */

  const componentPosition = useCallback(
    (component: Placed) => {
      if (component.on === 'plate') {
        return { x: laneX(component.laneId), y: plateY(component.stage) }
      }
      const segment = model.segments.find((s) => s.id === component.segmentId)
      if (!segment) return null
      const run = runFor(layout, model, segment)
      if (!run) return null
      return slotXY(run, component.order)
    },
    [laneX, layout, model, plateY],
  )

  const portPosition = useCallback(
    (port: PortRef) => {
      if (port.type === 'plate') {
        return { x: laneX(port.laneId), y: plateY(port.stage) }
      }
      if (port.type === 'sample') return samplePortXY(layout, model, port)
      const component = model.components.find((c) => c.id === port.componentId)
      if (!component) return null
      const centre = componentPosition(component)
      if (!centre) return null
      // In on top, out on the bottom, and the extra port turned toward the
      // pump line — the tap on a coupler or circulator is what the pump feeds,
      // so pointing it away would cross every diagram that uses one.
      const half = 24
      const pumpLane = model.lanes.find((l) => l.kind === 'pump')
      const pumpX = pumpLane ? laneX(pumpLane.id) : centre.x + 1
      const towardPump = pumpX >= centre.x ? 1 : -1
      switch (port.port) {
        case 0:
          return { x: centre.x, y: centre.y - half }
        case 1:
          return { x: centre.x, y: centre.y + half }
        case 2:
          return { x: centre.x + half * towardPump, y: centre.y }
        default:
          return { x: centre.x - half * towardPump, y: centre.y }
      }
    },
    [componentPosition, laneX, layout, model, plateY],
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

  /**
   * Which connector sits under a point in flow coordinates.
   *
   * Component ports win over plate connectors. A component sits just below its
   * plate, so its ports fall inside the plate connector's radius — checking
   * plates first meant a coupler's tap could never be grabbed, which is why the
   * pump line could not be wired to one.
   */
  const connectorAt = useCallback(
    (x: number, y: number): PortRef | null => {
      let best: { port: PortRef; d: number } | null = null
      const consider = (port: PortRef, px: number, py: number) => {
        const d = Math.hypot(px - x, py - y)
        if (d <= HIT_RADIUS && (!best || d < best.d)) best = { port, d }
      }

      for (const component of model.components) {
        if (!MULTIPORT.includes(component.kind)) continue
        for (let p = 0; p < portCountFor(component.kind); p += 1) {
          const port: PortRef = { type: 'component', componentId: component.id, port: p }
          const at = portPosition(port)
          if (at) consider(port, at.x, at.y)
        }
      }
      if (best) return (best as { port: PortRef }).port

      const sides: Array<['left' | 'right' | 'top', number]> = [
        ['left', model.counts.ro_in],
        ['right', model.counts.ro_out],
        ['top', topPortCount(model)],
      ]
      for (const [side, count] of sides) {
        for (let i = 0; i < count; i += 1) {
          const at = samplePort(side, i, count, layout.box)
          consider({ type: 'sample', side, index: i }, at.x, at.y)
        }
      }
      if (best) return (best as { port: PortRef }).port

      for (const lane of model.lanes) {
        const lx = laneX(lane.id)
        for (const stage of STAGES) {
          consider({ type: 'plate', laneId: lane.id, stage }, lx, plateY(stage))
        }
      }
      return best ? (best as { port: PortRef }).port : null
    },
    [laneX, layout.box, model, plateY, portPosition],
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

      // Coldest plate down to the chip: a real segment, so it can carry
      // components like any other run.
      const asSampleRun = (a: PortRef, b: PortRef) =>
        a.type === 'plate' &&
        a.stage === STAGES[STAGES.length - 1] &&
        b.type === 'sample' &&
        JSON.stringify(sampleTarget(model, a.laneId)) === JSON.stringify(b)
          ? a.laneId
          : null
      const laneId = asSampleRun(from, target) ?? asSampleRun(target, from)
      if (laneId) {
        const coldest = STAGES[STAGES.length - 1]
        setModel((current) => {
          if (current.segments.some((s) => s.laneId === laneId && s.from === coldest)) {
            return current
          }
          return {
            ...current,
            segments: [
              ...current.segments,
              { id: nextId('s'), laneId, from: coldest, material: 'copper' },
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
    [connectorAt, model, pending, screenToFlowPosition],
  )

  /* ---- placing components --------------------------------------------- */

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const raw = event.dataTransfer.getData('application/cryodiagram')
      if (!raw) return
      let payload: DragPayload
      try {
        payload = JSON.parse(raw) as DragPayload
      } catch {
        return
      }
      const { kind } = payload

      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY })

      // Nearest lane within half the lane pitch, rather than a fixed narrow
      // band. The old tolerance was 38 flow units, which is a handful of screen
      // pixels once you zoom out — dropping "missed" constantly.
      const lane = model.lanes.reduce<{ lane: (typeof model.lanes)[number]; d: number } | null>(
        (best, candidate) => {
          const d = Math.abs(point.x - laneX(candidate.id))
          return !best || d < best.d ? { lane: candidate, d } : best
        },
        null,
      )
      if (!lane || lane.d > Math.max(WIRE_SPACING / 2, 70)) return
      const text = payload.text || (PALETTE_BY_KIND.get(kind)?.short ?? '')

      // Attenuators bolt to a plate, so they land on the nearest connector.
      if (PLATE_MOUNTED.includes(kind)) {
        const stage = STAGES.reduce((closest, candidate) =>
          Math.abs(point.y - plateY(candidate)) < Math.abs(point.y - plateY(closest))
            ? candidate
            : closest,
        )
        setModel((current) => {
          const occupied = current.components.some(
            (c) => c.on === 'plate' && c.laneId === lane.lane.id && c.stage === stage,
          )
          if (occupied) return current
          return {
            ...current,
            components: [
              ...current.components,
              { id: nextId('c'), kind, text, on: 'plate', laneId: lane.lane.id, stage },
            ],
          }
        })
        return
      }

      const stage = stageAtY(layout, point.y)
      const segment = model.segments.find((s) => s.laneId === lane.lane.id && s.from === stage)
      if (!segment) return

      setModel((current) => {
        const taken = current.components.filter(
          (c) => c.on === 'segment' && c.segmentId === segment.id,
        ).length
        return {
          ...current,
          components: compactOrders([
            ...current.components,
            { id: nextId('c'), kind, text, on: 'segment', segmentId: segment.id, order: taken },
          ]),
        }
      })
    },
    [laneX, layout, model, plateY, screenToFlowPosition],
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
        components: compactOrders(
          current.components.filter((c) =>
            c.on === 'plate' ? live.has(c.laneId) : segmentIds.has(c.segmentId),
          ),
        ),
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
      const survivors = current.components.filter(
        (c) => c.id !== selectedComponentId && (c.on === 'plate' || !gone.has(c.segmentId)),
      )
      const liveIds = new Set(survivors.map((c) => c.id))
      return {
        ...current,
        segments: current.segments.filter((s) => !gone.has(s.id)),
        components: compactOrders(survivors),
        // A wire into a port that no longer exists is a wire to nowhere, so a
        // deleted component takes its connections with it.
        junctions: current.junctions.filter(
          (j) =>
            [j.from, j.to].every(
              (port) => port.type !== 'component' || liveIds.has(port.componentId),
            ),
        ),
      }
    })
    setSelectedSegments([])
    setSelectedComponentId(null)
  }, [selectedComponentId, selectedSegments])

  const setDate = useCallback(
    (date: string) => setModel((current) => ({ ...current, date })),
    [],
  )

  const copy = useCallback(async () => {
    setCopyState('working')
    try {
      setCopyState(await copyDiagram(model))
    } catch {
      setCopyState('failed')
    }
    window.setTimeout(() => setCopyState('idle'), 2600)
  }, [model])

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
          autoPanOnNodeFocus={false}
          fitView={false}
          elementsSelectable
          minZoom={0.15}
          defaultViewport={{ x: 340, y: 90, zoom: 0.85 }}
          proOptions={{ hideAttribution: true }}
        >
          <Fridge
            width={FRIDGE_WIDTH}
            left={CENTER_X - FRIDGE_WIDTH / 2}
            heights={layout.heights}
            tops={bandTops}
          />
          <StagePlates layout={layout} />
          <Wiring
            layout={layout}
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
        onDate={setDate}
        onCopy={copy}
        copyState={copyState}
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
