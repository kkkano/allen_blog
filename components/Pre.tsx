'use client'

import { isValidElement, useRef, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Icon from './Icon'

const Mermaid = dynamic(() => import('./Mermaid'), {
  ssr: false,
  loading: () => (
    <div className="my-6 flex justify-center rounded-lg border border-black/10 p-6 text-sm opacity-70 dark:border-white/10">
      正在渲染图表…
    </div>
  ),
})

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

export default function Pre({ children, className, ...props }: PreProps) {
  const [copied, setCopied] = useState(false)
  const preRef = useRef<HTMLPreElement>(null)

  const extractText = (node: ReactNode): string => {
    if (node === null || node === undefined || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(extractText).join('')
    if (isValidElement(node)) return extractText(node.props?.children)
    return ''
  }

  // Extract language from className (e.g., "language-javascript")
  let language = ''
  const childElement = children as React.ReactElement<{ className?: string; children?: string }>
  if (childElement?.props?.className) {
    const match = childElement.props.className.match(/language-(\w+)/)
    if (match) {
      language = match[1]
    }
  }

  // Check if this is a mermaid code block
  if (language === 'mermaid' && childElement?.props?.children) {
    const raw = childElement.props.children as ReactNode
    const chartContent =
      Array.isArray(raw) &&
      raw.length > 0 &&
      raw.every((n) => {
        if (!isValidElement(n)) return false
        const props = n.props as { className?: unknown }
        return typeof props.className === 'string' && props.className.includes('line')
      })
        ? raw.map((line) => extractText(line)).join('\n')
        : extractText(raw)

    return <Mermaid chart={chartContent.trim()} />
  }

  const displayLanguage = language ? languageNames[language.toLowerCase()] || language : 'Code'

  const handleCopy = async () => {
    if (preRef.current) {
      const code = preRef.current.textContent || ''
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="codebox">
      <div className="code-head">
        {displayLanguage}
        <button type="button" onClick={handleCopy} aria-label="复制代码">
          <Icon name={copied ? 'check' : 'copy'} size={15} />
          {copied ? '已复制' : '复制'}
        </button>
      </div>
      <pre ref={preRef} className={className} {...props}>
        {children}
      </pre>
    </div>
  )
}
