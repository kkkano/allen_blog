'use client'

import { useEffect, useState } from 'react'
import { useMotion } from './Motion'

interface TypeWriterProps {
  words: string[]
  typeSpeed?: number
  deleteSpeed?: number
  delayBetweenWords?: number
  className?: string
}

export default function TypeWriter({
  words,
  typeSpeed = 80,
  deleteSpeed = 40,
  delayBetweenWords = 2500,
  className = 'word',
}: TypeWriterProps) {
  const { enabled } = useMotion()
  const [text, setText] = useState(words[0])
  useEffect(() => {
    setText(words[0])
    if (!enabled || words.length < 2) return
    let index = 0
    let length = words[0].length
    let deleting = true
    const tick = () => {
      if (!length) {
        deleting = false
        index = (index + 1) % words.length
      }
      length += deleting ? -1 : 1
      setText(words[index].slice(0, length))
      const complete = length === words[index].length
      if (complete) deleting = true
      timer = setTimeout(tick, complete ? delayBetweenWords : deleting ? deleteSpeed : typeSpeed)
    }
    let timer = setTimeout(tick, 3200)
    return () => clearTimeout(timer)
  }, [enabled, words, delayBetweenWords, typeSpeed, deleteSpeed])
  return (
    <>
      <span className={className}>{text}</span>
      <i className="cursor" aria-hidden="true" />
    </>
  )
}
