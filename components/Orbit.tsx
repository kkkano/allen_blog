export default function Orbit() {
  return (
    <svg className="orbit" viewBox="0 0 360 165" fill="none" aria-hidden="true">
      <g transform="rotate(-12 180 82)">
        <path
          stroke="currentColor"
          strokeWidth="1.1"
          d="M182 50C284 46 343 59 344 79c1 21-71 36-164 36S17 100 17 80c0-18 68-30 165-30Z"
        />
        <path
          stroke="currentColor"
          strokeDasharray="1.5 7"
          strokeLinecap="round"
          d="M32 62Q135 6 305 51M45 113Q180 158 330 102"
        />
        <circle cx="47" cy="99" r="4.3" fill="var(--mint)" />
        <circle cx="317" cy="64" r="4" fill="var(--peach)" />
      </g>
      <path
        className="glint"
        d="M269 14Q270 28 283 29 270 30 269 44 268 30 255 29 268 28 269 14Z"
        fill="var(--berry)"
      />
      <path
        fill="var(--link)"
        d="M109 119Q110 129 119 130 110 131 109 141 108 131 99 130 108 129 109 119Z"
      />
    </svg>
  )
}
