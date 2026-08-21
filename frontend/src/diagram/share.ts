/**
 * The diagram, encoded into a URL.
 *
 * A copied image is a dead end unless it carries a way back to the thing that
 * made it. The whole model rides in the URL fragment, so the link opens the
 * editor with the diagram already loaded and nothing has to be stored anywhere.
 */

import { lanesFor, type DiagramModel } from './model'

/**
 * Lanes are dropped before encoding — they follow from the counts, so shipping
 * them is shipping the same fact twice. With gzip on top, a full diagram fits
 * in a link short enough to paste.
 */
type Payload = Omit<DiagramModel, 'lanes'>

async function gzip(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function gunzip(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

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

export async function encodeDiagram(model: DiagramModel): Promise<string> {
  const { lanes: _lanes, ...payload } = model
  const json = JSON.stringify(payload satisfies Payload)
  try {
    return `z=${bytesToBase64Url(await gzip(json))}`
  } catch {
    // No CompressionStream: a longer link beats no link.
    return `d=${toBase64Url(json)}`
  }
}

export async function shareUrl(model: DiagramModel): Promise<string> {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#${await encodeDiagram(model)}`
}

/**
 * Read a diagram out of the current URL, or null if there is not one.
 *
 * Anything can be pasted into a fragment, so a bad payload returns null rather
 * than throwing — a broken link should open an empty editor, not a blank page.
 */
export async function diagramFromUrl(): Promise<DiagramModel | null> {
  const match = /^#(z|d)=(.+)$/.exec(window.location.hash)
  if (!match) return null
  try {
    const [, kind, encoded] = match
    const json =
      kind === 'z' ? await gunzip(base64UrlToBytes(encoded)) : fromBase64Url(encoded)
    const payload = JSON.parse(json) as Payload
    if (!payload.counts || !Array.isArray(payload.segments)) return null
    // Lanes are rebuilt rather than trusted, so the ids always match the counts.
    return { ...payload, lanes: lanesFor(payload.counts) }
  } catch {
    return null
  }
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}
