import { useState, type PointerEvent, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { paint, wrap } from '../../games/color-lab/colors'

type Props = { step: number; success: (ok: boolean) => void }
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))
function drag(move: (x: number, y: number) => void) {
  function update(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget
    const m = svg.getScreenCTM()
    if (!m) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    move(p.x, p.y)
  }
  return {
    onPointerDown(e: PointerEvent<SVGSVGElement>) {
      if (e.button !== 0 || !e.isPrimary) return
      e.currentTarget.focus()
      e.currentTarget.setPointerCapture(e.pointerId)
      update(e)
    },
    onPointerMove(e: PointerEvent<SVGSVGElement>) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e)
    },
    onPointerUp(e: PointerEvent<SVGSVGElement>) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e)
    },
  }
}
function keys(adjust: (delta: number) => void) {
  return (e: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key))
      return
    e.preventDefault()
    adjust(
      (e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1) *
        (e.shiftKey ? 10 : 1),
    )
  }
}
function Pen({ step, success }: Props) {
  const [count, set] = useState(0)
  const [y, handle] = useState(125)
  const triangle = step === 0
  function hit() {
    const n = count + 1
    set(n)
    success(n === (triangle ? 4 : 2))
  }
  const points = triangle
    ? [
        [116, 161],
        [240, 36],
        [364, 161],
        [116, 161],
      ]
    : [
        [268, 68],
        [384, 162],
      ]
  function adjust(value: number) {
    const v = clamp(value, 14, 146)
    handle(v)
    success(Math.abs(v - 31) <= 8)
  }
  const curve = (a: number) => 'M115 154 C115 ' + a + ' 365 31 365 154'
  return (
    <div className="pen-demo">
      <svg
        viewBox="0 0 480 200"
        {...(step === 1 ? drag((_, v) => adjust(v)) : {})}
        tabIndex={step === 1 ? 0 : undefined}
        onKeyDown={step === 1 ? keys((d) => adjust(y - d * 3)) : undefined}
        aria-label={
          step === 1
            ? 'Вытяни направляющую стрелками вверх и вниз'
            : 'Контур упражнения'
        }
      >
        <g fill="none" stroke="#bcc9d6" strokeWidth="2" strokeDasharray="5 6">
          <path
            d={
              triangle
                ? 'M116 161 L240 36 364 161Z'
                : step === 1
                  ? curve(31)
                  : 'M80 162 C156 162 188 68 268 68 L384 162'
            }
          />
        </g>
        <g fill="none" stroke="#f95ca1" strokeWidth="4" strokeLinejoin="round">
          {triangle ? (
            <polyline
              points={points
                .slice(0, count)
                .map((p) => p.join(','))
                .join(' ')}
            />
          ) : step === 1 ? (
            <path d={curve(y)} />
          ) : (
            <path
              d={
                'M80 162 C156 162 188 68 268 68' +
                (count === 2 ? ' L384 162' : '')
              }
            />
          )}
        </g>
        {step === 1 && (
          <>
            <circle
              cx="115"
              cy="31"
              r="13"
              fill="none"
              stroke="white"
              strokeDasharray="4 3"
              strokeWidth="2"
            />
            <path d={'M115 154 V' + y} stroke="white" strokeDasharray="5 4" />
            <circle cx="115" cy={y} r="8" fill="#53f53d" />
          </>
        )}
        {step === 2 && (
          <>
            <path
              d={'M188 68 H' + (count ? '268' : '348')}
              stroke="white"
              strokeDasharray="5 4"
            />
            <circle cx="188" cy="68" r="6" fill="#53f53d" />
            {!count && <circle cx="348" cy="68" r="6" fill="#53f53d" />}
          </>
        )}
        {(triangle
          ? points
          : step === 1
            ? [
                [115, 154],
                [365, 154],
              ]
            : [[80, 162], ...points]
        ).map(([x, v], i) => (
          <rect
            key={i}
            x={x - 6}
            y={v - 6}
            width="12"
            height="12"
            strokeWidth="3"
            stroke="#53f53d"
            fill="#182532"
          />
        ))}
      </svg>
      {step !== 1 &&
        points.slice(0, triangle ? 3 : 2).map(([x, v], i) => {
          const enabled = i === count || (triangle && count === 3 && i === 0)
          return (
            <button
              key={i}
              className="lesson-node"
              aria-label={
                triangle
                  ? 'Узел ' + (i + 1)
                  : i
                    ? 'Прямой отрезок'
                    : 'Убрать ручку'
              }
              disabled={!enabled}
              style={{ left: x / 4.8 + '%', top: v / 2 + '%' }}
              onClick={hit}
            >
              {triangle && count < 3 && i >= count ? i + 1 : ''}
            </button>
          )
        })}
    </div>
  )
}
function Hue({ step, success }: Props) {
  const sat = step === 1,
    pair = step === 2
  const [v, set] = useState(sat ? 24 : 25)
  const goal = sat ? 85 : pair ? 216 : 150
  const angle = sat ? 90 : v
  const distance = sat ? 34 + v * 0.49 : 73
  function update(n: number) {
    const value = sat ? clamp(Math.round(n), 0, 100) : wrap(Math.round(n))
    set(value)
    success(Math.abs(value - goal) <= (sat ? 6 : 8))
  }
  function swatch(a: number) {
    return paint({ h: sat ? 158 : a, s: sat ? a : 100 })
  }
  return (
    <div className="hue-demo">
      <div
        className="lesson-wheel"
        style={{
          background: sat
            ? 'radial-gradient(circle,#808080 28%,hsl(158 100% 50%) 84%)'
            : undefined,
        }}
      >
        <svg
          viewBox="0 0 200 200"
          role="slider"
          aria-label={sat ? 'Насыщенность' : 'Цветовой тон'}
          aria-valuemin={0}
          aria-valuemax={sat ? 100 : 359}
          aria-valuenow={v}
          tabIndex={0}
          onKeyDown={keys((d) => update(v + d))}
          {...drag((x, y) =>
            update(
              sat
                ? (Math.hypot(x - 100, y - 100) - 34) / 0.49
                : (Math.atan2(x - 100, 100 - y) * 180) / Math.PI,
            ),
          )}
        >
          <circle cx="100" cy="100" r={sat ? 25 : 47} fill="#172533" />
          <g transform={'rotate(' + angle + ' 100 100)'}>
            {pair && (
              <>
                <path d="M100 27V173" stroke="#fff" strokeWidth="2" />
                <circle
                  cx="100"
                  cy="173"
                  r="10"
                  stroke="white"
                  strokeWidth="4"
                  fill={swatch(v + 180)}
                />
              </>
            )}
            <circle
              cx="100"
              cy={100 - distance}
              r="11"
              fill={swatch(v)}
              stroke="#142330"
              strokeWidth="6"
            />
            <circle
              cx="100"
              cy={100 - distance}
              r="11"
              fill="none"
              stroke="white"
              strokeWidth="3"
            />
            <circle cx="100" cy={100 - distance} r="3" fill="#102331" />
          </g>
        </svg>
      </div>
      <div className="lesson-samples">
        {[goal, v].map((a, i) => (
          <div key={i}>
            {i ? 'Твой цвет' : 'Образец'}
            <div>
              <i style={{ background: swatch(a) }} />
              {pair && <i style={{ background: swatch(a + 180) }} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
function Kern({ step, success }: Props) {
  const [x, set] = useState([195, 252, 282][step])
  function update(value: number) {
    const pos = clamp(Math.round(value), 184, 296)
    set(pos)
    success(Math.abs(pos - 240) <= (step === 1 ? 1 : 4))
  }
  return (
    <div className="kern-demo">
      <svg
        viewBox="0 0 480 148"
        role="slider"
        aria-label="Положение средней буквы"
        aria-valuemin={184}
        aria-valuemax={296}
        aria-valuenow={x}
        tabIndex={0}
        onKeyDown={keys((d) => update(x + d))}
        {...drag((v) => update(v))}
      >
        <path
          d="M30 35H450 M30 116H450"
          stroke="#506782"
          strokeDasharray="4 5"
        />
        {step < 2 && (
          <path
            d="M240 12V138"
            stroke="#94caff"
            strokeWidth="2"
            strokeDasharray="4 5"
          />
        )}
        {[...(step === 1 ? 'AVA' : step === 2 ? 'ТОТ' : 'НОН')].map((a, i) => (
          <text
            key={i}
            x={[105, x, 375][i]}
            y="116"
            fontSize="114"
            fontWeight="700"
            fill={i === 1 ? '#67b1ff' : '#f4f6fb'}
            textAnchor="middle"
          >
            {a}
          </text>
        ))}
      </svg>
      <div>
        <button aria-label="Влево" onClick={() => update(x - 1)}>
          <ArrowLeft size={18} />
        </button>
        <button aria-label="Вправо" onClick={() => update(x + 1)}>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  )
}
export default function Practice({ id, ...props }: Props & { id: string }) {
  return id === 'color' ? (
    <Hue {...props} />
  ) : id === 'bezier' ? (
    <Pen {...props} />
  ) : (
    <Kern {...props} />
  )
}
