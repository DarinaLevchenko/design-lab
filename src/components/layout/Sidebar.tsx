import { Link } from 'react-router-dom'
import { House, Menu, ChartNoAxesColumn, Info, RotateCcw } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { games, stats } from '../../catalog'
export default function Sidebar({
  page,
  onReset,
}: {
  page: string
  onReset: () => void
}) {
  const [menu, toggle] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [scores, update] = useState(stats)
  useEffect(() => {
    const read = () => update(stats())
    window.addEventListener('progress-change', read)
    return () => window.removeEventListener('progress-change', read)
  }, [])
  const link = (
    to: string,
    text: string,
    Icon: typeof House,
    color?: string,
  ) => (
    <Link
      key={to}
      to={to}
      onClick={() => toggle(false)}
      aria-current={page === to ? 'page' : undefined}
    >
      <Icon style={{ color }} />
      {text}
    </Link>
  )
  const logo = (
    <Link to="/" className="brand" onClick={() => toggle(false)}>
      <i />
      <strong>
        DESIGN
        <br />
        LAB
      </strong>
    </Link>
  )
  return (
    <>
      {' '}
      <div className="mobile">
        {logo}
        <button onClick={() => toggle(!menu)} aria-label="Меню">
          <Menu />
        </button>
      </div>
      {menu && (
        <button
          className="scrim"
          onClick={() => toggle(false)}
          aria-label="Закрыть меню"
        />
      )}
      <aside className={'rail glass ' + (menu ? 'opened' : '')}>
        {logo}
        <nav>
          {link('/', 'Главная', House)}
          <h4>Тренажёры</h4>
          {games.map((g) => link(g.path, g.title, g.icon, g.accent))}
          <hr />
          {link('/results', 'Мои результаты', ChartNoAxesColumn)}
          {link('/about', 'О проекте', Info)}
        </nav>
        <div className="railfoot">
          <button
            disabled={!scores.some((s) => s.scores.some((v) => v !== null))}
            onClick={() => dialog.current?.showModal()}
          >
            <RotateCcw />
            Сбросить прогресс
          </button>
          <small>Design Lab · v1.0</small>
        </div>
      </aside>
      <dialog ref={dialog} className="reset">
        <h2>Сбросить прогресс?</h2>
        <p>Баллы всех трёх тренажёров в этой вкладке будут удалены</p>
        <div>
          <button onClick={() => dialog.current?.close()}>Отмена</button>
          <button
            onClick={() => {
              games.forEach((g) => {
                try {
                  sessionStorage.removeItem(g.key)
                } catch {
                  return
                }
              })
              update(stats())
              onReset()
              dialog.current?.close()
              toggle(false)
            }}
          >
            Сбросить
          </button>
        </div>
      </dialog>
    </>
  )
}
