import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import type { AnchorPoint } from './bezierTypes'
import { createPath } from './bezierUtils'
import type { BezierLevel } from './bezierLevels'

import { Undo2, Trash2 } from 'lucide-react'

type BezierCanvasProps = {
  level: BezierLevel
}

function BezierCanvas({ level }: BezierCanvasProps) {
  const [points, setPoints] = useState<AnchorPoint[]>([])
  const [closed, setClosed] = useState(false)

  const dragging = useRef<number | null>(null)

  // Получаем координаты курсора внутри SVG

  function getCoordinates(
    event: PointerEvent<SVGSVGElement>
  ) {
    const svg = event.currentTarget
    const matrix = svg.getScreenCTM()

    if (!matrix) return null

    const point = new DOMPoint(
      event.clientX,
      event.clientY
    ).matrixTransform(matrix.inverse())

    return {
      x: point.x,
      y: point.y,
    }
  }

  // Создание опорной точки

  function handlePointerDown(
    event: PointerEvent<SVGSVGElement>
  ) {
    if (closed || event.button !== 0) return
    if (dragging.current !== null) return

    const position = getCoordinates(event)

    if (!position) return

    // Проверяем замыкание контура

    if (points.length >= 3) {
      const first = points[0].position

      const distance = Math.hypot(
        position.x - first.x,
        position.y - first.y
      )

      if (distance < 15) {
        setClosed(true)
        return
      }
    }
// Ограничение количества опорных точек

if (points.length >= level.maxNodes) {
  return
}
    const newPoint: AnchorPoint = {
      position,
      handleIn: { ...position },
      handleOut: { ...position },
    }

    setPoints(previous => [...previous, newPoint])

    dragging.current = event.pointerId

    event.currentTarget.setPointerCapture(
      event.pointerId
    )
  }

  // Вытягивание управляющих ручек

  function handlePointerMove(
    event: PointerEvent<SVGSVGElement>
  ) {
    if (dragging.current !== event.pointerId) return

    const cursor = getCoordinates(event)

    if (!cursor) return

    setPoints(previous => {
      if (previous.length === 0) return previous

      const updated = [...previous]
      const index = updated.length - 1
      const anchor = updated[index].position

      const dx = cursor.x - anchor.x
      const dy = cursor.y - anchor.y

      if (Math.hypot(dx, dy) < 3) {
        updated[index] = {
          position: anchor,
          handleIn: anchor,
          handleOut: anchor,
        }

        return updated
      }

      updated[index] = {
        position: anchor,

        handleOut: {
          x: cursor.x,
          y: cursor.y,
        },

        handleIn: {
          x: anchor.x - dx,
          y: anchor.y - dy,
        },
      }

      return updated
    })
  }

  // Завершение перетаскивания

  function handlePointerUp(
    event: PointerEvent<SVGSVGElement>
  ) {
    if (dragging.current === event.pointerId) {
      dragging.current = null
    }
  }

  // Отмена последнего действия

  function undo() {
    if (closed) {
      setClosed(false)
      return
    }

    setPoints(previous => previous.slice(0, -1))
  }

  // Очистка поля

  function clearCanvas() {
    setPoints([])
    setClosed(false)
    dragging.current = null
  }

  return (
    <div className="bezier-workspace">

      {/* Панель инструментов */}

      <div className="bezier-toolbar">

        <div className="flex items-center gap-3">

          <button
            className="bezier-tool"
            onClick={undo}
            disabled={points.length === 0}
            title="Отменить действие"
            aria-label="Отменить действие"
          >
            <Undo2 size={20} />
          </button>

          <button
            className="bezier-tool"
            onClick={clearCanvas}
            disabled={points.length === 0}
            title="Очистить поле"
            aria-label="Очистить поле"
          >
            <Trash2 size={20} />
          </button>

        </div>

        <div className="flex items-center gap-6">

          {closed && (
            <span className="text-[#53F53D]">
              Контур замкнут
            </span>
          )}

          <span
  className="font-semibold"
  style={{
    color:
      points.length >= level.maxNodes
        ? '#F95CA1'
        : '#F5F6F7',
  }}
>
  Узлов: {points.length} / {level.maxNodes}
</span>

        </div>

      </div>

      {/* Рабочее поле */}

      <svg
        className="bezier-canvas"
        viewBox="0 0 1000 500"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
      >

        {/* Точечная сетка */}

        <defs>
          <pattern
            id="grid"
            width="25"
            height="25"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="2"
              cy="2"
              r="1.2"
              fill="#FFFFFF"
              opacity="0.15"
            />
          </pattern>
        </defs>

        <rect
          width="100%"
          height="100%"
          fill="url(#grid)"
        />

        {/* Контур пользователя */}
{/* Эталонная фигура */}

<path
  d={level.path}
  fill="none"
  stroke="#737F8D"
  strokeWidth="14"
  strokeLinecap="round"
  strokeLinejoin="round"
  opacity="0.55"
  pointerEvents="none"
/>
        <path
          d={createPath(points, closed)}
          stroke="#F95CA1"
          strokeWidth="3"
          fill={closed ? "#F95CA115" : "none"}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Опорные точки и ручки */}

        {points.map((point, index) => {
          const hasHandles =
            point.handleIn.x !== point.position.x ||
            point.handleIn.y !== point.position.y

          return (
            <g key={index}>

              {hasHandles && (
                <>
                  <line
                    x1={point.handleIn.x}
                    y1={point.handleIn.y}
                    x2={point.handleOut.x}
                    y2={point.handleOut.y}
                    stroke="#AAB2BD"
                    strokeWidth="1.5"
                    strokeDasharray="5 5"
                  />

                  <circle
                    cx={point.handleIn.x}
                    cy={point.handleIn.y}
                    r="5"
                    fill="#53F53D"
                  />

                  <circle
                    cx={point.handleOut.x}
                    cy={point.handleOut.y}
                    r="5"
                    fill="#53F53D"
                  />
                </>
              )}

              {/* Область замыкания */}

              {index === 0 &&
                points.length >= 3 &&
                !closed && (
                  <circle
                    cx={point.position.x}
                    cy={point.position.y}
                    r="15"
                    fill="none"
                    stroke="#53F53D"
                    strokeDasharray="3 3"
                    opacity="0.5"
                  />
                )}

              {/* Опорный узел */}

              <rect
                x={point.position.x - 6}
                y={point.position.y - 6}
                width="12"
                height="12"
                fill="#1D252C"
                stroke="#53F53D"
                strokeWidth="2"
              />

            </g>
          )
        })}

      </svg>

    </div>
  )
}

export default BezierCanvas