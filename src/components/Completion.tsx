import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Link } from 'react-router-dom'
import { House, Trophy, X } from 'lucide-react'
import { games, stats } from '../catalog'
import ExportResults from './ExportResults'
import './completion.css'

function summary() {
  const data = stats()
  if (
    !data.every(({ scores }) =>
      scores.every((v) => v !== null && v >= 80 && v <= 100),
    )
  )
    return null
  const points = data.map(({ scores }) =>
    scores.reduce<number>((sum, n) => sum + (n ?? 0), 0),
  )
  const total = points.reduce((sum, n) => sum + n, 0)
  const count = games.reduce((sum, g) => sum + g.items.length, 0)
  return { points, total, count }
}

const pieces = Array.from(
  { length: 54 },
  (_, i) =>
    ({
      left: ((i * 37 + 3) % 100) + '%',
      backgroundColor: ['#53f53d', '#ff6fae', '#59a8ff', '#ffe18e'][i % 4],
      animationDelay: ((i * 17) % 47) / 44 + 's',
      animationDuration: 1.65 + ((i * 19) % 37) / 40 + 's',
      '--wind': ((i * 43) % 109) - 54 + 'px',
      '--spin': (i % 2 ? 1 : -1) * (320 + i * 13) + 'deg',
    }) as CSSProperties,
)

export default function Completion() {
  const [result, setResult] = useState<ReturnType<typeof summary>>(null)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    // Только переход от неполного набора зачётов к полному.
    let completed = summary() !== null
    function check() {
      const next = summary()
      if (next && !completed) setResult(next)
      completed = next !== null
    }
    window.addEventListener('progress-change', check)
    return () => window.removeEventListener('progress-change', check)
  }, [])
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    box.showModal()
    return () => box.close()
  }, [result])
  if (!result) return null
  const { points, total, count } = result
  const average = (total / count).toLocaleString('ru-RU', {
    maximumFractionDigits: 1,
  })
  return (
    <dialog
      className="glass completion"
      ref={ref}
      aria-labelledby="win-title"
      aria-describedby="win-summary"
      onCancel={(e) => {
        e.preventDefault()
        setResult(null)
      }}
    >
      <div className="win-confetti" aria-hidden="true">
        {pieces.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </div>
      <button
        className="win-close"
        aria-label="Закрыть поздравление"
        onClick={() => setResult(null)}
      >
        <X size={20} />
      </button>
      <div className="win-medal">
        <Trophy size={38} strokeWidth={1.8} />
      </div>
      <h2 id="win-title">Поздравляем!</h2>
      <p id="win-summary">Все {count} задания Design Lab пройдены</p>
      <div className="win-numbers">
        <div>
          Всего баллов
          <strong>
            {total} <small>/ {count * 100}</small>
          </strong>
        </div>
        <div>
          Средний балл
          <strong>
            {average} <small>/ 100</small>
          </strong>
        </div>
      </div>
      <ul>
        {games.map(({ id, title, items, accent, icon: Icon }, i) => (
          <li key={id} style={{ '--tone': accent } as CSSProperties}>
            <div>
              <Icon size={19} />
              {title}
              <b>
                {points[i]} <small>/ {items.length * 100}</small>
              </b>
            </div>
            <div className="win-track">
              <span style={{ width: points[i] / items.length + '%' }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="win-actions results">
        <ExportResults />
        <Link className="launch" to="/">
          <House size={17} />
          На главную
        </Link>
      </div>
    </dialog>
  )
}
