import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  MousePointer2,
  RotateCcw,
  Undo2,
  Trophy,
  MoveHorizontal,
} from 'lucide-react'
import { levels } from './levels'
import './kern.css'

const pass = 80
const storage = 'designlab.kern.v1'
const groups = [
  ['Лёгкий', 'Прописные буквы'],
  ['Средний', 'Сложные сочетания'],
  ['Сложный', 'Строчные буквы и тонкие сдвиги'],
]
function load(): Record<number, number> {
  try {
    const data = JSON.parse(sessionStorage.getItem(storage) || '{}')
    const result: Record<number, number> = {}
    for (let i = 0; i < levels.length; i++) {
      if (!Number.isInteger(data[i]) || data[i] < 0 || data[i] > 100) break
      result[i] = data[i]
      if (data[i] < pass) break
    }
    return result
  } catch {
    return {}
  }
}
export default function KernType() {
  const [best, save] = useState(load)
  const passed = levels.filter((_, i) => best[i] >= pass).length
  const [index, open] = useState(() => (passed === levels.length ? 0 : passed))
  useEffect(() => {
    try {
      sessionStorage.setItem(storage, JSON.stringify(best))
      window.dispatchEvent(new Event('progress-change'))
    } catch {
      /* scores stay in memory */
    }
  }, [best])
  return (
    <div className="kt">
      <header>
        <div>
          <h1>
            Kern <span>Type</span>
          </h1>
          <p>Настрой расстояния между буквами, чтобы слово читалось ровно</p>
        </div>
        <div className="kt-progress" role="status">
          <strong>
            Пройдено{' '}
            <span>
              {passed} из {levels.length}
            </span>
          </strong>
          <div>
            {levels.map(({ word }, n) => (
              <i key={word} className={n < passed ? 'kt-ok' : ''} />
            ))}
          </div>
          <small>Для зачёта — от {pass} баллов</small>
        </div>
      </header>
      <nav aria-label="Уровни">
        {groups.map(([name, desc], g) => (
          <section key={name}>
            <h2>{name}</h2>
            <p>{desc}</p>
            <div>
              {levels
                .slice(3 * g, 3 * g + 3)
                .map(({ word, family, weight }, j) => {
                  const n = 3 * g + j,
                    locked = n > passed
                  return (
                    <button
                      key={word}
                      disabled={locked}
                      aria-pressed={index === n}
                      onClick={() => open(n)}
                    >
                      {locked ? (
                        <Lock size={13} />
                      ) : n < passed ? (
                        <Check size={16} aria-label="Пройдено" />
                      ) : null}
                      <span
                        style={{
                          fontFamily: 'KT ' + family,
                          fontWeight: weight,
                        }}
                      >
                        {word}
                      </span>
                      <small>
                        {locked
                          ? 'Закрыто'
                          : best[n] === undefined
                            ? 'Начать'
                            : best[n] + ' / 100'}
                      </small>
                    </button>
                  )
                })}
            </div>
          </section>
        ))}
      </nav>
      <Exercise
        key={index}
        index={index}
        record={(score) =>
          save((b) => ({ ...b, [index]: Math.max(b[index] ?? 0, score) }))
        }
        next={() => open((index + 1) % levels.length)}
      />
    </div>
  )
}

function Exercise({
  index,
  record,
  next,
}: {
  index: number
  record: (n: number) => void
  next: () => void
}) {
  const { word, family, weight, widths, positions, offset, top, bottom } =
    levels[index]
  const alphabet = Array.from(word),
    last = alphabet.length - 1
  const [changes, set] = useState(offset)
  const [history, push] = useState<number[][]>([])
  const [selected, select] = useState(1)
  const [checked, check] = useState(false),
    [overlay, show] = useState(false)
  const drag = useRef<{
    id: number
    start: number
    before: number[]
    k: number
  } | null>(null)
  const field = useRef<SVGSVGElement>(null)
  const total = positions[last] + widths[last],
    height = Math.max(1550, total * 0.46),
    baseline = (height - top - bottom) / 2
  const mean = Math.sqrt(
    changes.reduce((sum, c) => sum + c * c, 0) / (last - 1),
  )
  const peak = Math.max(...changes.map(Math.abs))
  const score = Math.max(
    0,
    100 -
      Math.round(Math.max(0, mean - 2) * 1.5 + Math.max(0, peak - 4) * 0.55),
  )
  const errors = changes
    .map((c, i) => ({ c, i }))
    .slice(1, last)
    .sort((a, b) => Math.abs(b.c) - Math.abs(a.c))
  function edit() {
    check(false)
    show(false)
  }
  function saveStep(value: number[]) {
    push((h) => [...h.slice(-99), value])
  }
  function adjust(k: number, value: number, base = changes) {
    const origin = positions[k]
    const lo = Math.max(
      -155,
      positions[k - 1] + base[k - 1] + widths[k - 1] * 0.77 - origin,
    )
    const hi = Math.min(
      155,
      positions[k + 1] + base[k + 1] - widths[k] * 0.77 - origin,
    )
    const dx = Math.round(Math.max(lo, Math.min(hi, value)))
    if (dx === changes[k]) return
    if (!drag.current) saveStep(changes)
    set(base.map((v, i) => (i === k ? dx : v)))
    edit()
  }
  function local(e: PointerEvent<SVGSVGElement>) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    ).x
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || drag.current) return
    const x = local(e)
    const k = positions.findIndex(
      (v, i) =>
        i > 0 &&
        i < last &&
        x >=
          (v + changes[i] + positions[i - 1] + changes[i - 1] + widths[i - 1]) /
            2 &&
        x <
          (v + changes[i] + widths[i] + positions[i + 1] + changes[i + 1]) / 2,
    )
    if (k < 1) return
    select(k)
    field.current?.focus({ preventScroll: true })
    drag.current = { id: e.pointerId, start: x, before: changes, k }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    adjust(d.k, d.before[d.k] + local(e) - d.start, d.before)
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    if (d.before[d.k] !== changes[d.k]) saveStep(d.before)
    drag.current = null
  }
  function undo() {
    if (!history.length) return
    set(history[history.length - 1])
    push(history.slice(0, -1))
    edit()
  }
  function reset() {
    set(offset)
    select(1)
    push([])
    edit()
  }
  function submit() {
    check(true)
    show(true)
    record(score)
  }
  function step(n: number) {
    adjust(selected, changes[selected] + n)
  }
  const chosen = positions[selected] + changes[selected] + widths[selected] / 2
  const fixed = (i: number) => i === 0 || i === last
  return (
    <div className="kt-layout">
      <section className="kt-board">
        <div className="kt-tools">
          <strong>
            <MousePointer2 />
            Выбор
          </strong>
          <button disabled={!history.length} onClick={undo}>
            <Undo2 />
            Отменить
          </button>
          <button onClick={reset}>
            <RotateCcw />
            Заново
          </button>
          <button className="kt-primary" onClick={submit} disabled={checked}>
            <Check />
            {checked ? 'Проверено' : 'Проверить'}
          </button>
        </div>
        <div className="kt-stage">
          <div className="kt-meta">
            <b>
              {family} · {weight === 700 ? 'Bold' : 'Regular'}
            </b>
            <span>{/[А-Яа-я]/.test(word) ? 'Кириллица' : 'Латиница'}</span>
          </div>
          <svg
            ref={field}
            viewBox={[-240, 0, total + 480, height].join(' ')}
            className="kt-field"
            tabIndex={0}
            role="group"
            aria-label={
              'Слово ' +
              word +
              '. Выбрана буква ' +
              alphabet[selected] +
              '. Стрелки вправо и влево меняют положение, вверх и вниз выбирают букву'
            }
            onPointerDown={down}
            onPointerMove={move}
            onLostPointerCapture={release}
            onKeyDown={(e) => {
              if (drag.current) return
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault()
                step((e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1))
              }
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault()
                select(
                  Math.max(
                    1,
                    Math.min(
                      last - 1,
                      selected + (e.key === 'ArrowUp' ? -1 : 1),
                    ),
                  ),
                )
              }
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault()
                undo()
              }
            }}
          >
            {[baseline + top, baseline].map((y) => (
              <line
                key={y}
                x1={-240}
                x2={total + 240}
                y1={y}
                y2={y}
                stroke="#68839a"
                strokeOpacity=".65"
                strokeDasharray="5 6"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <rect
              x={chosen - widths[selected] * 0.52}
              width={widths[selected] * 1.04}
              y={baseline + top - 65}
              height={bottom - top + 130}
              fill="#288dff18"
              rx="38"
            />
            <g
              style={{
                fontFamily: 'KT ' + family,
                fontWeight: weight,
                fontSize: '1000px',
              }}
            >
              {alphabet.map((letter, i) => (
                <text
                  key={i}
                  x={positions[i] + changes[i]}
                  y={baseline}
                  fill={
                    fixed(i)
                      ? '#95aabe'
                      : i === selected
                        ? '#57aaff'
                        : '#f5f6f7'
                  }
                >
                  {letter}
                </text>
              ))}
              {overlay &&
                alphabet.map((letter, i) =>
                  fixed(i) ? null : (
                    <text
                      key={i}
                      x={positions[i]}
                      y={baseline}
                      fill="none"
                      stroke="#fa71ac"
                      strokeWidth="1.7"
                      vectorEffect="non-scaling-stroke"
                    >
                      {letter}
                    </text>
                  ),
                )}
            </g>
            <path
              d={
                'M ' +
                (chosen - 42) +
                ' ' +
                (baseline + bottom + 150) +
                ' l 42 -48 42 48 Z'
              }
              fill="#57aaff"
            />
          </svg>
          <div className="kt-legend">
            <span>
              <Lock />
              Крайние закреплены
            </span>
            <span>
              {overlay ? 'Розовый контур — эталон' : 'Синяя буква выбрана'}
            </span>
          </div>
        </div>
        <div className="kt-controls">
          <div>
            {alphabet.map((a, i) => (
              <button
                key={i}
                aria-label={a + ' · позиция ' + (i + 1)}
                aria-pressed={selected === i}
                disabled={fixed(i)}
                onClick={() => {
                  select(i)
                  field.current?.focus({ preventScroll: true })
                }}
              >
                {a}
              </button>
            ))}
          </div>
          <div>
            <button aria-label="Сдвинуть влево" onClick={() => step(-1)}>
              <ArrowLeft />
            </button>
            <span>Шаг 1</span>
            <button aria-label="Сдвинуть вправо" onClick={() => step(1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </section>
      <aside>
        <section className="kt-task">
          <div>
            <h2>{checked ? 'Результат' : 'Задание ' + (index + 1) + ' / 9'}</h2>
            <small>{groups[Math.floor(index / 3)][0]}</small>
          </div>
          {checked ? (
            <div className="kt-result" role="status">
              <strong>{score} / 100</strong>
              <b>{score >= pass ? 'Уровень пройден' : 'Попробуй ещё раз'}</b>
              <p>
                {peak <= 2
                  ? 'Положение букв совпадает с эталоном с точностью до двух единиц'
                  : 'Сдвинь буквы по стрелкам. Числа показывают сдвиг в тысячных долях кегля'}
              </p>
              <div>
                {errors.map(({ c, i }) => (
                  <button
                    key={i}
                    onClick={() => {
                      select(i)
                      field.current?.focus({ preventScroll: true })
                    }}
                  >
                    {alphabet[i]}{' '}
                    {c === 0 ? '✓' : (c > 0 ? '← ' : '→ ') + Math.abs(c)}
                  </button>
                ))}
              </div>
              <button onClick={() => show(!overlay)}>
                {overlay ? <EyeOff /> : <Eye />}
                {overlay ? 'Скрыть эталон' : 'Показать эталон'}
              </button>
              {score >= pass ? (
                <button className="kt-primary" onClick={next}>
                  {index === levels.length - 1
                    ? 'К первому уровню'
                    : 'Следующий уровень'}
                  <ChevronRight />
                </button>
              ) : (
                <button className="kt-primary" onClick={edit}>
                  Продолжить правку
                </button>
              )}
            </div>
          ) : (
            <>
              <p>
                Передвигай внутренние буквы. Сравнивай пустое пространство между
                соседними парами, чтобы найти ровный ритм
              </p>
              <div className="kt-stats">
                <div>
                  <MoveHorizontal />
                  Подвижных<b>{last - 1}</b>букв
                </div>
                <div>
                  <Trophy />
                  Максимум<b>100</b>баллов
                </div>
              </div>
            </>
          )}
        </section>
        <section className="kt-help">
          <h2>
            <BookOpen />
            Как играть
          </h2>
          <p>
            <b>Кликни и потяни</b> букву по горизонтали или выбери её под словом
          </p>
          <p>
            <kbd>←</kbd> <kbd>→</kbd> точный сдвиг, с <kbd>Shift</kbd> шаг в 10
            раз больше
          </p>
          <p>
            <kbd>↑</kbd> <kbd>↓</kbd> выбор соседней буквы
          </p>
          <p>Эталон — встроенный кернинг гарнитуры {family}</p>
        </section>
      </aside>
    </div>
  )
}
