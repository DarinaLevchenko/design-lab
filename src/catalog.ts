import { lazy } from 'react'
import { Palette, PenTool, Type } from 'lucide-react'
import { levels } from './games/kern-type/levels'
import { modes } from './games/color-lab/colors'
import { shapes } from './games/bezier-lab/geometry'
const Bezier = lazy(() => import('./games/bezier-lab/BezierLab'))
const Color = lazy(() => import('./games/color-lab/ColorLab'))
const Kern = lazy(() => import('./games/kern-type/KernType'))
export const games = [
  {
    id: 'color',
    path: '/games/color-lab',
    title: 'Color Lab',
    tag: 'Цвет',
    icon: Palette,
    app: Color,
    accent: '#63f04c',
    key: 'designlab.color.v1',
    items: modes.map((m) => m.title),
    desc: 'Подбирай оттенки и собирай гармоничные сочетания на цветовом круге',
  },
  {
    id: 'bezier',
    path: '/games/bezier-lab',
    title: 'Bézier Lab',
    tag: 'Векторная графика',
    icon: PenTool,
    app: Bezier,
    accent: '#ff72b1',
    key: 'designlab.bezier.session.v2',
    items: shapes.map((m) => m[0]),
    desc: 'Обводи фигуры пером и учись управлять изгибом кривых Безье',
  },
  {
    id: 'kern',
    path: '/games/kern-type',
    title: 'Kern Type',
    tag: 'Типографика',
    icon: Type,
    app: Kern,
    accent: '#70b8ff',
    key: 'designlab.kern.v1',
    items: levels.map((m) => m.word),
    desc: 'Настраивай интервалы между буквами и развивай чувство ритма',
  },
]
export function stats() {
  return games.map((g) => {
    let b: Record<number, unknown> = {}
    try {
      b = JSON.parse(sessionStorage.getItem(g.key) || '{}') || {}
    } catch {
      b = {}
    }
    const scores = g.items.map((_, i) =>
      typeof b[i] === 'number' ? b[i] : null,
    )
    const n = scores.filter((s) => s !== null && s >= 80).length
    return {
      scores,
      n,
      action:
        n === scores.length
          ? 'Пройти заново'
          : scores.some((s) => s !== null)
            ? 'Продолжить'
            : 'Начать игру',
    }
  })
}
