import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'
import { lazy, Suspense, useEffect, useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import HomePage from './pages/HomePage'
import GamesPage from './pages/GamesPage'
import { games } from './catalog'
const Lesson = lazy(() => import('./components/lesson/Lesson'))
const Completion = lazy(() => import('./components/Completion'))
const About = lazy(() => import('./pages/About'))
const Results = lazy(() => import('./pages/Results'))
function Layout() {
  const { pathname } = useLocation()
  const [revision, refresh] = useState(0)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="shell mx-auto grid max-w-[1820px] gap-[30px] p-5">
      <Sidebar
        key={pathname}
        page={pathname}
        onReset={() => refresh((n) => n + 1)}
      />
      <main key={pathname + revision}>
        <Suspense fallback={<p role="status">Загрузка…</p>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/games" element={<GamesPage />} />
            <Route path="/results" element={<Results />} />
            <Route path="/about" element={<About />} />
            {games.map(({ app: Game, path, id, title, accent }) => (
              <Route
                key={path}
                path={path}
                element={
                  <>
                    <Lesson id={id} title={title} accent={accent} />
                    <Game />
                    <Completion />
                  </>
                }
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}
export default function App() {
  return (
    <HashRouter>
      <Layout />
    </HashRouter>
  )
}
