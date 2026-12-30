import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { games, stats } from '../../catalog'
import GameCard from './GameCard'
export default function GamesSection({
  scores = stats(),
}: {
  scores?: ReturnType<typeof stats>
}) {
  return (
    <>
      {' '}
      <div className="sectiontitle">
        <h2>Тренажёры</h2>
        <Link to="/results">
          Мои результаты <ArrowRight />
        </Link>
      </div>
      <div className="cards">
        {games.map((g, i) => (
          <GameCard key={g.id} i={i} score={scores[i]} />
        ))}
      </div>
    </>
  )
}
