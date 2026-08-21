import { useState } from 'react'

import { Glyph } from './Glyph'
import { ATTENUATOR_VALUES, type ComponentKind } from './types'

/** What a palette entry puts on the canvas: a kind, and the label it carries. */
export interface DragPayload {
  kind: ComponentKind
  text: string
}

interface Item {
  kind: ComponentKind
  label: string
  text: string
}

interface Group {
  id: string
  label: string
  items: Item[]
  /** Free-entry attenuation, for values the standard set does not cover. */
  arbitrary?: boolean
}

const GROUPS: Group[] = [
  {
    id: 'amplifier',
    label: 'Amplifier',
    items: [
      { kind: 'hemt', label: 'HEMT', text: 'H' },
      { kind: 'twpa', label: 'TWPA', text: 'T' },
    ],
  },
  {
    id: 'isolator',
    label: 'Isolator',
    items: [
      { kind: 'isolator', label: 'Isolator', text: '' },
      { kind: 'circulator', label: 'Circulator', text: '' },
    ],
  },
  {
    id: 'attenuator',
    label: 'Attenuator',
    items: ATTENUATOR_VALUES.map((value) => ({
      kind: 'attenuator' as const,
      label: `${value} dB`,
      text: value,
    })),
    arbitrary: true,
  },
  {
    id: 'coupler',
    label: 'Directional coupler',
    items: [{ kind: 'directional_coupler', label: 'Dir. coupler', text: '' }],
  },
  {
    id: 'filter',
    label: 'Filter',
    items: [
      { kind: 'filter', label: 'Low-pass', text: 'LP' },
      { kind: 'filter', label: 'High-pass', text: 'HP' },
      { kind: 'kl_filter', label: 'K&L', text: 'KL' },
      { kind: 'ir_filter', label: 'IR', text: 'IR' },
      { kind: 'cu_filter', label: 'Copper tape', text: 'Cu' },
    ],
  },
  {
    id: 'extra',
    label: 'Extra',
    items: [
      { kind: 'hybrid', label: 'Hybrid', text: '' },
      { kind: 'iq_mixer', label: 'IQ mixer', text: '' },
      { kind: 'bias_t', label: 'Bias T', text: '' },
      { kind: 'mw_source', label: 'MW source', text: '' },
      { kind: 'dc_source', label: 'dc Source', text: '' },
      { kind: 'spectrum_analyzer', label: 'Spectrum an.', text: 'SA' },
    ],
  },
]

export function Palette() {
  // Amplifiers open first: it is the group with two things in it that people
  // most often confuse, so it is worth showing rather than hiding behind a row.
  const [open, setOpen] = useState<string | null>('amplifier')

  return (
    <aside
      style={{
        width: 214,
        flexShrink: 0,
        borderRight: '1px solid rgba(17,20,24,0.15)',
        background: '#fbfcfd',
        overflowY: 'auto',
        padding: '14px 12px 32px',
      }}
    >
      <h1 style={{ fontSize: 15, margin: '0 0 2px', letterSpacing: '-0.01em' }}>CryoDiagram</h1>
      <p style={{ fontSize: 11, opacity: 0.6, margin: '0 0 14px' }}>Drag onto a wire.</p>

      {GROUPS.map((group) => (
        <GroupBlock
          key={group.id}
          group={group}
          open={open === group.id}
          onToggle={() => setOpen(open === group.id ? null : group.id)}
        />
      ))}

      <p style={{ fontSize: 10.5, opacity: 0.55, marginTop: 18, lineHeight: 1.5 }}>
        Attenuators land on a plate connector. Everything else drops onto the wire
        between plates.
      </p>
    </aside>
  )
}

function GroupBlock({
  group,
  open,
  onToggle,
}: {
  group: Group
  open: boolean
  onToggle: () => void
}) {
  const [custom, setCustom] = useState('')

  return (
    <section style={{ marginBottom: 6 }}>
      <button
        onClick={onToggle}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          font: 'inherit',
          fontSize: 12,
          fontWeight: 600,
          padding: '7px 9px',
          background: open ? '#eef2f7' : 'white',
          border: '1px solid rgba(17,20,24,0.14)',
          borderRadius: 6,
          cursor: 'pointer',
        }}
      >
        {group.label}
        <span style={{ opacity: 0.5, fontSize: 10 }}>{open ? '▾' : '▸'}</span>
      </button>

      {open && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, padding: '6px 0 2px' }}>
          {group.items.map((item) => (
            <Tile key={`${item.kind}-${item.text}-${item.label}`} item={item} />
          ))}

          {group.arbitrary && (
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 5, alignItems: 'center' }}>
              <input
                type="number"
                min={0}
                step="any"
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
                placeholder="dB"
                style={{
                  width: 58,
                  font: 'inherit',
                  fontSize: 11,
                  padding: '5px 6px',
                  border: '1px solid rgba(17,20,24,0.18)',
                  borderRadius: 5,
                }}
              />
              <Tile
                item={{ kind: 'attenuator', label: 'Drag', text: custom || '0' }}
                disabled={custom === ''}
                wide
              />
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function Tile({
  item,
  disabled,
  wide,
}: {
  item: Item
  disabled?: boolean
  wide?: boolean
}) {
  const payload: DragPayload = { kind: item.kind, text: item.text }

  return (
    <button
      draggable={!disabled}
      onDragStart={(event) => {
        event.dataTransfer.setData('application/cryodiagram', JSON.stringify(payload))
        event.dataTransfer.effectAllowed = 'move'
      }}
      title={item.label}
      style={{
        display: 'flex',
        flexDirection: wide ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: wide ? 7 : 2,
        height: wide ? 34 : 60,
        flex: wide ? 1 : undefined,
        padding: '4px 3px',
        background: 'white',
        border: '1px solid rgba(17,20,24,0.14)',
        borderRadius: 6,
        cursor: disabled ? 'not-allowed' : 'grab',
        opacity: disabled ? 0.4 : 1,
        font: 'inherit',
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          height: wide ? 26 : 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <span style={{ transform: `scale(${wide ? 0.5 : 0.6})`, lineHeight: 0, flexShrink: 0 }}>
          <Glyph kind={item.kind} text={item.text || fallbackText(item.kind)} />
        </span>
      </span>
      <span style={{ fontSize: 9, opacity: 0.75, textAlign: 'center', lineHeight: 1.15 }}>
        {item.label}
      </span>
    </button>
  )
}

function fallbackText(kind: ComponentKind): string {
  if (kind === 'spectrum_analyzer') return 'SA'
  return ''
}
