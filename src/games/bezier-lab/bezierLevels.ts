export type BezierLevel = {
  id: number
  title: string
  description: string
  maxNodes: number
  path: string
}

export const bezierLevels: BezierLevel[] = [
  {
    id: 1,
    title: 'Треугольник',
    description:
      'Создай три опорные точки и замкни контур, нажав на первую точку.',
    maxNodes: 3,
    path: 'M 500 80 L 700 420 L 300 420 Z',
  },

  {
    id: 2,
    title: 'Квадрат',
    description:
      'Обведи квадрат, используя четыре опорные точки.',
    maxNodes: 4,
    path: 'M 340 90 L 660 90 L 660 410 L 340 410 Z',
  },

  {
    id: 3,
    title: 'Ромб',
    description:
      'Расставь опорные точки в вершинах ромба.',
    maxNodes: 4,
    path: 'M 500 50 L 720 250 L 500 450 L 280 250 Z',
  },

  {
    id: 4,
    title: 'Звезда',
    description:
      'Повтори контур звезды, сохраняя все внутренние углы.',
    maxNodes: 10,
    path: `
      M 500 40
      L 555 181
      L 700 185
      L 585 280
      L 625 440
      L 500 350
      L 375 440
      L 415 280
      L 300 185
      L 445 181
      Z
    `,
  },

  {
    id: 5,
    title: 'Круг',
    description:
      'Используй управляющие ручки, чтобы создать плавную окружность.',
    maxNodes: 4,
    path: `
      M 500 70
      C 599.4 70 680 150.6 680 250
      C 680 349.4 599.4 430 500 430
      C 400.6 430 320 349.4 320 250
      C 320 150.6 400.6 70 500 70
      Z
    `,
  },
]