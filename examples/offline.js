import { checkTranslation, findHanSpans, translateHan } from 'uu-translate-core'

const source = 'Meet me明天 at 12:30 👋\nhttps://example.org/日程 #发布'
const glossary = new Map([['明天', 'tomorrow']])
const translate = fragment => {
  if (!glossary.has(fragment)) throw new Error('No dictionary entry')
  return glossary.get(fragment)
}

const translated = await translateHan(source, translate, { spaceLatin: true })
console.log('Fragments:', findHanSpans(source))
console.log('Result:\n' + translated)
console.log('Warnings:', checkTranslation(source, translated))
console.log('Changed time:', checkTranslation(source, translated.replace('12:30', '13:30')))
