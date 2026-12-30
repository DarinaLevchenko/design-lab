function wheel() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * 10 + ' 100 100)'}>
          {[0, 1, 2].map((j) => (
            <path
              key={j}
              d={'M100 ' + (42 + j * 18) + 'v-17'}
              stroke={'hsl(' + (i * 10 + 280) + ' 91% ' + (58 + j * 10) + '%)'}
              strokeWidth={j === 0 ? 10 : 7 - j}
              transform="translate(0 -14)"
            />
          ))}
        </g>
      ))}
      <circle
        cx="100"
        cy="100"
        r="31"
        fill="#ffffff0a"
        stroke="#fff9"
        strokeDasharray="2 4"
      />
    </svg>
  )
}
export function Specimen({ i }: { i: number }) {
  if (i === 0) return wheel()
  if (i === 2)
    return (
      <svg viewBox="0 0 140 100">
        <path d="M5 22H135M5 77H135" stroke="#97d3ff" strokeDasharray="3 4" />
        <text
          x="70"
          y="77"
          textAnchor="middle"
          fill="#89caff"
          style={{ font: '700 78px "DL Sample"' }}
        >
          Aa
        </text>
      </svg>
    )
  return (
    <svg viewBox="0 0 140 100">
      <path
        d="M14 78L56 78 M84 20H126"
        stroke="#ffc2df"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <path
        d="M14 78C80 78 60 20 126 20"
        fill="none"
        stroke="#ff73b7"
        strokeWidth="5"
      />
      {[14, 126].map((x, i) => (
        <rect
          key={x}
          x={x - 6}
          y={i ? 14 : 72}
          width="12"
          height="12"
          stroke="#ff91c5"
          strokeWidth="3"
          fill="#302436"
        />
      ))}
      <g fill="#fff">
        <circle cx="56" cy="78" r="4" />
        <circle cx="84" cy="20" r="4" />
      </g>
    </svg>
  )
}
export function Art({ i }: { i: number }) {
  if (i !== 1)
    return (
      <div aria-hidden="true" className={'otherArt a' + i}>
        <Specimen i={i} />
      </div>
    )
  return (
    <svg
      aria-hidden="true"
      className="ribbon"
      viewBox="0 0 630 300"
      fill="none"
    >
      <defs>
        <linearGradient id="wave">
          <stop stopColor="#ff589d" stopOpacity="0" />
          <stop offset=".42" stopColor="#ff4eaa" />
          <stop offset=".65" stopColor="#ff90d4" />
          <stop offset="1" stopColor="#8c56ff" stopOpacity=".18" />
        </linearGradient>
      </defs>
      {Array.from({ length: 40 }, (_, i) => (
        <path
          key={i}
          d={
            'M-10 ' +
            (252 - i * 2.7) +
            ' C145 ' +
            (345 - i * 5.2) +
            ' 232 ' +
            (232 + i * 3) +
            ' 343 132 S528 ' +
            (-60 + i * 7.7) +
            ' 685 ' +
            (122 + i * 3.4)
          }
          stroke="url(#wave)"
          strokeOpacity={0.72 - i * 0.012}
          strokeWidth="1.25"
        />
      ))}
      <path
        d="M-10 252C145 345 232 232 343 132 S528 -60 685 122"
        stroke="url(#wave)"
        strokeWidth="4"
      />
      <path
        d="M225 238L461 26"
        stroke="#fafffd"
        strokeWidth="1.5"
        strokeDasharray="5 5"
      />
      <g fill="#64fa50" stroke="#202832" strokeWidth="2">
        <circle cx="225" cy="238" r="7" />
        <circle cx="461" cy="26" r="7" />
      </g>
      <rect
        x="335"
        y="124"
        width="16"
        height="16"
        stroke="#fff"
        strokeWidth="3"
        fill="#ff4999"
      />
      <path
        d="M355 144l60 34-28 7-11 29z"
        fill="#f9faff"
        stroke="#18212b"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  )
}
