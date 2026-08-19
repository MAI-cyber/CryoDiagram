/**
 * The palette, mirroring backend/cryodiagram/library/catalog.py.
 *
 * Duplicated deliberately: the editor runs from `npm run dev` alone, with no
 * backend process. The backend copy stays the source of truth for anything
 * persisted; this one only has to draw.
 */

import type { ComponentKind } from './types'

export interface PaletteEntry {
  kind: ComponentKind
  label: string
  short: string
  ports: string[]
  variants?: string[]
  inLegend: boolean
  defaultPortCount?: number
}

export const PALETTE: PaletteEntry[] = [
  { kind: 'attenuator', label: 'Attenuator', short: '20', ports: ['in', 'out'], variants: ['20', '10', '6', '3'], inLegend: true },
  { kind: 'filter', label: 'Filter', short: 'LP', ports: ['in', 'out'], variants: ['HP', 'LP'], inLegend: true },
  { kind: 'kl_filter', label: 'K&L low-pass', short: 'KL', ports: ['in', 'out'], inLegend: false },
  { kind: 'cu_filter', label: 'Copper tape', short: 'Cu', ports: ['in', 'out'], inLegend: false },
  { kind: 'ir_filter', label: 'IR filter', short: 'IR', ports: ['in', 'out'], inLegend: false },
  { kind: 'amplifier', label: 'Amplifier', short: 'HEMT', ports: ['in', 'out'], variants: ['HEMT', 'TWPA'], inLegend: true },
  { kind: 'isolator', label: 'Isolator', short: '↑', ports: ['in', 'out'], inLegend: true },
  { kind: 'circulator', label: 'Circulator', short: '↻', ports: ['in', 'out', 'terminated'], inLegend: true },
  { kind: 'directional_coupler', label: 'Dir. coupler', short: 'DC', ports: ['in', 'out', 'coupled'], inLegend: true },
  { kind: 'hybrid', label: 'Hybrid', short: 'H', ports: ['in1', 'in2', 'out1', 'out2'], inLegend: true },
  { kind: 'iq_mixer', label: 'IQ mixer', short: '⊗', ports: ['lo', 'rf', 'i', 'q'], inLegend: true },
  { kind: 'bias_t', label: 'Bias T', short: 'T', ports: ['ac', 'out', 'dc'], inLegend: true },
  { kind: 'mw_source', label: 'MW source', short: '∿', ports: ['out'], inLegend: true },
  { kind: 'dc_source', label: 'dc Source', short: '⎓', ports: ['out'], inLegend: true },
  { kind: 'spectrum_analyzer', label: 'Spectrum an.', short: 'SA', ports: ['in'], inLegend: true },
  { kind: 'sample', label: 'Sample', short: 'DUT', ports: [], inLegend: false, defaultPortCount: 3 },
]

export const PALETTE_BY_KIND = new Map(PALETTE.map((entry) => [entry.kind, entry]))
