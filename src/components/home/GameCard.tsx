import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { games, type stats } from '../../catalog'
import { Specimen } from './Art'
export default function GameCard({
  i,
  score,
}: {
  i: number
  score: ReturnType<typeof stats>[number]
}) {
  const g = games[i]
  return (
    <article
      key={g.id}
      className="glass"
      style={{ '--tone': g.accent } as CSSProperties}
    >
      <div className="top">
        <div className="art">
          <Specimen i={i} />
        </div>
        <div>
          <h3>{g.title}</h3>
          <span>{g.tag}</span>
        </div>
      </div>
      <p>{g.desc}</p>
      <div className="tracktext">
        <span>Пройдено</span>
        <strong>
          {score.n} из {g.items.length}
        </strong>
      </div>
      <div className="track">
        <div
          style={{
            width: (score.n / g.items.length) * 100 + '%',
          }}
        />
      </div>
      <Link to={g.path} className="launch">
        {score.action}
        <ArrowRight />
      </Link>
    </article>
  )
}
