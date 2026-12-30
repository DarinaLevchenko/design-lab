import GamesSection from '../components/home/GamesSection'

function GamesPage() {
  return (
    <div className="flex flex-col gap-7">

      <div>
        <h1 className="dl-display">
          Каталог <span className="dl-pink">игр</span>
        </h1>

        <p className="dl-muted mt-4">
          Выбери тренажёр и развивай свои дизайнерские навыки
        </p>
      </div>

      <GamesSection />

    </div>
  )
}

export default GamesPage