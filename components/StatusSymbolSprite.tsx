/**
 * Shared SVG sprite referenced by compile-time status symbols in MDX posts
 * (`<use href="#md-sym-..." />`), avoiding dozens of duplicated inline SVG paths per article.
 */
export default function StatusSymbolSprite() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
    >
      <defs>
        <symbol id="md-sym-check" viewBox="0 0 24 24">
          <path d="m4 12 5 5L20 6" />
        </symbol>
        <symbol id="md-sym-cross" viewBox="0 0 24 24">
          <path d="m6 6 12 12M6 18 18 6" />
        </symbol>
        <symbol id="md-sym-alert" viewBox="0 0 24 24">
          <path d="M10 4a2.3 2.3 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3zM12 9v4m0 4v.1" />
        </symbol>
        <symbol id="md-sym-target" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9.5" />
          <circle cx="12" cy="12" r="5.5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        </symbol>
        <symbol id="md-sym-bulb" viewBox="0 0 24 24">
          <path d="M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 21h4" />
        </symbol>
        <symbol id="md-sym-flame" viewBox="0 0 24 24">
          <path d="M10 2c7 3 4 8 7 9l1-4c8 10-3 18-10 14C2 18 3 12 6 9l1 4c3-2 5-6 3-11Z" />
        </symbol>
        <symbol id="md-sym-snow" viewBox="0 0 24 24">
          <path d="M12 2v20M3 7l18 10M3 17 21 7M9 3l3 3 3-3M9 21l3-3 3 3" />
        </symbol>
        <symbol id="md-sym-search" viewBox="0 0 24 24">
          <circle cx="10.5" cy="10.5" r="7.5" />
          <path d="m16 16 5 5" />
        </symbol>
        <symbol id="md-sym-palette" viewBox="0 0 24 24">
          <path d="M12 2a10 10 0 0 0 0 20c5 0-1-5 4-6 10-1 6-14-4-14Z" />
          <path d="M7 9v.1m5-3v.1m5 3v.1m-11 5v.1" strokeWidth="2.6" />
        </symbol>
        <symbol id="md-sym-book" viewBox="0 0 24 24">
          <path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14" />
        </symbol>
        <symbol id="md-sym-sync" viewBox="0 0 24 24">
          <path d="M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6m6 5a9 9 0 0 1-16 4l-2-3m0 6v-6h6" />
        </symbol>
        <symbol id="md-sym-terminal" viewBox="0 0 24 24">
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="m6.5 9 3 3-3 3m6 0h4" />
        </symbol>
        <symbol id="md-sym-key" viewBox="0 0 24 24">
          <circle cx="8" cy="15" r="5.5" />
          <path d="m12 11 8-8m-4 4 3 3m0-6 3 3" />
        </symbol>
        <symbol id="md-sym-arrowUp" viewBox="0 0 24 24">
          <path d="M12 21V3m-7 7 7-7 7 7" />
        </symbol>
        <symbol id="md-sym-flash" viewBox="0 0 24 24">
          <path d="M13 2 4 14h7l-1 8 10-13h-8z" />
        </symbol>
        <symbol id="md-sym-chart" viewBox="0 0 24 24">
          <path d="M3 3v18h18M7 16l5-6 3 2 6-8" />
        </symbol>
        <symbol id="md-sym-lock" viewBox="0 0 24 24">
          <rect x="4" y="10" width="16" height="12" rx="3" />
          <path d="M7 10V7a5 5 0 0 1 10 0v3" />
        </symbol>
        <symbol id="md-sym-right" viewBox="0 0 24 24">
          <path d="M3 12h17m-6-6 6 6-6 6" />
        </symbol>
        <symbol id="md-sym-pen" viewBox="0 0 24 24">
          <path d="M16.1 4.4 18 2.5a1.7 1.7 0 0 1 2.4 0l1.1 1.1a1.7 1.7 0 0 1 0 2.4l-2 1.9M16 4.4 5 15.3 3.8 20 8.6 19 19.5 7.9 16 4.4ZM11.5 21H21" />
        </symbol>
        <symbol id="md-sym-user" viewBox="0 0 24 24">
          <circle cx="12" cy="7" r="4" />
          <path d="M4 21a8 7 0 0 1 16 0" />
        </symbol>
        <symbol id="md-sym-clock" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6.5V12l4 2.5" />
        </symbol>
        <symbol id="md-sym-red" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="6.5" fill="currentColor" />
        </symbol>
        <symbol id="md-sym-green" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="6.5" fill="currentColor" />
        </symbol>
        <symbol id="md-sym-blue" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="6.5" fill="currentColor" />
        </symbol>
      </defs>
    </svg>
  )
}
