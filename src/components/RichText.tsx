import { Fragment, type ReactNode } from 'react'

/*
  puts links or other pieces into a translated sentence. the sentence marks the
  places with names in braces, like "data by {openMeteo}", so each language can put
  the link where its grammar needs it.
*/
export function RichText({ text, parts }: { text: string; parts: Record<string, ReactNode> }) {
  const pieces = text.split(/\{(\w+)\}/)
  return (
    <>
      {pieces.map((piece, i) => (
        <Fragment key={i}>{i % 2 === 1 ? (parts[piece] ?? `{${piece}}`) : piece}</Fragment>
      ))}
    </>
  )
}
