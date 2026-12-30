export type Point = { x: number; y: number }
export type Knot = { p: Point; a: Point; b: Point }
export const point = (x: number, y: number) => ({ x, y })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const mirror = (p: Point, q: Point) =>
  point(2 * p.x - q.x, 2 * p.y - q.y)
export const knot = (p: Point): Knot => ({ p, a: p, b: p })

export const groups = [
  ['Лёгкий', 'Простые геометрические формы'],
  ['Средний', 'Плавные линии и изгибы'],
  ['Сложный', 'Предметы с деталями'],
]
// Each shape has its own closed outline in the same 720 × 420 drawing space.
export const shapes = [
  ['Треугольник', 3, 'M360 58 L536 362 L184 362 Z'],
  ['Квадрат', 4, 'M210 60 H510 V360 H210 Z'],
  [
    'Круг',
    4,
    'M360 56 C445 56 514 125 514 210 S445 364 360 364 S206 295 206 210 S275 56 360 56 Z',
  ],
  [
    'Капля',
    3,
    'M360 42 C322 110 236 191 236 254 C236 410 484 410 484 254 C484 191 398 110 360 42 Z',
  ],
  ['Лист', 2, 'M187 350 C208 162 334 70 533 70 C510 253 394 345 187 350 Z'],
  [
    'Облако',
    5,
    'M222 326 C89 326 95 158 211 165 C251 19 451 31 476 177 C599 149 629 326 501 326 L222 326 Z',
  ],
  [
    'Чашка',
    7,
    'M174 98 L490 98 L483 143 C635 109 603 290 443 280 Q419 324 390 337 L273 337 Q190 291 174 98 Z',
  ],
  [
    'Ваза',
    8,
    'M278 48 L442 48 C381 131 423 132 470 199 C511 257 475 324 425 369 L295 369 C245 324 209 257 250 199 C297 132 339 131 278 48 Z',
  ],
  [
    'Груша',
    7,
    'M341 92 Q358 85 355 43 L376 38 Q363 72 370 92 C449 90 399 160 476 224 C577 366 364 389 294 366 C166 332 242 237 272 195 C304 151 289 106 341 92 Z',
  ],
] as const

const xy = (p: Point) => p.x + ' ' + p.y
export function path(nodes: Knot[], closed: boolean) {
  if (!nodes.length) return ''
  let d = 'M' + xy(nodes[0].p)
  for (let i = 1; i < nodes.length + Number(closed); i++) {
    const prev = nodes[i - 1],
      next = nodes[i % nodes.length]
    d += ' C' + xy(prev.b) + ' ' + xy(next.a) + ' ' + xy(next.p)
  }
  return d + (closed ? ' Z' : '')
}

// SVG units keep grading independent of screen resolution and zoom.
const SAMPLES = 720
function sample(el: SVGPathElement): Point[] {
  const length = el.getTotalLength()
  return Array.from({ length: SAMPLES }, (_, i) => {
    const { x, y } = el.getPointAtLength(length * i / SAMPLES)
    return { x, y }
  })
}

// Project onto segments so a different starting point does not cost points.
function errors(points: Point[], outline: Point[]) {
  const segments = outline.map((a, i) => {
    const b = outline[(i + 1) % outline.length]
    const dx = b.x - a.x, dy = b.y - a.y
    return { a, dx, dy, len2: dx * dx + dy * dy || 1 }
  })
  return points.map(p => {
    let best = Infinity
    for (const { a, dx, dy, len2 } of segments) {
      const x = p.x - a.x, y = p.y - a.y
      const t = Math.max(0, Math.min(1, (x * dx + y * dy) / len2))
      best = Math.min(best, (x - t * dx) ** 2 + (y - t * dy) ** 2)
    }
    return Math.sqrt(best)
  })
}

export function evaluate(target: SVGPathElement, user: SVGPathElement, count: number, ideal: number) {
  const a = sample(target), b = sample(user)
  const deviations = [...errors(a, b), ...errors(b, a)].sort((x, y) => y - x)
  const rms = Math.sqrt(deviations.reduce((s, d) => s + d * d, 0) / deviations.length)
  const worst = deviations.slice(0, Math.ceil(deviations.length / 10))
  const local = worst.reduce((sum, d) => sum + d, 0) / worst.length
  const overall = Math.round(3 * Math.max(0, rms - 0.8))
  const peak = Math.round(2 * Math.max(0, local - 1.5))
  const penalty = Math.max(0, count - ideal) * 5
  // Scale the breakdown proportionally when all available points are lost.
  const lost = Math.min(100 - penalty, overall + peak)
  const overallLoss = Math.round(lost * overall / (overall + peak || 1))
  const localLoss = lost - overallLoss
  const score = 100 - lost - penalty
  return { score, penalty, overallLoss, localLoss }
}
