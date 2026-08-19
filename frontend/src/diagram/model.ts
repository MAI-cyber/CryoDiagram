/**
 * A diagram is wires first, components second.
 *
 * A wire runs vertically from plate to plate. A component is never free on the
 * canvas — it occupies a slot on exactly one wire at exactly one stage, and
 * several components can stack in the same slot (the published figure puts
 * 3 dB, 20 dB and a KL filter on one line at MXC). Ordering within a slot is
 * array order, which is also the order signal passes through them.
 */

import type { ComponentKind, LineRole, Stage } from './types'

export interface Wire {
  id: string
  name: string
  role: LineRole
  /** Column index; x is derived from it so wires stay evenly spaced. */
  column: number
  /** Warmest stage the wire reaches. */
  from: Stage
  /** Coldest stage the wire reaches. */
  to: Stage
}

export interface PlacedComponent {
  id: string
  kind: ComponentKind
  wireId: string
  stage: Stage
  text: string
  portCount?: number
}

/**
 * A horizontal run between two wires.
 *
 * The whiteboard does not keep its lines straight — the pump turns into the
 * circulator, and the chip hands its output across to the readout line. A link
 * is that turn: down the source wire, across, and up or down into the target.
 */
export interface Link {
  id: string
  fromWire: string
  toWire: string
  stage: Stage
  /** Slot row the crossing sits at, so it clears the components in that band. */
  order: number
}

export interface DiagramModel {
  name: string
  wires: Wire[]
  components: PlacedComponent[]
  links: Link[]
}

let seq = 0
export const nextComponentId = () => `c${++seq}`

/**
 * Emmy, read off the whiteboard photo.
 *
 * Confident: the three lines and their names, the HEMT and isolator on the
 * output at 4K, the TWPA and circulator at CP, the sample at MXC, and the
 * 20/10 attenuators at 4K and Still.
 *
 * Less confident, worth checking against the board: the CP and MXC attenuator
 * values on both input lines, and whether the pump reaches the circulator
 * through a directional coupler or joins it directly.
 */
export const EMMY: DiagramModel = {
  name: 'Emmy',
  wires: [
    { id: 'ro_in', name: 'RO in', role: 'readout_in', column: 0, from: 'RT', to: 'MXC' },
    { id: 'pump', name: 'Pump', role: 'pump', column: 1, from: 'RT', to: 'CP' },
    { id: 'ro_out', name: 'RO out', role: 'readout_out', column: 2, from: 'RT', to: 'MXC' },
  ],
  components: [
    // readout in — attenuated down the stack
    { id: 'e1', kind: 'attenuator', wireId: 'ro_in', stage: '4K', text: '20' },
    { id: 'e2', kind: 'attenuator', wireId: 'ro_in', stage: 'Still', text: '10' },
    { id: 'e3', kind: 'attenuator', wireId: 'ro_in', stage: 'CP', text: '20' },
    { id: 'e4', kind: 'attenuator', wireId: 'ro_in', stage: 'MXC', text: '20' },

    // pump
    { id: 'e5', kind: 'attenuator', wireId: 'pump', stage: '4K', text: '20' },
    { id: 'e6', kind: 'attenuator', wireId: 'pump', stage: 'Still', text: '10' },
    { id: 'e7', kind: 'attenuator', wireId: 'pump', stage: 'CP', text: '30' },
    { id: 'e8', kind: 'circulator', wireId: 'pump', stage: 'CP', text: '' },

    // readout out — amplified on the way up
    { id: 'e9', kind: 'amplifier', wireId: 'ro_out', stage: '4K', text: 'H' },
    { id: 'e10', kind: 'isolator', wireId: 'ro_out', stage: '4K', text: '' },
    { id: 'e11', kind: 'directional_coupler', wireId: 'ro_out', stage: 'CP', text: '' },
    { id: 'e12', kind: 'amplifier', wireId: 'ro_out', stage: 'CP', text: 'T' },

    // the chip
    { id: 'e13', kind: 'sample', wireId: 'ro_in', stage: 'MXC', text: 'DUT', portCount: 3 },
  ],
  links: [
    // pump joins the output chain through the circulator at CP
    { id: 'k1', fromWire: 'pump', toWire: 'ro_out', stage: 'CP', order: 1 },
    // the chip hands its output across to the readout line
    { id: 'k2', fromWire: 'ro_in', toWire: 'ro_out', stage: 'MXC', order: 1 },
  ],
}
