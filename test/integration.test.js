import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkTranslation, findHanSpans, translateHan } from 'uu-translate-core'

test('a mixed-language edit can preserve the original identifiers and formatting', async () => {
  const draft = 'Call me明天 at 09:15 👩🏾‍💻\n\nhttps://example.org/原文 @账号 #会议'
  const calls = []
  const localized = await translateHan(draft, word => {
    calls.push(word)
    return 'tomorrow'
  }, { spaceLatin: true })
  assert.deepEqual(calls, ['明天'])
  assert.equal(localized, 'Call me tomorrow at 09:15 👩🏾‍💻\n\nhttps://example.org/原文 @账号 #会议')
  assert.deepEqual(checkTranslation(draft, localized), [])
  assert.deepEqual(checkTranslation(draft, localized.replace('09:15', '09:50')), ['numbers'])
})

test('separate requests do not share state or cancel one another', async () => {
  const controller = new AbortController()
  let release
  const late = new Promise(resolve => { release = resolve })
  const first = translateHan('好', () => late, { signal: controller.signal })
  const second = translateHan('好', () => 'OK')
  controller.abort()
  release('late')
  await assert.rejects(first, { name: 'AbortError' })
  assert.equal(await second, 'OK')
})

test('a message with no Han text stays local', async () => {
  const text = '€15.25 👍👍 https://example.org/订单'
  assert.deepEqual(findHanSpans(text), [])
  const result = await translateHan(text, () => assert.fail('there is no work'))
  assert.equal(result, text)
  assert.deepEqual(checkTranslation(text, result.replace('👍👍', '👍')), ['emoji'])
})
