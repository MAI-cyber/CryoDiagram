/**
 * Component glyphs, drawn to match the published legend.
 *
 * Two of the legend's own glyphs collide — the LP filter and the directional
 * coupler are both a box with a falling curve, separable in print only by
 * context. They are labelled here rather than redrawn, so a diagram stays
 * readable at the scale it is actually viewed at.
 */

import type { ComponentKind } from './types'

const BOX = { fill: 'white', stroke: '#111418', strokeWidth: 1.6 }
const LINE = { stroke: '#111418', strokeWidth: 1.6, fill: 'none' }

function Label({ text, size = 13 }: { text: string; size?: number }) {
  return (
    <text
      x={22}
      y={22}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={size}
      fontWeight={600}
      fill="#111418"
    >
      {text}
    </text>
  )
}

/** The zigzag that marks an attenuator in the legend. */
function Zigzag() {
  return <path d="M6 8 l4 4 l-4 4 l4 4 l-4 4 l4 4 l-4 4" {...LINE} strokeWidth={1.2} />
}

export function Glyph({
  kind,
  text,
  portCount = 3,
}: {
  kind: ComponentKind
  text: string
  portCount?: number
}) {
  switch (kind) {
    case 'attenuator':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <Zigzag />
          <text x={26} y={22} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600}>
            {text}
          </text>
        </svg>
      )

    case 'filter':
    case 'kl_filter':
    case 'cu_filter':
    case 'ir_filter':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          {/* Low-pass slope kept faint and low, so the label stays readable
              over it — the figures overlap the two, which turns to mush at
              the size a palette actually renders. */}
          <path
            d="M7 30 L20 30 Q30 30 34 38"
            stroke="rgba(17,20,24,0.32)"
            strokeWidth={1.3}
            fill="none"
          />
          <text x={22} y={17} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={700}>
            {text}
          </text>
        </svg>
      )

    case 'amplifier':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <path d="M4 40 L22 4 L40 40 Z" {...BOX} />
          {/* One letter, as the published figure labels its amplifiers —
              anything longer overruns the triangle. */}
          <text x={22} y={30} textAnchor="middle" fontSize={15} fontWeight={700}>
            {text.charAt(0)}
          </text>
        </svg>
      )

    case 'isolator':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <path d="M22 34 L22 12 M16 18 L22 11 L28 18" {...LINE} />
        </svg>
      )

    case 'circulator':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <circle cx={22} cy={22} r={20} {...BOX} />
          <path d="M22 10 A12 12 0 1 1 12 16" {...LINE} />
          <path d="M16 8 L22 10 L20 16" {...LINE} />
        </svg>
      )

    case 'directional_coupler':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <path d="M7 28 Q9 38 34 39" stroke="rgba(17,20,24,0.32)" strokeWidth={1.3} fill="none" />
          <text x={22} y={17} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700}>
            DC
          </text>
        </svg>
      )

    case 'hybrid':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <path d="M22 2 L42 22 L22 42 L2 22 Z" {...BOX} />
          <Label text="H" size={13} />
        </svg>
      )

    case 'iq_mixer':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <circle cx={22} cy={22} r={20} {...BOX} />
          <path d="M9 9 L35 35 M35 9 L9 35" {...LINE} />
        </svg>
      )

    case 'bias_t':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <path d="M22 4 L22 22 L38 22" {...LINE} strokeWidth={1.2} />
          <path d="M6 22 q4 -6 8 0 q4 6 8 0" {...LINE} strokeWidth={1.2} />

        </svg>
      )

    case 'mw_source':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <circle cx={22} cy={22} r={20} {...BOX} />
          <path d="M10 22 q6 -12 12 0 q6 12 12 0" {...LINE} />
        </svg>
      )

    case 'dc_source':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={10} width={42} height={24} {...BOX} />
          <path d="M18 15 L18 29 M26 18 L26 26" {...LINE} />
          <path d="M4 22 L18 22 M26 22 L40 22" {...LINE} strokeWidth={1.2} />
        </svg>
      )

    case 'spectrum_analyzer':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} fill="#eceff2" stroke="#111418" strokeWidth={1.6} />
          <Label text="SA" />
        </svg>
      )

    case 'sample': {
      const width = Math.max(90, portCount * 26 + 24)
      const spacing = width / (portCount + 1)
      return (
        <svg width={width} height={56} viewBox={`0 0 ${width} 56`}>
          <rect x={2} y={2} width={width - 4} height={52} fill="white" stroke="#111418" strokeWidth={2.4} />
          <text x={width / 2} y={30} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={600}>
            {text}
          </text>
          {Array.from({ length: portCount }, (_, i) => (
            <circle key={i} cx={spacing * (i + 1)} cy={2} r={3} fill="#111418" />
          ))}
        </svg>
      )
    }

    default:
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <Label text={text} size={11} />
        </svg>
      )
  }
}
