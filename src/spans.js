// Keep exact UTF-16 offsets so a caller can splice results into the original draft.
// Each alternative starts at a token boundary or an explicit punctuation mark.
const protectedText = /```[\s\S]*?(?:```|$)|`[^`\r\n]*(?:`|(?=[\r\n]|$))|(?:https?:\/\/|www\.)[^\s<>"`，。！？；：、…“”’「」『』（）【】《》]+|(?<![\w.+-])[\w.+-]+@[\w.-]+\.[a-z]{2,}|[@#][\p{L}\p{M}\p{N}_]+/giu
const scriptRun = /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}々ー〆][\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}\p{M}々ー〆]*/gu
const kana = /[\p{Script=Katakana}\p{Script=Hiragana}ー]/u
const latinStart = /^\p{Script=Latin}/u
const latinEnd = /\p{Script=Latin}\p{M}*$/u

export function findHanSpans(text) {
  if (typeof text !== 'string') throw new TypeError('Expected a string')
  const spans = []
  function collect(from, to) {
    for (const run of text.slice(from, to).matchAll(scriptRun)) {
      if (kana.test(run[0])) continue
      const start = from + run.index
      spans.push({ start, end: start + run[0].length, text: run[0] })
    }
  }

  let cursor = 0
  for (const token of text.matchAll(protectedText)) {
    collect(cursor, token.index)
    cursor = token.index + token[0].length
  }
  collect(cursor, text.length)
  return spans
}

export async function translateHan(text, translate, { spaceLatin = false, signal } = {}) {
  if (typeof translate !== 'function') throw new TypeError('Expected a translation callback')
  signal?.throwIfAborted()
  const spans = findHanSpans(text)
  const parts = []
  let cursor = 0
  for (const { start, end, text: fragment } of spans) {
    signal?.throwIfAborted()
    const translated = await translate(fragment, signal)
    signal?.throwIfAborted()
    if (typeof translated !== 'string' || !translated.trim()) {
      throw new TypeError('Expected a nonblank translation')
    }
    const gap = text.slice(cursor, start)
    parts.push(gap)
    if (spaceLatin && latinEnd.test(gap) && latinStart.test(translated)) parts.push(' ')
    parts.push(translated)
    if (spaceLatin && latinEnd.test(translated) && latinStart.test(text.slice(end))) parts.push(' ')
    cursor = end
  }
  parts.push(text.slice(cursor))
  return parts.join('')
}
