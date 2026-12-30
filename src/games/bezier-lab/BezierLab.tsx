import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import {
  Lock,
  PenTool,
  MousePointer2,
  Trash2,
  Undo2,
  RotateCcw,
  Lightbulb,
  Check,
  BookOpen,
  ArrowRight,
  Trophy,
  Spline,
  Info,
} from 'lucide-react'
import {
  distance,
  evaluate,
  groups,
  knot,
  mirror,
  path,
  point,
  shapes,
} from './geometry'
import type { Knot, Point } from './geometry'
import './lab.css'

type Drawing = { nodes: Knot[]; closed: boolean }
type Drag = {
  id: number
  index: number
  key: keyof Knot
  origin: Point
  base: Knot
  fresh: boolean
}
const empty: Drawing = { nodes: [], closed: false }
const tools = [
  ['Перо', PenTool],
  ['Выбор', MousePointer2],
  ['Удаление', Trash2],
] as const

const PASS = 80
const STORAGE = 'designlab.bezier.session.v2'
function readProgress(): Record<number, number> {
  try {
    const data = JSON.parse(sessionStorage.getItem(STORAGE) || '{}')
    return Object.fromEntries(
      Object.entries(data).filter(
        ([id, value]) =>
          Number.isInteger(+id) &&
          +id >= 0 &&
          +id < shapes.length &&
          typeof value === 'number' &&
          value >= 0 &&
          value <= 100,
      ),
    ) as Record<number, number>
  } catch {
    return {}
  }
}

export default function BezierLab() {
  const [level, setLevel] = useState(() => {
    const best = readProgress()
    return Math.max(
      0,
      shapes.findIndex((_, i) => (best[i] ?? 0) < PASS),
    )
  })
  const [best, setBest] = useState(readProgress)
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE, JSON.stringify(best))
      window.dispatchEvent(new Event('progress-change'))
    } catch {
      /* Continue in memory if storage is unavailable. */
    }
  }, [best])
  const firstIncomplete = shapes.findIndex((_, n) => !(best[n] >= PASS))
  const passed = firstIncomplete < 0 ? shapes.length : firstIncomplete
  function goTo(n: number) {
    if (n >= 0 && n < shapes.length && n <= passed) setLevel(n)
  }
  return (
    <div className="bz">
      <header>
        <div>
          <h1>
            Bézier <span>Lab</span>
          </h1>
          <p>
            Обведи фигуру пером — чем точнее контур и меньше лишних узлов, тем
            выше балл
          </p>
        </div>
        <div className="bz-progress" role="status">
          <strong>
            Пройдено{' '}
            <span>
              {passed} из {shapes.length}
            </span>
          </strong>
          <div aria-hidden="true">
            {shapes.map(([title], i) => (
              <span key={title} className={i < passed ? 'filled' : ''} />
            ))}
          </div>
          <small>Для зачёта — от {PASS} баллов</small>
        </div>
      </header>
      <div className="bz-levels">
        {groups.map(([name, desc], g) => (
          <section key={name} data-group={g}>
            <h2>{name}</h2>
            <p>{desc}</p>
            <div>
              {shapes.slice(g * 3, g * 3 + 3).map(([label, , d], j) => {
                const n = g * 3 + j
                const locked = n > passed
                const reason = locked
                  ? 'Сначала пройди уровень «' + shapes[passed][0] + '»'
                  : undefined
                return (
                  <button
                    key={label}
                    aria-pressed={level === n}
                    disabled={locked}
                    title={reason}
                    onClick={() => goTo(n)}
                  >
                    {locked && (
                      <span className="bz-lock" role="img" aria-label={reason}>
                        <Lock />
                      </span>
                    )}
                    {n < passed && (
                      <span
                        className="bz-pass"
                        role="img"
                        aria-label="Пройдено"
                      >
                        <Check strokeWidth={3} />
                      </span>
                    )}
                    <svg viewBox="130 25 460 370" aria-hidden="true">
                      <path
                        d={d}
                        fill="currentColor"
                        fillOpacity=".1"
                        stroke="currentColor"
                        strokeWidth="15"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <strong>{label}</strong>
                    <small>
                      {locked
                        ? 'Закрыто'
                        : best[n] === undefined
                          ? '—'
                          : best[n] + ' / 100'}
                    </small>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
      <Editor
        key={level}
        level={level}
        save={(score) =>
          setBest((prev) => ({
            ...prev,
            [level]: Math.max(prev[level] ?? 0, score),
          }))
        }
        next={() => goTo((level + 1) % shapes.length)}
      />
    </div>
  )
}

function Editor({
  level,
  save,
  next,
}: {
  level: number
  save: (n: number) => void
  next: () => void
}) {
  const [name, ideal, d] = shapes[level],
    group = Math.floor(level / 3),
    limit = level < 2 ? ideal : ideal + 2
  const [tool, choose] = useState(0)
  const [narrow, setNarrow] = useState(
    () => matchMedia('(max-width: 640px)').matches,
  )
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const media = matchMedia('(max-width: 640px)')
    const update = () => setNarrow(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  // Меняем только область просмотра. Координаты эталона и расчёт баллов прежние.
  const compact = narrow && !wide
  const side = compact ? 20 : 240
  const marker = narrow ? (compact ? 12 : 17) : 8.33
  const [drawing, set] = useState(empty)
  const closing = useRef<{ id: number; origin: Point } | null>(null)
  const [closingNode, setClosingNode] = useState<Knot | null>(null)
  const closed = drawing.closed
  const nodes = closingNode
    ? [closingNode, ...drawing.nodes.slice(1)]
    : drawing.nodes
  const [hover, setHover] = useState<Point | null>(null)
  function previewSegment() {
    if (closingNode) return path([nodes[nodes.length - 1], closingNode], false)
    if (!hover || tool !== 0 || closed || nodes.length === 0) return ''
    const hit = nodes.findIndex((n) => distance(n.p, hover) < 21.67)
    const last = nodes[nodes.length - 1]
    if (hit === 0 && nodes.length >= 2) return path([last, nodes[0]], false)
    if (hit >= 0 || nodes.length >= limit) return ''
    return path([last, knot(hover)], false)
  }
  const preview = previewSegment()
  const [history, remember] = useState<Drawing[]>([])
  const [hint, hints] = useState(0)
  const [result, report] = useState<ReturnType<typeof evaluate> | null>(null)
  const drag = useRef<Drag | null>(null)
  const target = useRef<SVGPathElement>(null),
    user = useRef<SVGPathElement>(null)
  function change(value: Drawing) {
    remember((h) => [...h.slice(-79), drawing])
    set(value)
    report(null)
  }
  function undo() {
    if (!history.length) return
    drag.current = null
    if (!history[history.length - 1].closed) choose(0)
    set(history[history.length - 1])
    remember(history.slice(0, -1))
    report(null)
  }
  function reset() {
    drag.current = null
    change(empty)
    choose(0)
    hints(0)
  }
  function coords(e: PointerEvent<SVGSVGElement>) {
    const pos = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    )
    const inset = Math.ceil(marker + 3)
    return point(
      Math.max(-side + inset, Math.min(720 + side - inset, pos.x)),
      Math.max(-140 + inset, Math.min(560 - inset, pos.y)),
    )
  }
  // Preview only the incoming handle, preserving the first drawn segment.
  function firstNodeAt(e: PointerEvent<SVGSVGElement>) {
    const first = drawing.nodes[0]
    const handle = coords(e)
    return closing.current && distance(handle, closing.current.origin) > 5
      ? { ...first, a: handle }
      : first
  }
  function finish(e: PointerEvent<SVGSVGElement>) {
    if (closing.current?.id === e.pointerId) {
      const first = firstNodeAt(e)
      closing.current = null
      setClosingNode(null)
      change({ nodes: [first, ...drawing.nodes.slice(1)], closed: true })
      choose(1)
    }
    if (drag.current?.id === e.pointerId) drag.current = null
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (closing.current?.id === e.pointerId) {
      closing.current = null
      setClosingNode(null)
    }
    if (drag.current?.id === e.pointerId) drag.current = null
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || closing.current || drag.current) return
    setHover(null)
    const p = coords(e)
    const scale = e.currentTarget.getScreenCTM()!.a
    const radius =
      e.pointerType === 'touch' ? Math.max(21.67, 14 / scale) : 21.67
    let index = -1
    let bestDistance = radius
    nodes.forEach((node, i) => {
      const d = distance(node.p, p)
      if (d < bestDistance) {
        bestDistance = d
        index = i
      }
    })
    let key: keyof Knot = 'p'
    if (tool === 2) {
      if (index >= 0)
        change({ nodes: nodes.filter((_, i) => i !== index), closed: false })
      return
    }
    if (tool === 0) {
      if (closed) return
      if (index === 0 && nodes.length >= 2) {
        closing.current = { id: e.pointerId, origin: p }
        setClosingNode(nodes[0])
        e.currentTarget.setPointerCapture(e.pointerId)
        return
      }
      // Collapse only the outgoing handle. The incoming curve is unchanged.
      if (index >= 0 && index === nodes.length - 1) {
        const last = nodes[index]
        if (distance(last.b, last.p) > 0) {
          change({
            nodes: [...nodes.slice(0, -1), { ...last, b: last.p }],
            closed: false,
          })
        }
        return
      }
      if (index >= 0 || nodes.length >= limit) return
      index = nodes.length
      change({ nodes: [...nodes, knot(p)], closed: false })
    } else {
      if (index < 0 || e.pointerType === 'touch') {
        if (index < 0 && e.pointerType !== 'touch') bestDistance = 18.33
        nodes.forEach((node, i) => {
          for (const handle of ['a', 'b'] as const) {
            const delta = distance(node[handle], p)
            if (distance(node[handle], node.p) > 0 && delta < bestDistance) {
              bestDistance = delta
              index = i
              key = handle
            }
          }
        })
      }
      if (index < 0) return
      if (key === 'p' && e.altKey) key = e.shiftKey ? 'a' : 'b'
      change(drawing)
    }
    drag.current = {
      id: e.pointerId,
      index,
      key,
      origin: p,
      base: nodes[index] ?? knot(p),
      fresh: tool === 0,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const t = drag.current
    if (!t || t.id !== e.pointerId) return
    const p = coords(e),
      base = t.base
    const shift = (q: Point) =>
      point(q.x + p.x - t.origin.x, q.y + p.y - t.origin.y)
    const n = { ...base }
    if (t.fresh) {
      if (distance(p, base.p) > 5) {
        n.b = p
        n.a = mirror(n.p, p)
      }
    } else if (t.key === 'p') {
      n.p = shift(base.p)
      n.a = shift(base.a)
      n.b = shift(base.b)
    } else {
      n[t.key] = p
      if (!e.altKey) n[t.key === 'a' ? 'b' : 'a'] = mirror(n.p, p)
    }
    // Shorten the opposite tangent at the edge without changing its angle.
    function fit(q: Point) {
      // Границы документа не зависят от масштаба просмотра.
      const dx = q.x - n.p.x,
        dy = q.y - n.p.y
      const k = Math.min(
        1,
        dx ? ((dx > 0 ? 948 : -228) - n.p.x) / dx : 1,
        dy ? ((dy > 0 ? 548 : -128) - n.p.y) / dy : 1,
      )
      return point(n.p.x + dx * k, n.p.y + dy * k)
    }
    n.a = fit(n.a)
    n.b = fit(n.b)
    set((prev) => ({
      ...prev,
      nodes: prev.nodes.map((v, i) => (i === t.index ? n : v)),
    }))
  }
  function check() {
    if (!closed || !target.current || !user.current) return
    const r = evaluate(target.current, user.current, nodes.length, ideal)
    report(r)
    save(r.score)
  }
  const status = closingNode
    ? 'Потяни ручку к нужному изгибу и отпусти, чтобы замкнуть контур'
    : tool === 2
      ? 'Нажми на узел, чтобы удалить его — контур снова откроется'
      : tool === 1
        ? 'Перетаскивай узлы и ручки — Alt позволяет менять одну ручку'
        : closed
          ? 'Контур замкнут — нажми «Проверить» или выбери инструмент «Выбор»'
          : nodes.length === limit
            ? 'Лимит узлов — нажми на первую точку и потяни для изгиба'
            : nodes.length
              ? 'Для замыкания нажми на первый узел — потяни его, чтобы изогнуть последний участок'
              : 'Поставь первую точку на контуре — зажми и потяни, чтобы создать изгиб'
  const tips =
    level < 2
      ? [
          'Начни с любого угла',
          'Ставь точки кликами без перетаскивания',
          'После последнего угла нажми на первый узел',
        ]
      : level === 2
        ? [
            'Начни в верхней точке круга',
            'Расположи узлы сверху, справа, снизу и слева',
            'Вытяни ручки по касательной примерно на половину радиуса',
          ]
        : [
            'Начни с острого угла или крайней точки',
            'Вытягивай ручки вдоль касательной к контуру',
            'Для угла выбери «Выбор» и удерживай Alt при движении ручки',
          ]
  return (
    <div className="bz-layout" data-group={group}>
      <section className="bz-board">
        <div className="bz-tools">
          <div>
            {tools.map(([label, Icon], i) => (
              <button
                key={i}
                aria-pressed={tool === i}
                onClick={() => choose(i)}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={undo}
            disabled={!history.length}
            title="Отменить"
            aria-label="Отменить"
          >
            <Undo2 /> Отменить
          </button>
          <button
            onClick={reset}
            disabled={!nodes.length && !hint}
            title="Заново"
            aria-label="Заново"
          >
            <RotateCcw /> Заново
          </button>
          {narrow && (
            <button className="bz-zoom" onClick={() => setWide(!wide)}>
              {wide ? 'Крупнее' : 'Всё поле'}
            </button>
          )}
          <button onClick={() => hints((h) => h + 1)} disabled={hint >= 3}>
            <Lightbulb />
            Подсказка {hint}/3
          </button>
          <button className="bz-check" disabled={!closed} onClick={check}>
            <Check />
            Проверить
          </button>
        </div>
        {hint > 0 && (
          <div className="bz-tip" role="status">
            {tips[hint - 1]}
          </div>
        )}
        <svg
          className="bz-draw"
          viewBox={compact ? '-20 -140 760 700' : '-240 -140 1200 700'}
          aria-label="Поле рисования"
          style={{ cursor: ['crosshair', 'move', 'pointer'][tool] }}
          onPointerDown={down}
          onPointerLeave={() => setHover(null)}
          onPointerMove={(e) => {
            if (closing.current) {
              if (closing.current.id === e.pointerId)
                setClosingNode(firstNodeAt(e))
            } else if (
              !drag.current &&
              tool === 0 &&
              !closed &&
              nodes.length &&
              !e.buttons &&
              e.pointerType !== 'touch'
            ) {
              setHover(coords(e))
            } else move(e)
          }}
          onPointerUp={finish}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <path
            ref={target}
            d={d}
            fill="#b9cddd0c"
            stroke="#a9bccb"
            strokeDasharray="10 10"
            strokeWidth="3.33"
            strokeLinejoin="round"
          />
          <path
            ref={user}
            d={path(nodes, closed)}
            stroke="#f95ca1"
            strokeWidth="5"
            fill={closed ? '#f95ca115' : 'none'}
          />
          {preview && (
            <path
              data-preview="segment"
              d={preview}
              fill="none"
              stroke="#f95ca1"
              strokeOpacity="0.62"
              strokeDasharray="6 7"
              strokeLinecap="round"
              strokeWidth="3"
              pointerEvents="none"
            />
          )}
          {nodes.map(({ p, a, b }, i) => (
            <g key={i}>
              <line
                x1={a.x}
                y1={a.y}
                x2={p.x}
                y2={p.y}
                stroke="#b6c8cf"
                strokeDasharray="6.67 5"
                strokeWidth="1.67"
              />
              <line
                x1={p.x}
                y1={p.y}
                x2={b.x}
                y2={b.y}
                stroke="#b6c8cf"
                strokeDasharray="6.67 5"
                strokeWidth="1.67"
              />
              {[a, b].map(
                (h, j) =>
                  distance(p, h) > 0 && (
                    <circle
                      key={j}
                      cx={h.x}
                      cy={h.y}
                      r={marker}
                      fill="#53f53d"
                    />
                  ),
              )}
              {!i && !closed && nodes.length > 1 && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="21.67"
                  fill="none"
                  stroke="#53f53d"
                  strokeDasharray="5 5"
                  strokeWidth="1.67"
                />
              )}
              <rect
                x={p.x - marker}
                y={p.y - marker}
                width={2 * marker}
                height={2 * marker}
                stroke="#53f53d"
                strokeWidth="3.33"
                fill="#1d252c"
              />
            </g>
          ))}
        </svg>
        <footer>
          <Info />
          {status}
        </footer>
      </section>
      <aside>
        <section>
          <div className="bz-title">
            <h2>{name}</h2>
            <span>{groups[group][0]}</span>
          </div>
          <p>
            Обведи пунктирный контур
            <br />
            {limit === ideal
              ? 'Лимит узлов совпадает с оптимумом'
              : 'Каждый узел сверх оптимума стоит 5 баллов'}
          </p>
          <div className="bz-stats">
            <div>
              <Spline />
              Узлы
              <strong>
                {nodes.length} / {limit}
              </strong>
              <span style={{ gridColumn: 'span 2' }}>Оптимум {ideal}</span>
            </div>
            <div>
              <Trophy />
              Максимум<strong>100</strong>баллов
            </div>
          </div>
          {result && (
            <div className="bz-result" role="status">
              <b>{result.score} из 100</b>
              <p>
                Общая неточность{' '}
                {result.overallLoss ? '−' + result.overallLoss : 0}
                <br />
                Наибольшие отклонения (10% контура){' '}
                {result.localLoss ? '−' + result.localLoss : 0}
                <br />
                Лишние узлы {result.penalty ? '−' + result.penalty : 0}
                <br />
                {result.score < PASS
                  ? 'Поправь контур и проверь ещё раз'
                  : 'Уровень пройден!'}
              </p>
              {result.score >= PASS && (
                <button onClick={next}>
                  {level === 8 ? 'К началу' : 'Дальше'} <ArrowRight />
                </button>
              )}
            </div>
          )}
        </section>
        <section className="bz-help">
          <h2>
            <BookOpen />
            Как работать пером
          </h2>
          <p>
            <b>Клик</b> создаёт угловую точку
          </p>
          <p>
            <b>Нажми и потяни</b>, чтобы вытянуть направляющие
          </p>
          <p>
            <b>Клик по последнему узлу</b> убирает исходящую ручку — следующий
            обычный клик создаст прямой отрезок
          </p>
          <p>
            <b>Замыкание</b> — нажми на первую точку и потяни для изгиба или
            просто кликни, чтобы сохранить форму
          </p>
          <p>
            В режиме <b>«Выбор»</b> двигай точки и ручки
            <br />
            Удерживай <kbd>Alt</kbd> для одной ручки
            <br />
            Alt + Shift на узле вытягивает входящую ручку
          </p>
        </section>
      </aside>
    </div>
  )
}
