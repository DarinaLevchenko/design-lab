export type Color = { h: number; s: number }
export const modes = [
  {
    title: 'Цветовой тон',
    angles: [0],
    tip: 'Вращай маркер по кругу, пока оттенок не совпадёт с образцом',
  },
  {
    title: 'Насыщенность',
    angles: [0],
    tip: 'Тон зафиксирован. Перемещай маркер от центра к краю, чтобы усилить цвет',
  },
  {
    title: 'Комплементарные',
    angles: [0, 180],
    tip: 'Два противоположных цвета. Вращай пару и меняй расстояние от центра',
  },
  {
    title: 'Аналоговые',
    angles: [0, 30, 60],
    tip: 'Три соседних оттенка с шагом 30°. Подбери тон и насыщенность группы',
  },
  {
    title: 'Триада',
    angles: [0, 120, 240],
    tip: 'Три оттенка через 120°. Вращай треугольник и меняй его размер',
  },
  {
    title: 'Тетрада',
    angles: [0, 60, 180, 240],
    tip: 'Две пары противоположных цветов. Подбери положение и размер прямоугольника',
  },
]
export const wrap = (h: number) => ((h % 360) + 360) % 360
export const clamp = (s: number) => Math.max(0, Math.min(100, s))
export const paint = ({ h, s }: Color, offset = 0) =>
  'hsl(' + wrap(h + offset) + ' ' + s + '% 50%)'
export function task(mode: number) {
  const h = Math.floor(Math.random() * 360),
    s = mode === 0 ? 100 : 30 + Math.floor(Math.random() * 66)
  return {
    goal: { h, s },
    start: {
      h: mode === 1 ? h : wrap(h + 65 + Math.floor(Math.random() * 220)),
      s: mode === 0 ? 100 : mode === 1 ? (s > 56 ? 15 : 95) : 70,
    },
  }
}
// Columns are ordered. All members share one rotation and saturation.
export function grade(goal: Color, pick: Color) {
  const hue = 180 - Math.abs(Math.abs(goal.h - pick.h) - 180)
  const sat = Math.abs(goal.s - pick.s)
  return {
    hue,
    sat,
    score: Math.max(0, 100 - Math.round(Math.hypot(hue * 2, sat * 2))),
  }
}
export const radius = (s: number) => 74 + s * 1.12
export function pos(h: number, r: number) {
  const a = (h * Math.PI) / 180
  return [220 + r * Math.sin(a), 220 - r * Math.cos(a)]
}
