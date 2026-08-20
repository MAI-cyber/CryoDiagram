/** Mirrors backend/cryodiagram/models/diagram.py. Kept in sync by hand for now. */

export const STAGES = ['RT', '50K', '4K', 'Still', 'CP', 'MXC'] as const
export type Stage = (typeof STAGES)[number]

export type ComponentKind =
  | 'attenuator'
  | 'filter'
  | 'mw_source'
  | 'hemt'
  | 'twpa'
  | 'iq_mixer'
  | 'circulator'
  | 'isolator'
  | 'bias_t'
  | 'hybrid'
  | 'dc_source'
  | 'spectrum_analyzer'
  | 'directional_coupler'
  | 'kl_filter'
  | 'cu_filter'
  | 'ir_filter'
  | 'sample'

export type CableMaterial = 'copper' | 'superconducting'

export type LineRole =
  | 'readout_in'
  | 'readout_out'
  | 'pump'
  | 'drive'
  | 'flux'
  | 'dc_bias'
  | 'ground'

export interface StageEntry {
  stage: Stage
  label: string
  typical_temperature: string
  order: number
}

export interface CatalogEntry {
  kind: ComponentKind
  label: string
  glyph: string
  ports: string[]
  variants: string[]
  in_legend: boolean
  ports_adjustable: boolean
  default_port_count: number | null
  note: string | null
}

export interface Library {
  stages: StageEntry[]
  components: CatalogEntry[]
}

/** The values the legend offers, plus the 30 dB seen on Emmy's pump line. */
export const ATTENUATOR_VALUES = ['30', '20', '10', '6', '3'] as const
