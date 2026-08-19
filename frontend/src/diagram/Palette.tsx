import { PALETTE, type PaletteEntry } from './catalog'
import { Glyph } from './Glyph'

/**
 * Drag source for the canvas. The kind travels on the drag payload; the drop
 * handler resolves it to a stage from where it landed.
 */
export function Palette() {
  const legend = PALETTE.filter((entry) => entry.inLegend)
  const extra = PALETTE.filter((entry) => !entry.inLegend)

  return (
    <aside
      style={{
        width: 200,
        flexShrink: 0,
        borderRight: '1px solid rgba(17,20,24,0.15)',
        background: '#fbfcfd',
        overflowY: 'auto',
        padding: '14px 12px 32px',
      }}
    >
      <h1 style={{ fontSize: 15, margin: '0 0 2px', letterSpacing: '-0.01em' }}>CryoDiagram</h1>
      <p style={{ fontSize: 11, opacity: 0.6, margin: '0 0 16px' }}>Drag onto a stage band.</p>

      <Group title="Legend" entries={legend} />
      <Group title="Not in the legend" entries={extra} />

      <p style={{ fontSize: 10.5, opacity: 0.55, marginTop: 20, lineHeight: 1.5 }}>
        Drop onto a wire to add. Select and press <kbd>Delete</kbd> to remove.
      </p>
    </aside>
  )
}

function Group({ title, entries }: { title: string; entries: PaletteEntry[] }) {
  return (
    <section style={{ marginBottom: 18 }}>
      <h2
        style={{
          fontSize: 10,
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          opacity: 0.5,
          margin: '0 0 8px',
        }}
      >
        {title}
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        {entries.map((entry) => (
          <PaletteItem key={entry.kind} entry={entry} />
        ))}
      </div>
    </section>
  )
}

function PaletteItem({ entry }: { entry: PaletteEntry }) {
  // The sample is far wider than the rest; the preview box is fixed and the
  // glyph scaled to fit it, so every tile is the same size regardless.
  const scale = entry.kind === 'sample' ? 0.42 : 0.62

  return (
    <button
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('application/cryodiagram', entry.kind)
        event.dataTransfer.effectAllowed = 'move'
      }}
      title={entry.label}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 2,
        height: 62,
        padding: '5px 2px',
        background: 'white',
        border: '1px solid rgba(17,20,24,0.14)',
        borderRadius: 6,
        cursor: 'grab',
        font: 'inherit',
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          height: 30,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <span style={{ transform: `scale(${scale})`, lineHeight: 0, flexShrink: 0 }}>
          <Glyph kind={entry.kind} text={entry.short} portCount={entry.defaultPortCount ?? 3} />
        </span>
      </span>
      <span
        style={{
          fontSize: 9,
          opacity: 0.75,
          textAlign: 'center',
          lineHeight: 1.15,
          width: '100%',
          overflow: 'hidden',
        }}
      >
        {entry.label}
      </span>
    </button>
  )
}
