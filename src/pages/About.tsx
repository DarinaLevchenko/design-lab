import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  FileDown,
  Trophy,
  GraduationCap,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import { games } from '../catalog'
import { Specimen } from '../components/home/Art'
import './about.css'

const descriptions: Record<string, { skill: string; score: string }> = {
  color: {
    skill:
      'Подбирай оттенки на цветовом круге и учись видеть разницу в тоне и насыщенности.',
    score:
      'Чем ближе цвет к образцу, тем выше балл. Результат режима — средний балл за пять раундов.',
  },
  bezier: {
    skill:
      'Обводи фигуры пером. Учись строить плавные изгибы и переходить от кривой к прямой.',
    score:
      'Важны точность всего контура и отдельных изгибов. За каждый узел сверх оптимума снимается 5 баллов.',
  },
  kern: {
    skill:
      'Двигай буквы в слове и сравнивай просветы между соседними парами, чтобы найти ровный ритм.',
    score:
      'Игра сравнивает положение букв с образцом. На балл влияют и общая ошибка, и самый большой сдвиг.',
  },
}
export default function About() {
  const count = games.reduce((sum, g) => sum + g.items.length, 0)
  return (
    <div className="project">
      <header>
        <h1>О проекте</h1>
        <span>Design Lab v1.0</span>
      </header>
      <section className="project-intro glass">
        <div>
          <h2>
            Design <span>Lab</span>
          </h2>
          <p>
            Здесь студенты и начинающие дизайнеры могут тренировать глазомер на
            коротких заданиях по цвету, векторной графике и типографике.
          </p>
          <p>
            Выбери любой тренажёр. Кнопка «Как играть» откроет три пробных
            упражнения без оценки.
          </p>
        </div>
        <div className="project-art" aria-hidden="true">
          {games.map((g, i) => (
            <div key={g.id} style={{ '--tint': g.accent } as CSSProperties}>
              <Specimen i={i} />
            </div>
          ))}
        </div>
      </section>
      <h2 className="project-title">Чему можно научиться</h2>
      <div className="project-games">
        {games.map(({ id, title, accent, path, icon: Icon, items }) => (
          <Link
            className="glass"
            to={path}
            key={id}
            style={{ '--tint': accent } as CSSProperties}
          >
            <div>
              <Icon size={26} />
              <h3>{title}</h3>
              <ArrowUpRight size={20} />
            </div>
            <p>{descriptions[id].skill}</p>
            <strong>
              {items.length}{' '}
              {id === 'color' ? 'режимов' : id === 'bezier' ? 'фигур' : 'слов'}
            </strong>
          </Link>
        ))}
      </div>
      <div className="project-info">
        <section className="glass">
          <h2>
            <Trophy />
            Как начисляются баллы
          </h2>
          <p>
            Для зачёта нужно набрать <strong>от 80 до 100 баллов</strong>.
            Каждое из {count} заданий можно повторять. Сохраняется лучшая
            попытка.
          </p>
          {games.map((g) => (
            <p key={g.id}>
              <b style={{ color: g.accent }}>{g.title}.</b>{' '}
              {descriptions[g.id].score}
            </p>
          ))}
        </section>
        <section className="glass">
          <h2>
            <FileDown />
            Как сохранить результаты
          </h2>
          <p>
            Регистрация не нужна. Прогресс хранится в текущей вкладке.{' '}
            <strong>Скачай отчёт до её закрытия.</strong>
          </p>
          <ol>
            <li>Открой «Мои результаты» и нажми «Скачать результаты».</li>
            <li>Введи ФИО и номер группы.</li>
            <li>Нажми «Скачать» и приложи PDF к заданию в СДО.</li>
          </ol>
          <Link className="launch" to="/results">
            Мои результаты <ArrowRight size={17} />
          </Link>
        </section>
      </div>
      <footer>
        <GraduationCap size={24} />
        <div>
          <strong>Дарина Левченко</strong>
          <span>Автор проекта · преподаватель и UX/UI-дизайнер</span>
        </div>
      </footer>
    </div>
  )
}
