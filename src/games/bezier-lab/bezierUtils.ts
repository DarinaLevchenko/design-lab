import type { AnchorPoint } from './bezierTypes'

export function createPath(
  points: AnchorPoint[],
  closed: boolean
): string {
  if (points.length === 0) return ''

  const first = points[0]

  let path = `M ${first.position.x} ${first.position.y}`

  for (let i = 1; i < points.length; i++) {
    const previous = points[i - 1]
    const current = points[i]

    path += `
      C ${previous.handleOut.x} ${previous.handleOut.y}
        ${current.handleIn.x} ${current.handleIn.y}
        ${current.position.x} ${current.position.y}
    `
  }

  if (closed && points.length >= 3) {
    const last = points[points.length - 1]

    path += `
      C ${last.handleOut.x} ${last.handleOut.y}
        ${first.handleIn.x} ${first.handleIn.y}
        ${first.position.x} ${first.position.y}
      Z
    `
  }

  return path
}