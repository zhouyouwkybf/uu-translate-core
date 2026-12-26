import test from 'node:test'
import assert from 'node:assert/strict'
import { findHanSpans, translateHan } from '../src/spans.js'

test('preserves the original offsets after emoji and astral Han letters', () => {
  const text = '👍🏽𠀀昨天! 明天'
  const spans = findHanSpans(text)
  assert.deepEqual(spans.map(x => x.text), ['𠀀昨天', '明天'])
  assert.equal(spans[0].start, 4)
  for (const x of spans) assert.equal(text.slice(x.start, x.end), x.text)
})

test('leaves numbers, email addresses, links, code and chat tags in place', async () => {
  const source = '  你好  12.5 @王二 #更新 test@example.org https://example.org/你好。明天\r\n`测试` 🏳️‍🌈'
  const calls = []
  const result = await translateHan(source, async value => {
    calls.push(value)
    return value === '你好' ? 'Hello' : 'Tomorrow'
  })
  assert.deepEqual(calls, ['你好', '明天'])
  assert.equal(result, '  Hello  12.5 @王二 #更新 test@example.org https://example.org/你好。Tomorrow\r\n`测试` 🏳️‍🌈')
})

test('ends a protected URL at Chinese punctuation or quotation marks', () => {
  const draft = 'https://example.org/a：确认“https://example.com/例”再见'
  assert.deepEqual(findHanSpans(draft).map(x => x.text), ['确认', '再见'])
})

test('protects fenced and unfinished code, and keeps the next line intact', () => {
  const text = '```js\n中文\n``` 你好 `代码\n再见 `未完成'
  assert.deepEqual(findHanSpans(text).map(x => x.text), ['你好', '再见'])
  assert.deepEqual(findHanSpans('```\n测试'), [])
})

test('skips runs that contain kana but keeps separate Han runs', () => {
  assert.deepEqual(findHanSpans('明日は テスト 你好!').map(x => x.text), ['你好'])
})

test('the default preserves exact spacing, even at script boundaries', async () => {
  assert.equal(await translateHan('go昨天now', () => 'there'), 'gotherenow')
})

test('can add a space on either side of an English replacement', async () => {
  const options = { spaceLatin: true }
  assert.equal(await translateHan('Have you eaten昨天', () => 'yesterday', options), 'Have you eaten yesterday')
  assert.equal(await translateHan('明天please call', () => 'Tomorrow', options), 'Tomorrow please call')
  assert.equal(await translateHan('a  你好,b', () => 'hi', options), 'a  hi,b')
  assert.equal(await translateHan('B中文2', () => 'eta', options), 'B eta2')
})

test('there is no implicit cache or extra round trip', async () => {
  let calls = 0
  const repeated = await translateHan('好  好', () => 'v' + (++calls))
  assert.equal(repeated, 'v1  v2')
  for (const input of ['', '   ', 'www.example.org/说明', '103.50\r\n🇨🇳']) {
    assert.equal(await translateHan(input, () => assert.fail('unexpected call')), input)
  }
})

test('propagates errors without returning a partial result or retrying', async () => {
  let n = 0
  await assert.rejects(translateHan('好 A 明天 B 晚上', () => {
    if (++n === 2) throw new Error('offline')
    return 'ok'
  }), /offline/)
  assert.equal(n, 2)
  await assert.rejects(translateHan('早', () => ' \n'), TypeError)
  await assert.rejects(translateHan('早', () => null), TypeError)
  await assert.rejects(translateHan('早', null), TypeError)
  assert.throws(() => findHanSpans(null), TypeError)
})

test('a late callback cannot finish a canceled translation', async () => {
  const controller = new AbortController()
  let calls = 0
  const result = translateHan('今天 明天', async (_value, signal) => {
    assert.equal(signal, controller.signal)
    calls++
    await Promise.resolve()
    return 'Today'
  }, { signal: controller.signal })
  controller.abort()
  await assert.rejects(result, { name: 'AbortError' })
  assert.equal(calls, 1)
  await assert.rejects(translateHan('早', () => assert.fail(), { signal: controller.signal }), { name: 'AbortError' })
})

test('identity replacement is lossless for synthetic mixed messages', async () => {
  const parts = [' ', '\r\n', '🏳️‍🌈', '12:03', 'hi', '原样', '漢字', '🙌🏻', '#公告', '`例`', 'かな', '𠮷']
  let seed = 387
  function nextPart() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return parts[Math.floor((seed / 2 ** 32) * parts.length)]
  }
  for (let i = 0; i < 100; i++) {
    const sample = Array.from({ length: 27 }, nextPart).join('')
    assert.equal(await translateHan(sample, part => part), sample)
  }
})
