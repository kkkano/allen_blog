import { slug } from 'github-slugger'

const SPECIAL_TAG_LABELS: Record<string, string> = {
  ai: 'AI',
  'ai-agent': 'AI Agent',
  bert: 'BERT',
  devops: 'DevOps',
  dqn: 'DQN',
  github: 'GitHub',
  gpt: 'GPT',
  huggingface: 'Hugging Face',
  java: 'Java',
  'k-means': 'K-Means',
  langchain: 'LangChain',
  langgraph: 'LangGraph',
  llm: 'LLM',
  lora: 'LoRA',
  'movielens-dataset': 'MovieLens Dataset',
  mysql: 'MySQL',
  nlp: 'NLP',
  'openai-gym': 'OpenAI Gym',
  openclaw: 'OpenClaw',
  peft: 'PEFT',
  pytorch: 'PyTorch',
  qlora: 'QLoRA',
  'reasoning-vs-coding': 'Reasoning vs Coding',
  'self-hosted': 'Self-Hosted',
  tensorflow: 'TensorFlow',
}

const LOWERCASE_CONNECTORS = new Set(['vs', 'and', 'or', 'in', 'of', 'the', 'to', 'for'])

export function formatTagLabel(raw: string): string {
  const key = slug(raw)
  if (SPECIAL_TAG_LABELS[key]) return SPECIAL_TAG_LABELS[key]
  // Preserve author's intentional mixed casing when uppercase letters already exist.
  if (/[A-Z]/.test(raw)) return raw
  return raw
    .split(/(\s|-)/)
    .map((part, index) => {
      if (part === ' ' || part === '-' || !part) return part
      const lower = part.toLowerCase()
      if (index > 0 && LOWERCASE_CONNECTORS.has(lower)) return lower
      return lower.charAt(0).toUpperCase() + lower.slice(1)
    })
    .join('')
}
