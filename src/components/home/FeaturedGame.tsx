import { Link } from 'react-router-dom'
import { Star, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'
import { Fragment, useState } from 'react'
import { games, type stats } from '../../catalog'
import { Art } from './Art'

export default function FeaturedGame({
  scores,
}: {
  scores: ReturnType<typeof stats>
}) {
  const [featured, feature] = useState(1)
  function change(step: number) {
    feature((current) => (current + step + games.length) % games.length)
  }
  return (
    <section
      className="hero glass"
      aria-label="Рекомендуемые тренажёры"
      aria-roledescription="Карусель"
    >
      <div className="gridbg" />
      {games.map((game, i) => {
        const offset = (i - featured + games.length) % games.length
        const state =
          offset === 0 ? 'current' : offset === 1 ? 'ahead' : 'behind'
        return (
          <Fragment key={game.id}>
            <div
              className={'slide-art game' + i}
              data-slide={state}
              aria-hidden="true"
            >
              <Art i={i} />
            </div>
            <div
              className="copy"
              data-slide={state}
              inert={offset !== 0}
              aria-hidden={offset !== 0}
            >
              <div className="rec">
                <Star size={16} fill="currentColor" />
                Рекомендуется
              </div>
              <h2>{game.title}</h2>
              <p>{game.desc}</p>
              <Link to={game.path} className="cta">
                {scores[i].action}
                <ArrowRight />
              </Link>
            </div>
          </Fragment>
        )
      })}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {games[featured].title}, {featured + 1} из {games.length}
      </span>
      <div className="switch">
        <button aria-label="Предыдущий тренажёр" onClick={() => change(-1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Следующий тренажёр" onClick={() => change(1)}>
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}
