/**
 * Component glyphs, drawn against the published legend.
 *
 * Two rules learned from seeing these rendered small: linework and labels do
 * not share the same space, and a symbol that needs a word to be identified is
 * not carrying its own weight. The legend overlaps text with its slopes, which
 * is fine at print size and mush at 44px.
 */

import type { ComponentKind } from './types'

const INK = '#111418'
const BOX = { fill: 'white', stroke: INK, strokeWidth: 1.6 }
const LINE = { stroke: INK, strokeWidth: 1.5, fill: 'none' }
const THIN = { stroke: INK, strokeWidth: 1.2, fill: 'none' }

/** Resistive squiggle, as the legend marks every attenuator. */
function Squiggle({ x }: { x: number }) {
  return <path d={`M${x} 9 l3.5 3.5 l-7 3.5 l7 3.5 l-7 3.5 l7 3.5 l-3.5 3.5`} {...THIN} />
}

export function Glyph({ kind, text }: { kind: ComponentKind; text: string }) {
  switch (kind) {
    // Box, value centred, squiggle down each edge — clear of the number.
    case 'attenuator':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <Squiggle x={7} />
          <Squiggle x={40} />
          {/* Value over unit: "20 dB" on one line does not fit the box, and
              the number is what anyone reads first. */}
          <text
            x={22}
            y={19}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={15}
            fontWeight={700}
            fill={INK}
          >
            {text}
          </text>
          <text
            x={22}
            y={32}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={8.5}
            fontWeight={600}
            fill={INK}
            opacity={0.75}
          >
            dB
          </text>
        </svg>
      )

    // Legend draws the response curve alone — no lettering inside the box.
    case 'filter': {
      const highPass = text.toUpperCase() === 'HP'
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          {highPass ? (
            <path d="M9 34 Q26 34 30 10" {...LINE} />
          ) : (
            <path d="M9 12 Q26 12 30 34" {...LINE} />
          )}
        </svg>
      )
    }

    // Same box, but these are identified by name in the figures, so the label
    // sits above an abbreviated curve rather than across it.
    case 'kl_filter':
    case 'cu_filter':
    case 'ir_filter':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <text
            x={22}
            y={17}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={14}
            fontWeight={700}
            fill={INK}
          >
            {text}
          </text>
          <path d="M9 28 Q22 28 26 37" {...THIN} />
        </svg>
      )

    // A plain gain triangle, as the published figure draws its HEMT.
    case 'hemt':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <path d="M5 39 L22 6 L39 39 Z" {...BOX} />
          <text x={22} y={31} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
            H
          </text>
        </svg>
      )

    // Same triangle with a travelling wave through it — the thing that makes a
    // TWPA a TWPA, and what tells the two amplifiers apart at a glance.
    case 'twpa':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <path d="M5 39 L22 6 L39 39 Z" {...BOX} />
          <path d="M11 30 q3.5 -7 7 0 q3.5 7 7 0 q3.5 -7 7 0" {...THIN} />
          <text x={22} y={37} textAnchor="middle" fontSize={9} fontWeight={700} fill={INK}>
            T
          </text>
        </svg>
      )

    case 'isolator':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <path d="M22 35 L22 12" {...LINE} />
          <path d="M16 19 L22 11 L28 19 Z" fill={INK} />
        </svg>
      )

    // Circle with a closed rotation arrow — the mark that reads as "G" when
    // it is drawn open by hand.
    case 'circulator':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <circle cx={22} cy={22} r={20} {...BOX} />
          <path d="M22 9 A13 13 0 1 1 11 21" {...LINE} />
          <path d="M17 6 L23 9.5 L17 13 Z" fill={INK} />
        </svg>
      )

    case 'directional_coupler':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <path d="M6 14 L38 14" {...LINE} />
          <path d="M6 30 L38 30" {...LINE} />
          <path d="M13 14 Q22 22 31 30" {...THIN} />
        </svg>
      )

    case 'hybrid':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <path d="M22 3 L41 22 L22 41 L3 22 Z" {...BOX} />
          <path d="M13 22 L31 22 M22 13 L22 31" {...THIN} />
        </svg>
      )

    case 'iq_mixer':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <circle cx={22} cy={22} r={20} {...BOX} />
          <path d="M8.5 8.5 L35.5 35.5 M35.5 8.5 L8.5 35.5" {...LINE} />
        </svg>
      )

    // Through line, capacitor on the ac arm, inductor down the dc arm.
    case 'bias_t':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <path d="M5 16 L16 16 M20 16 L39 16" {...LINE} />
          <path d="M16 10 L16 22 M20 10 L20 22" {...LINE} />
          <path d="M28 16 L28 26" {...THIN} />
          <path d="M25 27 q3 -3 6 0 q-3 3 -6 0 M25 32 q3 -3 6 0 q-3 3 -6 0" {...THIN} />
          <path d="M28 36 L28 39" {...THIN} />
        </svg>
      )

    case 'mw_source':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <circle cx={22} cy={22} r={20} {...BOX} />
          <path d="M10 22 q6 -13 12 0 q6 13 12 0" {...LINE} />
        </svg>
      )

    case 'dc_source':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <path d="M4 22 L18 22 M26 22 L40 22" {...THIN} />
          <path d="M18 12 L18 32" {...LINE} strokeWidth={2.2} />
          <path d="M26 17 L26 27" {...LINE} />
        </svg>
      )

    case 'spectrum_analyzer':
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} fill="#eceff2" stroke={INK} strokeWidth={1.6} />
          <text
            x={22}
            y={22}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={13}
            fontWeight={700}
            fill={INK}
          >
            SA
          </text>
        </svg>
      )

    // A plain box, as asked — the chip is a labelled rectangle, not a diagram.
    case 'sample': {
      const width = 120
      const height = 52
      return (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <rect
            x={2}
            y={2}
            width={width - 4}
            height={height - 4}
            fill="white"
            stroke={INK}
            strokeWidth={2.4}
          />
          <text
            x={width / 2}
            y={height / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={13}
            fontWeight={700}
            fill={INK}
          >
            {text || 'DUT'}
          </text>
        </svg>
      )
    }

    default:
      return (
        <svg width={44} height={44} viewBox="0 0 44 44">
          <rect x={1} y={1} width={42} height={42} {...BOX} />
          <text x={22} y={22} textAnchor="middle" dominantBaseline="central" fontSize={11}>
            {text}
          </text>
        </svg>
      )
  }
}
