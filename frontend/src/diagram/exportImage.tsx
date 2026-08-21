/**
 * Rendering the diagram to a PNG, and putting it on the clipboard as a link.
 *
 * The SVG is built here rather than scraped from the live DOM: the canvas is a
 * mix of SVG layers, HTML nodes and an <img>, and serialising that faithfully
 * is harder and less predictable than drawing it once more from the model.
 */

import fridgeUrl from '../assets/fridge.png'
import { Glyph } from './Glyph'
import {
  componentXY,
  computeLayout,
  laneX,
  plateY,
  portXY,
  runFor,
  runPath,
  slotXY,
  topPortCount,
} from './geometry'
import {
  FRIDGE_CROP_X0,
  FRIDGE_CROP_X1,
  FRIDGE_OPACITY,
  FRIDGE_SOURCE_HEIGHT,
  FRIDGE_WIDTH,
  CENTER_X,
  GUTTER,
  PLATE_THICKNESS,
  fridgeSlice,
  platesFor,
  samplePort,
} from './layout'
import { BIASED, LANE_COLOR, LANE_LABEL, type DiagramModel } from './model'
import { shareUrl } from './share'
import { STAGES } from './types'

const MARGIN = 40
const SCALE = 2

async function fridgeDataUrl(): Promise<string> {
  const response = await fetch(fridgeUrl)
  const blob = await response.blob()
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob)
  })
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function buildSvg(model: DiagramModel): Promise<{
  svg: string
  width: number
  height: number
}> {
  // Loaded on demand: the server renderer is only needed to export, and
  // bundling it up front cost nearly 200 kB on a page that usually never
  // exports at all.
  const { renderToStaticMarkup } = await import('react-dom/server')

  const layout = computeLayout(model)
  const photo = await fridgeDataUrl()

  // Bounds from the actual content, then centred. Deriving the frame from the
  // plates alone left the sample box, the bias line and the date sticking out
  // or shoved off-centre, depending on the diagram.
  const contentLeft = Math.min(layout.plateX0 - GUTTER, layout.box.x)
  const contentRight = Math.max(
    layout.plateX0 + layout.plateWidth,
    layout.box.x + layout.box.width,
    ...model.components
      .filter((c) => c.on === 'segment' && BIASED.includes(c.kind))
      .map((c) => (componentXY(layout, model, c)?.x ?? 0) + 40),
  )
  const centre = (contentLeft + contentRight) / 2
  const halfSpan = Math.max(contentRight - centre, centre - contentLeft) + MARGIN

  const left = centre - halfSpan
  const top = -78
  const width = halfSpan * 2
  const height = layout.box.y + layout.box.height + MARGIN - top

  const parts: string[] = []

  // backdrop, one slice per band so every flange stays in register
  const fridgeLeft = CENTER_X - FRIDGE_WIDTH / 2
  const cropWidth = FRIDGE_CROP_X1 - FRIDGE_CROP_X0
  const ratio = FRIDGE_WIDTH / cropWidth
  STAGES.forEach((stage, index) => {
    const [srcTop, srcBottom] = fridgeSlice(stage)
    const zoom = layout.heights[index] / (srcBottom - srcTop)
    const bandTop = layout.plateYs[index] - PLATE_THICKNESS / 2
    parts.push(
      `<clipPath id="band${index}"><rect x="${fridgeLeft}" y="${bandTop}" width="${FRIDGE_WIDTH}" height="${layout.heights[index]}"/></clipPath>` +
        `<g clip-path="url(#band${index})" opacity="${FRIDGE_OPACITY}">` +
        `<image href="${photo}" x="${fridgeLeft - FRIDGE_CROP_X0 * ratio}" y="${bandTop - srcTop * zoom}" width="${789 * ratio}" height="${FRIDGE_SOURCE_HEIGHT * zoom}" preserveAspectRatio="none"/>` +
        `</g>`,
    )
  })

  // plates and their labels
  platesFor().forEach((plate, index) => {
    const y = layout.plateYs[index] - PLATE_THICKNESS / 2
    parts.push(
      `<rect x="${layout.plateX0}" y="${y}" width="${layout.plateWidth}" height="${PLATE_THICKNESS}" fill="${plate.finish.face}" stroke="${plate.finish.edge}" stroke-width="0.75" rx="2"/>` +
        `<text x="${layout.plateX0 - 26}" y="${y + 2}" text-anchor="end" font-size="15" font-weight="600" fill="#111418" font-family="sans-serif">${escapeXml(plate.label)}</text>` +
        `<text x="${layout.plateX0 - 26}" y="${y + 21}" text-anchor="end" font-size="13" font-weight="600" fill="#1b4b8f" font-family="sans-serif">${escapeXml(plate.temperature)}</text>`,
    )
  })

  // wire
  model.segments.forEach((segment) => {
    const lane = model.lanes.find((l) => l.id === segment.laneId)
    const run = runFor(layout, model, segment)
    if (!lane || !run) return
    const color = LANE_COLOR[lane.kind]
    const d = runPath(run)
    parts.push(
      segment.material === 'superconducting'
        ? `<path d="${d}" stroke="${color}" stroke-width="4.5" fill="none" stroke-linejoin="round"/><path d="${d}" stroke="white" stroke-width="1.4" fill="none" stroke-linejoin="round"/>`
        : `<path d="${d}" stroke="${color}" stroke-width="2" fill="none" stroke-linejoin="round"/>`,
    )
  })

  // lane headings
  model.lanes.forEach((lane) => {
    parts.push(
      `<text x="${laneX(layout, model, lane.id)}" y="-18" text-anchor="middle" font-size="13" font-weight="600" fill="${LANE_COLOR[lane.kind]}" font-family="sans-serif">${escapeXml(LANE_LABEL[lane.kind])}${lane.index > 1 ? ` ${lane.index}` : ''}</text>`,
    )
  })

  // components
  model.components.forEach((component) => {
    let x: number
    let y: number
    if (component.on === 'plate') {
      x = laneX(layout, model, component.laneId)
      y = plateY(layout, component.stage)
    } else {
      const segment = model.segments.find((s) => s.id === component.segmentId)
      const run = segment ? runFor(layout, model, segment) : null
      if (!run) return
      const at = slotXY(run, component.order)
      x = at.x
      y = at.y
    }
    const markup = renderToStaticMarkup(<Glyph kind={component.kind} text={component.text} />)
    parts.push(`<g transform="translate(${x - 22} ${y - 22})">${markup}</g>`)
  })

  // branches off a line: a pump into a coupler, a chip into a readout
  model.junctions.forEach((junction) => {
    const a = portXY(layout, model, junction.from)
    const b = portXY(layout, model, junction.to)
    if (!a || !b) return
    const midY = (a.y + b.y) / 2
    parts.push(
      `<path d="M${a.x} ${a.y} L${a.x} ${midY} L${b.x} ${midY} L${b.x} ${b.y}" stroke="#555f6b" stroke-width="2" fill="none"/>`,
    )
  })

  // a HEMT's bias line up to room temperature
  model.components.forEach((component) => {
    if (component.on !== 'segment' || !BIASED.includes(component.kind)) return
    const at = portXY(layout, model, {
      type: 'component',
      componentId: component.id,
      port: 0,
    })
    if (!at) return
    const x = at.x + 26
    const topY = plateY(layout, STAGES[0]) - 26
    parts.push(
      `<path d="M${at.x} ${at.y} L${x} ${at.y} L${x} ${topY}" stroke="#555f6b" stroke-width="1.6" fill="none" stroke-dasharray="4 3"/>` +
        `<circle cx="${x}" cy="${topY}" r="3" fill="#555f6b"/>`,
    )
  })

  // sample box and its ports
  const box = layout.box
  parts.push(
    `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="white" stroke="#111418" stroke-width="2.4" rx="3"/>` +
      `<text x="${box.x + box.width / 2}" y="${box.y + box.height / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#111418" font-family="sans-serif">Sample box</text>`,
  )
  const sides: Array<['left' | 'right' | 'top', number, string]> = [
    ['left', model.counts.ro_in, LANE_COLOR.ro_in],
    ['right', model.counts.ro_out, LANE_COLOR.ro_out],
    ['top', topPortCount(model), LANE_COLOR.drive],
  ]
  sides.forEach(([side, count, color]) => {
    for (let i = 0; i < count; i += 1) {
      const at = samplePort(side, i, count, box)
      parts.push(
        `<circle cx="${at.x}" cy="${at.y}" r="5.5" fill="white" stroke="${color}" stroke-width="2"/>`,
      )
    }
  })

  // the date this diagram records
  parts.push(
    `<text x="${contentRight}" y="${top + 30}" text-anchor="end" font-size="13" font-weight="600" fill="#555f6b" font-family="sans-serif">${escapeXml(model.date)}</text>`,
  )

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${width} ${height}">` +
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="white"/>` +
    parts.join('') +
    `</svg>`

  return { svg, width, height }
}

async function rasterise(svg: string, width: number, height: number): Promise<Blob> {
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  const image = new Image()
  await new Promise((resolve, reject) => {
    image.onload = resolve
    image.onerror = reject
    image.src = url
  })
  const canvas = document.createElement('canvas')
  canvas.width = width * SCALE
  canvas.height = height * SCALE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no 2d context')
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png'),
  )
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob)
  })
}

/**
 * Copy the schematic as a picture that links back to itself.
 *
 * Two flavours go on the clipboard: an image for anywhere that only takes
 * pixels, and HTML wrapping that image in a link for anywhere that takes rich
 * text. Paste into a document and the picture is clickable; the link carries
 * the whole diagram, so it opens here ready to edit.
 */
export async function copyDiagram(model: DiagramModel): Promise<'html' | 'image'> {
  const { svg, width, height } = await buildSvg(model)
  const png = await rasterise(svg, width, height)
  const dataUrl = await blobToDataUrl(png)
  const link = await shareUrl(model)

  const html =
    `<a href="${link}"><img src="${dataUrl}" alt="Cryogenic wiring, ${escapeXml(model.date)}" width="${width}"/></a>`

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'image/png': png,
      }),
    ])
    return 'html'
  } catch {
    // Some targets refuse multi-flavour writes; the picture alone still helps.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
    return 'image'
  }
}
