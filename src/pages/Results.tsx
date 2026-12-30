import ExportResults from '../components/ExportResults'
import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import { games, stats } from '../catalog'
export default function Results() {
  const scores = stats(),
    total = scores.reduce((a, b) => a + b.n, 0)
  return (
    <div className="results">
      <div className="results-heading">
        <h1>Мои результаты</h1>
        <ExportResults />
      </div>
      <p>
        Пройдено {total} из 24 · Для зачёта нужно набрать минимум 80 баллов из
        100
      </p>
      <div className="cards">
        {games.map((g, i) => (
          <section
            className="glass"
            key={g.id}
            style={{ '--tone': g.accent } as CSSProperties}
          >
            <h2>{g.title}</h2>
            <p>
              Пройдено {scores[i].n} из {g.items.length}
            </p>
            {g.items.map((name, j) => (
              <div className="line" key={name}>
                {name}
                <b>
                  {scores[i].scores[j] ?? '—'}
                  {(scores[i].scores[j] ?? 0) >= 80 && <Check size={14} />}
                </b>
              </div>
            ))}
            <Link className="launch" to={g.path}>
              {scores[i].action}
              <ArrowRight />
            </Link>
          </section>
        ))}
      </div>
      <p>
        Здесь показаны лучшие результаты в этой вкладке. Для Color Lab
        учитывается средний балл за пять раундов каждого режима
      </p>
    </div>
  )
}
