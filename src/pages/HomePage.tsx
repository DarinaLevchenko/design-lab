import { Link } from 'react-router-dom'
import FeaturedGame from '../components/home/FeaturedGame'
import GamesSection from '../components/home/GamesSection'
import { stats } from '../catalog'
export default function HomePage() {
  const scores = stats()
  const total = scores.reduce((a, b) => a + b.n, 0)
  return (
    <div className="home">
      <header>
        <div>
          <h1>
            Design <span>Lab</span>
          </h1>
          <p>Тренируй навыки дизайна в интерактивных играх</p>
        </div>
        <Link
          to="/results"
          aria-label="Общий прогресс и результаты"
          className="meter"
        >
          <div
            style={{
              background:
                'conic-gradient(#53f53d ' +
                (total / 24) * 360 +
                'deg,#40505b 0deg)',
            }}
          >
            <b>{Math.round((total / 24) * 100)}%</b>
          </div>
          <div>
            Общий прогресс<strong>{total} из 24 заданий</strong>
          </div>
        </Link>
      </header>
      <FeaturedGame scores={scores} />
      <GamesSection scores={scores} />
    </div>
  )
}
