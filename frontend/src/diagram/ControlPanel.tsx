import {
  LANE_COLOR,
  LANE_LABEL,
  LANE_ORDER,
  type DiagramModel,
  type LaneKind,
  type Placed,
} from './model'
import { ATTENUATOR_VALUES, type CableMaterial } from './types'

export interface ControlPanelProps {
  model: DiagramModel
  onDate: (date: string) => void
  onCopy: () => void
  copyState: 'idle' | 'working' | 'html' | 'image' | 'failed'
  selectedSegments: string[]
  selectedComponent: Placed | null
  onCount: (kind: LaneKind, value: number) => void
  onMaterial: (material: CableMaterial) => void
  onAttenuatorValue: (value: string) => void
  onDeleteSelection: () => void
}

const PANEL: React.CSSProperties = {
  width: 232,
  flexShrink: 0,
  borderLeft: '1px solid rgba(17,20,24,0.15)',
  background: '#fbfcfd',
  padding: '16px 14px 32px',
  overflowY: 'auto',
}

export function ControlPanel({
  model,
  onDate,
  onCopy,
  copyState,
  selectedSegments,
  selectedComponent,
  onCount,
  onMaterial,
  onAttenuatorValue,
  onDeleteSelection,
}: ControlPanelProps) {
  const anySelection = selectedSegments.length > 0 || selectedComponent !== null

  return (
    <aside style={PANEL}>
      <Heading>Diagram</Heading>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 9 }}>
        <span style={{ fontSize: 12 }}>Date</span>
        <input
          type="date"
          value={model.date}
          onChange={(event) => onDate(event.target.value)}
          style={{
            font: 'inherit',
            fontSize: 12,
            padding: '3px 6px',
            border: '1px solid rgba(17,20,24,0.18)',
            borderRadius: 5,
          }}
        />
      </div>
      <button
        style={{ ...button, width: '100%', padding: '7px 9px' }}
        onClick={onCopy}
        disabled={copyState === 'working'}
      >
        {copyState === 'working'
          ? 'Copying…'
          : copyState === 'html'
            ? 'Copied — paste anywhere'
            : copyState === 'image'
              ? 'Copied as image only'
              : copyState === 'failed'
                ? 'Copy failed'
                : 'Copy schematic'}
      </button>
      <p style={hint}>
        Pastes as a picture of the fridge. Where the destination takes rich text
        the picture is a link back to this editor, with the diagram in it.
      </p>

      <Heading>Lines</Heading>
      {LANE_ORDER.map((kind) => (
        <Counter
          key={kind}
          label={LANE_LABEL[kind]}
          color={LANE_COLOR[kind]}
          value={model.counts[kind]}
          onChange={(value) => onCount(kind, value)}
        />
      ))}

      <p style={hint}>
        Each line gets a connector on every plate. Drag one connector to the plate
        above or below to lay wire.
      </p>

      <Heading>Selection</Heading>
      {!anySelection && <p style={hint}>Click a wire to select it. Shift-click to add more.</p>}

      {selectedSegments.length > 0 && (
        <>
          <p style={{ ...hint, marginTop: 0 }}>
            {selectedSegments.length} wire{selectedSegments.length === 1 ? '' : 's'} selected
          </p>
          <Row>
            <Choice label="Copper" onClick={() => onMaterial('copper')} />
            <Choice label="SC" onClick={() => onMaterial('superconducting')} />
          </Row>
        </>
      )}

      {selectedComponent?.kind === 'attenuator' && (
        <>
          <p style={{ ...hint, marginTop: 12 }}>Attenuation</p>
          <Row>
            {ATTENUATOR_VALUES.map((value) => (
              <Choice
                key={value}
                label={`${value} dB`}
                active={selectedComponent.text === value}
                onClick={() => onAttenuatorValue(value)}
              />
            ))}
          </Row>
        </>
      )}

      {anySelection && (
        <button style={{ ...button, marginTop: 14, width: '100%' }} onClick={onDeleteSelection}>
          Delete selection
        </button>
      )}
    </aside>
  )
}

const hint: React.CSSProperties = {
  fontSize: 10.5,
  opacity: 0.6,
  lineHeight: 1.45,
  margin: '10px 0 14px',
}

const button: React.CSSProperties = {
  font: 'inherit',
  fontSize: 11,
  padding: '5px 9px',
  borderRadius: 5,
  border: '1px solid rgba(17,20,24,0.18)',
  background: 'white',
  cursor: 'pointer',
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2
      style={{
        fontSize: 10,
        textTransform: 'uppercase',
        letterSpacing: '0.07em',
        opacity: 0.5,
        margin: '0 0 10px',
      }}
    >
      {children}
    </h2>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>{children}</div>
}

function Choice({
  label,
  active,
  onClick,
}: {
  label: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        ...button,
        background: active ? '#1b4b8f' : 'white',
        color: active ? 'white' : 'inherit',
        borderColor: active ? '#1b4b8f' : 'rgba(17,20,24,0.18)',
      }}
    >
      {label}
    </button>
  )
}

function Counter({
  label,
  color,
  value,
  onChange,
}: {
  label: string
  color: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 7,
      }}
    >
      <span style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 9, height: 3, background: color, borderRadius: 2 }} />
        {label}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <button style={{ ...button, padding: '2px 7px' }} onClick={() => onChange(Math.max(0, value - 1))}>
          −
        </button>
        <input
          type="number"
          min={0}
          max={16}
          value={value}
          onChange={(event) => onChange(Math.max(0, Math.min(16, Number(event.target.value) || 0)))}
          style={{
            width: 40,
            font: 'inherit',
            fontSize: 12,
            textAlign: 'center',
            padding: '3px 2px',
            border: '1px solid rgba(17,20,24,0.18)',
            borderRadius: 5,
          }}
        />
        <button style={{ ...button, padding: '2px 7px' }} onClick={() => onChange(Math.min(16, value + 1))}>
          +
        </button>
      </span>
    </div>
  )
}
