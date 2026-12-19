const icons = {
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 1.5V4M12 20v2.5M1.5 12H4m16 0h2.5M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8m0-14.8-1.8 1.8M6.4 17.6l-1.8 1.8" />
    </>
  ),
  moon: (
    <>
      <path d="M20.9 14.7A9.3 9.3 0 0 1 9.2 3.1a9.1 9.1 0 1 0 11.7 11.6Z" />
      <path d="M17 2v6m-3-3h6" />
    </>
  ),
  gradient: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path fill="currentColor" stroke="none" d="M12 3a9 9 0 0 1 0 18z" />
    </>
  ),
  system: (
    <>
      <rect x="2" y="4" width="20" height="14" rx="2" />
      <path d="M8 21h8m-4-3v3" />
    </>
  ),
  menu: (
    <>
      <path d="M3 7h18M7 16h14" />
    </>
  ),
  cross: (
    <>
      <path d="m6 6 12 12M6 18 18 6" />
    </>
  ),
  check: (
    <>
      <path d="m4 12 5 5L20 6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6.5V12l4 2.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7.5 3v4m9-4v4M3 10h18" />
    </>
  ),
  right: (
    <>
      <path d="M3 12h17m-6-6 6 6-6 6" />
    </>
  ),
  left: (
    <>
      <path d="M21 12H4m6-6-6 6 6 6" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M12 21V3m-7 7 7-7 7 7" />
    </>
  ),
  upRight: (
    <>
      <path d="M5 19 19 5M6 5h13v13" />
    </>
  ),
  down: (
    <>
      <path d="m6 9 6 6 6-6" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4.5" width="20" height="15" rx="3" />
      <path d="m3 6 7.8 6.3q1.2 1 2.4 0L21 6" />
    </>
  ),
  linkedin: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3.3" />
      <path
        d="M7.5 10.7v6.1m0-9.6v.2m4.4 9.4v-6.1m0 2.8c0-3.8 5.1-4.1 5.1-.1v3.4"
        strokeWidth="2.05"
      />
    </>
  ),
  github: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M12 .9a11.3 11.3 0 0 0-3.56 22c.57.1.77-.25.77-.54v-2.1c-3.13.68-3.8-1.33-3.8-1.33-.51-1.3-1.24-1.64-1.24-1.64-1.03-.71.08-.69.08-.69 1.13.08 1.73 1.17 1.73 1.17 1.01 1.73 2.65 1.23 3.3.94.1-.73.4-1.23.72-1.51-2.5-.28-5.14-1.25-5.14-5.59 0-1.24.44-2.25 1.17-3.04-.12-.29-.51-1.44.11-3 0 0 .96-.31 3.12 1.16a10.7 10.7 0 0 1 5.68 0c2.15-1.47 3.1-1.16 3.1-1.16.62 1.56.23 2.71.11 3 .73.79 1.17 1.8 1.17 3.04 0 4.35-2.64 5.3-5.16 5.58.41.35.77 1.04.77 2.1v3.06c0 .3.2.65.78.54A11.3 11.3 0 0 0 12 .9Z"
      />
    </>
  ),
  pen: (
    <>
      <path d="M16.1 4.4 18 2.5a1.7 1.7 0 0 1 2.4 0l1.1 1.1a1.7 1.7 0 0 1 0 2.4l-2 1.9M16 4.4 5 15.3 3.8 20 8.6 19 19.5 7.9 16 4.4ZM11.5 21H21" />
    </>
  ),
  article: (
    <>
      <path d="M5 3h10l4 4v14H5zM14 3v5h5M8.5 12h7m-7 4H13" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" />
    </>
  ),
  chat: (
    <>
      <path d="M7 18 3 21l.8-5A8 8 0 0 1 2 11C2 6 6.5 3 12 3s10 3 10 8-4.5 8-10 8q-2.6 0-5-1Z" />
      <path d="M8 11h.1m3.9 0h.1m3.9 0h.1" strokeWidth="2.5" />
    </>
  ),
  list: (
    <>
      <path d="M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4" />
    </>
  ),
}

export type IconName = keyof typeof icons

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="glyph"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  )
}

export function Scrawl() {
  return (
    <svg
      className="scrawl"
      viewBox="0 0 200 24"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 17Q99-4 196 9Q130 6 61 21"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="4"
      />
    </svg>
  )
}

export function Flare() {
  return (
    <svg className="flare" viewBox="0 0 45 42" fill="none" aria-hidden="true">
      <path
        d="m4 18 3-13m6 19L29 6M20 33l18-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="5"
      />
    </svg>
  )
}
