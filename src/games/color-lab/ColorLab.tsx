import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import {
  ArrowRight,
  Check,
  Timer,
  RotateCcw,
  MousePointer2,
  Keyboard,
  Trophy,
} from 'lucide-react'
import { wrap, clamp, modes, paint, task, grade, pos, radius } from './colors'
import type { Color } from './colors'
import './color.css'

const rounds = 5,
  seconds = 30
const key = 'designlab.color.v1'
function load(): Record<number, number> {
  try {
    return JSON.parse(sessionStorage.getItem(key) || '{}') || {}
  } catch {
    return {}
  }
}
function Badge({ mode }: { mode: number }) {
  const angles = modes[mode].angles
  const points = angles.map((a) => pos(a + 24, 148))
  return (
    <svg viewBox="0 0 440 440" width="36" height="36" aria-hidden="true">
      {mode < 2 ? (
        <>
          <circle
            cx="220"
            cy="220"
            r="155"
            strokeWidth="60"
            fill="none"
            stroke="#435361"
          />
          {Array.from({ length: 36 }, (_, i) => {
            const [cx, cy] = pos(10 * i, 155)
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="32"
                fill={paint({
                  h: mode ? 312 : i * 10,
                  s: mode ? Math.round((i / 35) * 100) : 100,
                })}
              />
            )
          })}
        </>
      ) : (
        <>
          <circle
            cx="220"
            cy="220"
            r="155"
            stroke="#667b8c"
            strokeWidth="12"
            fill="none"
          />
          <polygon
            points={points.join(' ')}
            stroke="#b1c1cf"
            strokeWidth="14"
            fill="#ffffff0c"
          />
          {points.map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r="52"
              fill={paint({ h: angles[i] + (mode === 3 ? 170 : 318), s: 82 })}
            />
          ))}
        </>
      )}
    </svg>
  )
}

export default function ColorLab() {
  const [mode, select] = useState(() => {
      const best = load()
      return Math.max(
        0,
        modes.findIndex((_, i) => (best[i] ?? 0) < 80),
      )
    }),
    [best, save] = useState(load)
  function record(value: number) {
    const next = { ...best, [mode]: Math.max(value, best[mode] ?? 0) }
    save(next)
    try {
      sessionStorage.setItem(key, JSON.stringify(next))
      window.dispatchEvent(new Event('progress-change'))
    } catch {
      /* Session storage is optional */
    }
  }
  return (
    <div className="clab">
      <header>
        <div>
          <h1>
            Color <span>Lab</span>
          </h1>
          <p>Подбери цвета на круге и сравни свой результат с образцом</p>
        </div>
        <div className="cl-total">
          <strong>
            Пройдено{' '}
            <span>{modes.filter((_, i) => best[i] >= 80).length} из 6</span>
          </strong>
          <div>
            {modes.map((m, i) => (
              <i key={m.title} className={best[i] >= 80 ? 'ok' : ''} />
            ))}
          </div>
          <small>Для зачёта — в среднем от 80 баллов</small>
        </div>
      </header>
      <nav aria-label="Режимы">
        {modes.map((m, i) => (
          <button
            key={m.title}
            aria-pressed={i === mode}
            onClick={() => select(i)}
          >
            <Badge mode={i} />
            <b>{m.title}</b>
            <small>
              {best[i] === undefined
                ? '5 раундов'
                : 'Рекорд ' + best[i] + ' / 100'}
              {best[i] >= 80 && <Check size={14} />}
            </small>
          </button>
        ))}
      </nav>
      <Game
        key={mode}
        mode={mode}
        record={record}
        advance={() => select(mode + 1)}
      />
    </div>
  )
}
function Game({
  mode,
  record,
  advance,
}: {
  mode: number
  record: (n: number) => void
  advance: () => void
}) {
  const [pair, pairTo] = useState(() => task(mode))
  const { goal } = pair
  const [pick, set] = useState(pair.start),
    [scores, log] = useState<number[]>([])
  const [timed, toggle] = useState(false),
    [left, tick] = useState(seconds),
    [done, finish] = useState(false)
  const [summary, show] = useState(false),
    [started, start] = useState(false)
  const pausedAt = useRef<number | null>(null)
  const deadline = useRef(0),
    pointer = useRef<number | null>(null)
  const { title, angles, tip } = modes[mode]
  const round = scores.length + (done ? 0 : 1)
  const result = grade(goal, pick)
  const points = angles.map((a) => pos(pick.h + a, radius(pick.s)))
  const average = Math.round(scores.reduce((sum, n) => sum + n, 0) / rounds)

  function next(reset = false) {
    const t = task(mode)
    pairTo(t)
    set(t.start)
    start(false)
    finish(false)
    show(false)
    tick(seconds)
    deadline.current = 0
    pointer.current = null
    if (reset) log([])
  }
  function submit() {
    if (done) return
    const values = [...scores, result.score]
    finish(true)
    pointer.current = null
    log(values)
    if (values.length === rounds)
      record(Math.round(values.reduce((sum, n) => sum + n, 0) / rounds))
  }
  useEffect(() => {
    if (!timed || !started || done) return
    const pause = () => { pausedAt.current ??= performance.now() }
    const resume = () => {
      if (pausedAt.current !== null) {
        deadline.current += performance.now() - pausedAt.current
        pausedAt.current = null
      }
    }
    window.addEventListener('lesson-open', pause)
    window.addEventListener('lesson-close', resume)
    const id = window.setInterval(() => {
      if (pausedAt.current !== null) return
      const remaining = Math.max(
        0,
        Math.ceil((deadline.current - performance.now()) / 1000),
      )
      tick(remaining)
      if (!remaining) {
        window.clearInterval(id)
        submit()
      }
    }, 100)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('lesson-open', pause)
      window.removeEventListener('lesson-close', resume)
    }
  })
  function update(now: number, h: number, s: number) {
    if (done) return
    if (!started) {
      deadline.current = now + seconds * 1000
      start(true)
    }
    if (timed && deadline.current <= now) {
      tick(0)
      submit()
      return
    }
    set({
      h: mode === 1 ? goal.h : wrap(Math.round(h)),
      s: mode === 0 ? 100 : clamp(Math.round(s)),
    })
  }
  const offset = useRef(0)
  function point(e: PointerEvent<SVGSVGElement>, initial = false) {
    const box = e.currentTarget.getBoundingClientRect()
    const x = (440 * (e.clientX - box.left)) / box.width - 220,
      y = (440 * (e.clientY - box.top)) / box.height - 220
    const r = Math.hypot(x, y)
    if (initial) {
      if (r < 65 || done || pointer.current !== null || e.button !== 0) return
      pointer.current = e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
      const hit = points.findIndex(
        ([a, b]) => Math.hypot(a - x - 220, b - y - 220) < 16,
      )
      offset.current = angles[hit] ?? 0
      e.currentTarget.focus({ preventScroll: true })
      if (hit >= 0) return
    }
    if (pointer.current !== e.pointerId) return
    const h =
      r < 60 ? pick.h : (Math.atan2(x, -y) * 180) / Math.PI - offset.current
    update(e.timeStamp, h, (r - 74) / 1.12)
  }
  function samples(label: string, c: Color) {
    return (
      <div className="cl-samples">
        <b>{label}</b>
        <div>
          {angles.map((a) => (
            <div key={a} style={{ background: paint(c, a) }} />
          ))}
        </div>
        {done && (
          <small>
            {angles.map((a) => wrap(c.h + a) + '°').join(' · ')} &nbsp; / &nbsp;{' '}
            {c.s}%
          </small>
        )}
      </div>
    )
  }
  return (
    <div className="cl-game">
      <section className="cl-board">
        <div className="cl-bar">
          <strong>
            Раунд {round} <em>/ {rounds}</em>
          </strong>
          <div>
            {Array.from({ length: rounds }, (_, i) => (
              <span key={i} className={i === round - 1 ? 'now' : ''}>
                {scores[i] ?? '–'}
              </span>
            ))}
          </div>
          <button
            type="button"
            disabled={started || done}
            aria-pressed={timed}
            onClick={() => toggle(!timed)}
            title="Включить или выключить до первого движения"
          >
            <Timer size={17} />
            {timed ? left + ' с' : 'Без таймера'}
          </button>
          <button
            type="button"
            aria-label="Начать серию заново"
            title="Начать серию заново"
            onClick={() => next(true)}
          >
            <RotateCcw size={17} />
          </button>
        </div>
        <div className="cl-stage">
          <div className={'cl-wheel mode' + mode}>
            <div
              className="cl-hue"
              style={
                mode === 1
                  ? { background: paint({ h: goal.h, s: 100 }) }
                  : undefined
              }
            />
            <svg
              viewBox="0 0 440 440"
              role="group"
              tabIndex={0}
              aria-label="Цветовой круг. Влево и вправо — тон, вверх и вниз — насыщенность"
              onPointerDown={(e) => point(e, true)}
              onPointerMove={(e) => point(e)}
              onLostPointerCapture={() => {
                pointer.current = null
              }}
              onKeyDown={(e) => {
                if (
                  !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
                    e.key,
                  )
                )
                  return
                e.preventDefault()
                const step = e.shiftKey ? 5 : 1
                update(
                  e.timeStamp,
                  pick.h +
                    (e.key === 'ArrowRight'
                      ? step
                      : e.key === 'ArrowLeft'
                        ? -step
                        : 0),
                  pick.s +
                    (e.key === 'ArrowUp'
                      ? step
                      : e.key === 'ArrowDown'
                        ? -step
                        : 0),
                )
              }}
            >
              {Array.from({ length: 72 }, (_, i) => {
                const [x, y] = pos(i * 5, i % 6 ? 198 : 195),
                  [a, b] = pos(i * 5, 202)
                return (
                  <line
                    key={i}
                    x1={x}
                    y1={y}
                    x2={a}
                    y2={b}
                    stroke={i % 6 ? '#637485' : '#d6e0e9'}
                    strokeWidth={i % 6 ? 1 : 2}
                  />
                )
              })}
              {angles.length > 1 ? (
                <polygon
                  points={points.join(' ')}
                  fill="none"
                  stroke="#172430bb"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
              ) : (
                <line
                  x1="220"
                  y1="220"
                  x2={points[0][0]}
                  y2={points[0][1]}
                  stroke="#162335aa"
                  strokeDasharray="4 4"
                  strokeWidth="2"
                />
              )}
              <circle cx="220" cy="220" r="74" fill="#192530" />
              <text
                x="220"
                y="215"
                textAnchor="middle"
                fill="#fff"
                fontSize="30"
                fontWeight="800"
              >
                {mode === 1 ? pick.s + '%' : pick.h + '°'}
              </text>
              <text
                x="220"
                y="240"
                textAnchor="middle"
                fill="#b9c9d6"
                fontSize="12"
                fontWeight="600"
              >
                {mode === 1
                  ? 'Насыщенность'
                  : mode === 0
                    ? 'Цветовой тон'
                    : 'Насыщ. ' + pick.s + '%'}
              </text>
              {done &&
                angles.map((a) => {
                  const [x, y] = pos(goal.h + a, radius(goal.s))
                  return (
                    <g key={a} transform={'translate(' + x + ',' + y + ')'}>
                      <circle
                        r="16"
                        stroke="#fff"
                        strokeWidth="2"
                        strokeDasharray="3 3"
                        fill="none"
                      />
                      <circle
                        r="14"
                        stroke="#172430"
                        strokeDasharray="3 3"
                        fill="none"
                      />
                    </g>
                  )
                })}
              {points.map(([x, y], i) => (
                <g key={i} transform={'translate(' + x + ',' + y + ')'}>
                  <circle
                    r={i ? 10 : 13}
                    fill={paint(pick, angles[i])}
                    stroke="#152430"
                    strokeWidth="5"
                  />
                  <circle
                    r={i ? 10 : 13}
                    fill="none"
                    stroke="white"
                    strokeWidth="3"
                  />
                  {!i && <circle r="3" fill="#14202c" />}
                </g>
              ))}
            </svg>
          </div>
        </div>
        <footer>
          <span>
            <MousePointer2 /> Перетаскивай маркер
          </span>
          <span>
            <Keyboard /> Стрелки — шаг 1, Shift — шаг 5
          </span>
        </footer>
      </section>
      <aside>
        {summary ? (
          <section className="cl-summary">
            <Trophy size={36} />
            <h2>{average >= 80 ? 'Режим пройден!' : 'Попробуй ещё раз'}</h2>
            <strong>{average} / 100</strong>
            <p>Средний балл за пять раундов</p>
            <button
              className={
                average >= 80 && mode < modes.length - 1
                  ? 'cl-replay'
                  : 'cl-action'
              }
              onClick={() => next(true)}
            >
              Повторить <RotateCcw size={18} />
            </button>
            {average >= 80 && mode < modes.length - 1 ? (
              <button
                className="cl-action cl-advance"
                type="button"
                onClick={advance}
              >
                Перейти к следующему уровню <ArrowRight size={17} />
              </button>
            ) : (
              <p>Другой режим можно выбрать сверху</p>
            )}
          </section>
        ) : (
          <section className="cl-task">
            <h2>{title}</h2>
            <p>{tip}</p>
            {samples('Образец', goal)}
            {samples(angles.length > 1 ? 'Твоя палитра' : 'Твой цвет', pick)}
            {done && (
              <div className="cl-result" role="status">
                <strong>{result.score} / 100</strong>
                {timed && !left ? ' Время вышло' : ''}
                <p>
                  Разница по тону {result.hue}° · По насыщенности {result.sat}{' '}
                  п. п.
                </p>
              </div>
            )}
            <button
              type="button"
              className="cl-action"
              onClick={() =>
                done ? (round === rounds ? show(true) : next()) : submit()
              }
            >
              {done
                ? round === rounds
                  ? 'Итоги серии'
                  : 'Следующий раунд'
                : 'Проверить'}
              {done ? <ArrowRight size={19} /> : <Check size={19} />}
            </button>
          </section>
        )}
        <section className="cl-help">
          <h3>{done ? 'Как читать результат' : 'Как играть'}</h3>
          <p>
            {done
              ? 'Пунктир на круге показывает образец, сплошные маркеры — твой ответ. Чем меньше разница, тем выше балл'
              : mode < 2
                ? 'Добейся совпадения двух образцов и нажми «Проверить»'
                : 'Сравнивай цвета по порядку слева направо. Маркер с точкой соответствует первому цвету'}
          </p>
          {!done && (
            <p>
              {timed
                ? 'Отсчёт начинается с первого изменения. Через 30 секунд ответ засчитается автоматически'
                : 'До первого движения можно включить таймер на 30 секунд'}
            </p>
          )}
        </section>
      </aside>
    </div>
  )
}
