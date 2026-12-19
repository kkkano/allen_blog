import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'

const SOURCE_DIR = path.resolve('data/blog')
const TARGET_DIR = path.resolve('data/blog-en')
const API_BASE_URL = (process.env.LLM_API_BASE_URL || 'https://api.llm.pm/v1').replace(/\/+$/, '')
const API_KEY = process.env.LLM_API_KEY || ''
const MODEL = process.env.LLM_MODEL || 'deepseek-v4.1-flash'
const MAX_CHUNK_CHARS = 14000
const MIN_REQUEST_INTERVAL_MS = Number(process.env.LLM_MIN_INTERVAL_MS || 6500)

const args = new Set(process.argv.slice(2))
const FORCE = args.has('--force')
const INCLUDE_DRAFTS = args.has('--include-drafts')
const onlyArg = [...args].find((arg) => arg.startsWith('--only='))
const ONLY_FILTER = onlyArg ? onlyArg.slice('--only='.length) : null
const concurrencyArg = [...args].find((arg) => arg.startsWith('--concurrency='))
const CONCURRENCY = Math.max(1, Math.min(4, Number(concurrencyArg?.split('=')[1] || 1)))

let nextRequestSlot = 0

async function waitForRateLimitSlot() {
  const now = Date.now()
  const scheduled = Math.max(now, nextRequestSlot)
  nextRequestSlot = scheduled + MIN_REQUEST_INTERVAL_MS
  const delay = scheduled - now
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay))
  }
}

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16)
}

async function listMdxFiles(dir, base = dir) {
  let entries = []
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const files = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await listMdxFiles(full, base)))
    } else if (entry.isFile() && entry.name.endsWith('.mdx')) {
      files.push(path.relative(base, full))
    }
  }
  return files.sort()
}

async function callChat(messages, { temperature = 0.2, retries = 5 } = {}) {
  let lastError
  for (let attempt = 1; attempt <= retries; attempt++) {
    await waitForRateLimitSlot()
    try {
      const response = await fetch(`${API_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: MODEL,
          temperature,
          messages,
        }),
      })
      if (response.status === 429) {
        const text = await response.text().catch(() => '')
        const backoffMs = Math.min(65000, 15000 * attempt)
        console.warn(
          `[translate] 429 rate-limited, waiting ${Math.round(backoffMs / 1000)}s before retry ${attempt}/${retries}...`
        )
        nextRequestSlot = Math.max(nextRequestSlot, Date.now() + backoffMs)
        await new Promise((resolve) => setTimeout(resolve, backoffMs))
        lastError = new Error(`HTTP 429: ${text.slice(0, 200)}`)
        continue
      }
      if (!response.ok) {
        const text = await response.text().catch(() => '')
        throw new Error(`HTTP ${response.status}: ${text.slice(0, 240)}`)
      }
      const json = await response.json()
      const content = json?.choices?.[0]?.message?.content
      if (typeof content !== 'string' || !content.trim()) {
        throw new Error('Empty completion content')
      }
      return content.trim()
    } catch (error) {
      lastError = error
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 2500 * attempt))
      }
    }
  }
  throw lastError
}

function stripOuterFence(text) {
  const trimmed = text.trim()
  const match = trimmed.match(/^```(?:mdx|markdown|md|json)?\r?\n([\s\S]*?)\r?\n```$/)
  return match ? match[1].trim() : trimmed
}

function splitMarkdownBySections(body) {
  const lines = body.split(/\r?\n/)
  const sections = []
  let current = []
  let inFence = false

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
    }
    if (!inFence && /^##\s+/.test(line) && current.length > 0) {
      sections.push(current.join('\n'))
      current = [line]
    } else {
      current.push(line)
    }
  }
  if (current.length > 0) {
    sections.push(current.join('\n'))
  }

  const chunks = []
  let buffer = ''
  for (const section of sections) {
    if (buffer && buffer.length + section.length + 2 > MAX_CHUNK_CHARS) {
      chunks.push(buffer)
      buffer = section
    } else {
      buffer = buffer ? `${buffer}\n\n${section}` : section
    }
  }
  if (buffer) chunks.push(buffer)

  const finalChunks = []
  for (const chunk of chunks) {
    if (chunk.length <= MAX_CHUNK_CHARS * 1.4) {
      finalChunks.push(chunk)
      continue
    }
    const chunkLines = chunk.split('\n')
    let sub = []
    let subLen = 0
    let fenced = false
    for (const line of chunkLines) {
      if (/^\s*```/.test(line)) fenced = !fenced
      sub.push(line)
      subLen += line.length + 1
      if (!fenced && line.trim() === '' && subLen >= MAX_CHUNK_CHARS) {
        finalChunks.push(sub.join('\n').trim())
        sub = []
        subLen = 0
      }
    }
    if (sub.length > 0) finalChunks.push(sub.join('\n').trim())
  }

  return finalChunks
}

function countFences(markdown) {
  return (markdown.match(/^\s*```/gm) || []).length
}

async function translateMetadata({ title, summary }) {
  const raw = await callChat([
    {
      role: 'system',
      content:
        'You translate Chinese technical blog titles and summaries into natural, concise English. Return ONLY valid JSON with keys "title" and "summary" (string). Do not wrap in explanations.',
    },
    {
      role: 'user',
      content: JSON.stringify({ title: title || '', summary: summary || '' }, null, 2),
    },
  ])
  const cleaned = stripOuterFence(raw)
  const parsed = JSON.parse(cleaned)
  return {
    title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : title,
    summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : summary || '',
  }
}

async function translateBodyChunk(chunk, { title, partIndex, totalParts }) {
  const systemPrompt = `You are translating a technical blog post from Chinese into clear, natural, idiomatic English for an engineering blog.

STRICT RULES (must follow 100%):
1. Return ONLY the translated MDX/Markdown body chunk. No preamble, no notes, no wrapping outer \`\`\`markdown fence.
2. Preserve ALL MDX/JSX components and HTML tags verbatim (e.g., <TOCInline ... />, <Image ... />, <IframeEmbed ... />, <details>, <summary>, etc.), including their attributes and paths.
3. Preserve ALL fenced code blocks (\`\`\`lang ... \`\`\`), inline code (\`...\`), URLs, file paths (/static/...), and image links verbatim. Never drop or close fences unevenly.
4. Preserve ALL LaTeX math expressions ($...$ and $$...$$) exactly as written without altering math syntax or escaping.
5. Keep Markdown heading levels (#, ##, ###), lists, blockquotes, callouts ([!NOTE], [!TIP], [!WARNING]), and tables intact.
6. Keep MDX compilation valid: never leave unescaped "<" or "{" characters in plain prose outside JSX tags, code blocks, or LaTeX math (e.g. write \`< 10\` or \`\\< 10\`, never bare "<10").
7. Translate prose, headings, table text, and image alt text into natural English. Avoid stiff literal translations.`

  const userPrompt = `Article title (English): ${title}
Chunk ${partIndex + 1} of ${totalParts}:

${chunk}`

  const translated = await callChat([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ])
  return stripOuterFence(translated)
}

async function translateFile(relPath) {
  const sourcePath = path.join(SOURCE_DIR, relPath)
  const targetPath = path.join(TARGET_DIR, relPath)
  const rawSource = await fs.readFile(sourcePath, 'utf8')
  const parsed = matter(rawSource)

  if (parsed.data.draft === true && !INCLUDE_DRAFTS) {
    return { relPath, status: 'skipped-draft' }
  }

  const hash = sha256(rawSource)

  if (!FORCE) {
    try {
      const existingRaw = await fs.readFile(targetPath, 'utf8')
      const existing = matter(existingRaw)
      if (existing.data.sourceHash === hash) {
        return { relPath, status: 'up-to-date' }
      }
    } catch {
      // Target does not exist yet
    }
  }

  console.log(`[translate] Starting: ${relPath} (model=${MODEL})`)
  const translatedMeta = await translateMetadata({
    title: parsed.data.title,
    summary: parsed.data.summary,
  })

  const chunks = splitMarkdownBySections(parsed.content.trim())
  const translatedChunks = []
  for (let i = 0; i < chunks.length; i++) {
    const out = await translateBodyChunk(chunks[i], {
      title: translatedMeta.title,
      partIndex: i,
      totalParts: chunks.length,
    })
    translatedChunks.push(out)
  }

  const translatedBody = translatedChunks
    .join('\n\n')
    .trim()
    .replace(/^---+\s*(?:\r?\n)+/, '')
  const fenceCount = countFences(translatedBody)
  if (fenceCount % 2 !== 0) {
    throw new Error(`Unbalanced code fences (${fenceCount}) in translated output for ${relPath}`)
  }

  const nextFrontmatter = {
    ...parsed.data,
    title: translatedMeta.title,
    ...(parsed.data.summary !== undefined ? { summary: translatedMeta.summary } : {}),
    sourceHash: hash,
  }

  const output = matter.stringify(`\n${translatedBody}\n`, nextFrontmatter)
  matter(output)

  await fs.mkdir(path.dirname(targetPath), { recursive: true })
  await fs.writeFile(targetPath, output, 'utf8')
  console.log(
    `[translate] Done: ${relPath} (${chunks.length} chunk${chunks.length > 1 ? 's' : ''})`
  )
  return { relPath, status: 'translated' }
}

async function cleanupOrphans(sourceFiles) {
  const sourceSet = new Set(sourceFiles)
  const existingTargets = await listMdxFiles(TARGET_DIR)
  let removed = 0
  for (const rel of existingTargets) {
    if (!sourceSet.has(rel)) {
      await fs.rm(path.join(TARGET_DIR, rel), { force: true })
      console.log(`[translate] Removed orphan translation: ${rel}`)
      removed++
    }
  }
  return removed
}

async function main() {
  if (!API_KEY) {
    console.error('Missing LLM_API_KEY environment variable.')
    process.exit(1)
  }

  let files = await listMdxFiles(SOURCE_DIR)
  if (ONLY_FILTER) {
    files = files.filter((file) => file.includes(ONLY_FILTER))
  } else {
    await cleanupOrphans(files)
  }

  if (files.length === 0) {
    console.log('[translate] No matching MDX files found.')
    return
  }

  const results = []
  const queue = [...files]

  async function worker() {
    while (queue.length > 0) {
      const relPath = queue.shift()
      if (!relPath) break
      try {
        results.push(await translateFile(relPath))
      } catch (error) {
        console.error(
          `[translate] Failed: ${relPath}:`,
          error instanceof Error ? error.message : error
        )
        results.push({ relPath, status: 'failed', error })
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, () => worker()))

  const summary = results.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1
    return acc
  }, {})
  console.log('[translate] Summary:', JSON.stringify(summary))

  const failures = results.filter((item) => item.status === 'failed')
  if (failures.length > 0) {
    process.exit(1)
  }
}

await main()
