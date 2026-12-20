import type { ReactNode } from 'react'
import CopyCodeButton from './CopyCodeButton'

interface PreProps {
  children?: ReactNode
  className?: string
  [key: string]: unknown
}

const languageNames: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  jsx: 'JSX',
  tsx: 'TSX',
  py: 'Python',
  python: 'Python',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
  'c++': 'C++',
  cs: 'C#',
  csharp: 'C#',
  go: 'Go',
  rust: 'Rust',
  rb: 'Ruby',
  ruby: 'Ruby',
  php: 'PHP',
  swift: 'Swift',
  kotlin: 'Kotlin',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  sass: 'Sass',
  less: 'Less',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  xml: 'XML',
  md: 'Markdown',
  markdown: 'Markdown',
  mdx: 'MDX',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Zsh',
  powershell: 'PowerShell',
  ps1: 'PowerShell',
  dockerfile: 'Dockerfile',
  docker: 'Docker',
  graphql: 'GraphQL',
  vue: 'Vue',
  svelte: 'Svelte',
  r: 'R',
  scala: 'Scala',
  perl: 'Perl',
  lua: 'Lua',
  dart: 'Dart',
  elixir: 'Elixir',
  erlang: 'Erlang',
  haskell: 'Haskell',
  clojure: 'Clojure',
  mermaid: 'Mermaid',
}

/**
 * Pure Server Component code block wrapper so Prism syntax-highlighted token trees
 * stay out of client boundaries and never require browser hydration.
 */
export default function Pre({ children, className, ...props }: PreProps) {
  let language = ''
  const childElement = children as React.ReactElement<{ className?: string }> | undefined
  if (childElement?.props?.className) {
    const match = childElement.props.className.match(/language-(\w+)/)
    if (match) {
      language = match[1]
    }
  }

  const displayLanguage = language ? languageNames[language.toLowerCase()] || language : 'Code'

  return (
    <div className="codebox">
      <div className="code-head">
        {displayLanguage}
        <CopyCodeButton />
      </div>
      <pre className={className} {...props}>
        {children}
      </pre>
    </div>
  )
}
