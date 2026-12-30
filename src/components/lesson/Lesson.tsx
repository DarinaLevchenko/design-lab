import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  RotateCcw,
  X,
} from 'lucide-react'
import Practice from './Practice'
import './lesson.css'

const steps = {
  bezier: [
    [
      'Замкни треугольник',
      'Нажми на углы по порядку, затем ещё раз на первую точку. Обычный клик создаёт прямой отрезок.',
      'Контур замкнут. В игре теперь можно нажать «Проверить».',
    ],
    [
      'Вытяни направляющую',
      'Зажми левый узел и потяни вверх до кольца. Совмести розовую кривую с пунктиром.',
      'Отлично! При замыкании контура тоже можно потянуть первый узел.',
    ],
    [
      'Перейди к прямой',
      'Нажми на последний квадратный узел, чтобы убрать его правую ручку. Затем нажми на точку внизу справа.',
      'Изгиб слева сохранился, а следующий отрезок стал прямым.',
    ],
  ],
  color: [
    [
      'Найди цветовой тон',
      'Поверни маркер по кругу, чтобы цвет справа совпал с образцом слева.',
      'Тон совпал. В игре нажми «Проверить», когда будешь готов.',
    ],
    [
      'Настрой насыщенность',
      'Передвигай маркер от центра к краю. Чем ближе к краю, тем насыщеннее цвет.',
      'Получилось! Цветовой тон остался прежним.',
    ],
    [
      'Собери пару',
      'Поверни два связанных маркера. Маркер с точкой задаёт верхний цвет. В этом примере насыщенность уже подобрана.',
      'Цвета совпали. В игре за каждый режим учитывается средний балл за пять раундов.',
    ],
  ],
  kern: [
    [
      'Передвинь букву',
      'Потяни среднюю букву к пунктирной линии. Крайние буквы закреплены.',
      'Верно! Сравни свободное пространство слева и справа.',
    ],
    [
      'Сделай точный сдвиг',
      'Выровняй букву V кнопками под словом или стрелками клавиатуры. С Shift шаг в десять раз больше.',
      'Буква на месте. Наклонные края можно сближать сильнее, чем вертикальные.',
    ],
    [
      'Проверь глазомер',
      'Теперь без направляющей. Поставь О посередине, чтобы пустое пространство с двух сторон выглядело одинаково.',
      'Ритм ровный. В игре нажми «Проверить», чтобы сравнить слово с образцом.',
    ],
  ],
}
type Props = { id: string; title: string; accent: string }
export default function Lesson({ id, title, accent }: Props) {
  const key = 'designlab.lesson.' + id + '.v1'
  const [open, setOpen] = useState(() => {
    try {
      return !sessionStorage.getItem(key)
    } catch {
      return true
    }
  })
  const [again, replay] = useState(false)
  const [step, go] = useState(0)
  const [round, reset] = useState(0)
  const [ok, success] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const help = useRef<HTMLButtonElement>(null)
  const lesson =
    id === 'bezier' ? steps.bezier : id === 'color' ? steps.color : steps.kern
  const [heading, body, feedback] = lesson[step]
  useLayoutEffect(() => {
    if (!open) return
    const box = ref.current!
    box.showModal()
    window.dispatchEvent(new Event('lesson-open'))
    return () => {
      box.close()
      window.dispatchEvent(new Event('lesson-close'))
    }
  }, [open])
  function change(i: number) {
    go(i)
    success(false)
    reset((r) => r + 1)
  }
  function finish() {
    try {
      sessionStorage.setItem(key, '1')
    } catch {
      /* Доступно и без хранилища */
    }
    setOpen(false)
    if (again)
      requestAnimationFrame(() => help.current?.focus({ preventScroll: true }))
  }
  return (
    <>
      <div className="game-links">
        <Link to="/" className="back">
          <ArrowLeft /> На главную
        </Link>
        <button
          ref={help}
          onClick={() => {
            change(0)
            replay(true)
            setOpen(true)
          }}
        >
          <BookOpen size={17} />
          Как играть
        </button>
      </div>
      <dialog
        ref={ref}
        className="lesson glass"
        style={{ '--accent': accent } as CSSProperties}
        aria-labelledby="lesson-title"
        aria-describedby="lesson-info"
        onCancel={(e) => {
          e.preventDefault()
          finish()
        }}
      >
        {open && (
          <>
            <div className="lesson-top">
              <BookOpen size={18} />
              {title}
              <span>Шаг {step + 1} из 3</span>
              <button aria-label="Закрыть обучение" onClick={finish}>
                <X size={20} />
              </button>
            </div>
            <div className="lesson-bars" aria-hidden="true">
              {lesson.map(([h], i) => (
                <i key={h} className={i <= step ? 'lit' : ''} />
              ))}
            </div>
            <div aria-live="polite">
              <h2 id="lesson-title">{heading}</h2>
              <p id="lesson-info">{body}</p>
            </div>
            <div className="practice">
              <Practice key={round} id={id} step={step} success={success} />
            </div>
            <div className="lesson-status">
              <span role="status" className={ok ? 'done' : ''}>
                {ok ? (
                  <>
                    <Check size={18} />
                    {feedback}
                  </>
                ) : (
                  'Тренировка без баллов'
                )}
              </span>
              <button
                aria-label="Повторить упражнение"
                title="Повторить упражнение"
                onClick={() => change(step)}
              >
                <RotateCcw size={17} />
              </button>
            </div>
            <div className="lesson-actions">
              <button onClick={finish}>
                {again ? 'Закрыть' : 'Пропустить'}
              </button>
              {step > 0 && (
                <button aria-label="Назад" onClick={() => change(step - 1)}>
                  <ArrowLeft size={18} />
                </button>
              )}
              <button
                className="cta"
                onClick={() => (step === 2 ? finish() : change(step + 1))}
              >
                {step !== 2 ? 'Далее' : again ? 'К игре' : 'Начать игру'}
                <ArrowRight size={17} />
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
