/**
 * The diagram, encoded into a URL.
 *
 * A copied image is a dead end unless it carries a way back to the thing that
 * made it. The whole model rides in the URL fragment, so the link opens the
 * editor with the diagram already loaded and nothing has to be stored anywhere.
 */

import type { DiagramModel } from './model'

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeDiagram(model: DiagramModel): string {
  return toBase64Url(JSON.stringify(model))
}

export function shareUrl(model: DiagramModel): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#d=${encodeDiagram(model)}`
}

/**
 * Read a diagram out of the current URL, or null if there is not one.
 *
 * Anything can be pasted into a fragment, so a bad payload returns null rather
 * than throwing — a broken link should open an empty editor, not a blank page.
 */
export function diagramFromUrl(): DiagramModel | null {
  const hash = window.location.hash
  const match = /^#d=(.+)$/.exec(hash)
  if (!match) return null
  try {
    const model = JSON.parse(fromBase64Url(match[1])) as DiagramModel
    if (!Array.isArray(model.lanes) || !Array.isArray(model.segments)) return null
    return model
  } catch {
    return null
  }
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}
