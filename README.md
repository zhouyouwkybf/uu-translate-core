# UU Translate Core

[简体中文](README.zh-CN.md) · JavaScript ESM · TypeScript declarations · Zero dependencies

Change a few Han characters in a mixed-language draft without sending the whole draft to a translation provider. Compare the result with the original for changes to numbers, links, emoji and line breaks.

This standalone library grew out of editing problems in chat translation. It supplies text utilities. You provide the translation function. The library makes no network requests, persists no messages and has no send button or account access.

## Run the offline example

Use Node.js 20 or newer with `Intl.Segmenter`. From the repository root, run the example and tests directly. No account, package installation or API key is needed.

```sh
npm run demo
npm test
```

### Translate a fragment

```js
import { findHanSpans, translateHan, checkTranslation } from 'uu-translate-core'

const draft = 'Meet me明天 at 12:30 👋\nhttps://example.org/日程 #发布'
const words = new Map([['明天', 'tomorrow']])

console.log(findHanSpans(draft))
// [{ start: 7, end: 9, text: '明天' }]

const result = await translateHan(draft, text => words.get(text), { spaceLatin: true })
console.log(result)
// Meet me tomorrow at 12:30 👋
// https://example.org/日程 #发布

console.log(checkTranslation(draft, result)) // []
console.log(checkTranslation(draft, result.replace('12:30', '13:30'))) // ['numbers']
```

The package name in the example resolves inside this repository through Node's package self-reference. From a separate application, run `npm install ../uu-translate-core` with the path to your local checkout. The example does not depend on an npm registry release.

## API

### `findHanSpans(text)`

Returns ordered, non-overlapping fragments. Start and end positions are UTF-16 offsets, with the end excluded, matching `String.prototype.slice`. The scanner skips common HTTP(S) and www links, simple email addresses, @mentions, #tags and single-backtick or triple-backtick code. It leaves intact contiguous runs containing Japanese kana.

This is a script heuristic. An all-kanji Japanese word or a person's name can look Chinese to it. Adjacent Han text may be part of a URL. It does not fully parse Markdown, HTML, addresses or language. Use trusted editor entity boundaries when available. Never rely on this function to remove sensitive data.

### `await translateHan(text, callback, options)`

The callback receives each selected fragment and the optional abort signal. It returns a string or promise of one. Calls are sequential. Repeated fragments are processed separately and zero fragments produce zero calls. An error or blank result rejects the operation without returning a partial draft. There are no automatic retries.

- `spaceLatin` defaults to `false`. Enable it to add a missing space where a Latin translation directly touches surrounding Latin letters. Original spaces and newlines are retained.
- `signal` accepts an AbortSignal. Cancellation discards a late response and prevents the next call. The callback must observe the signal to stop its own underlying work.

The caller decides which translation to use and whether to send it. A callback backed by a remote service will disclose the selected fragments to that service.

### `checkTranslation(source, translation)`

Returns a list of advisory codes in the following order. Each code appears at most once.

| Code | What changed |
| --- | --- |
| `empty` | The result is empty or whitespace only. |
| `numbers` | Decimal digit tokens, precision, separators or duplicate counts changed outside HTTP(S) links and emoji. |
| `links` | HTTP(S) link text or occurrence counts changed. Common trailing sentence punctuation is excluded. |
| `emoji` | Emoji graphemes or counts changed, including flags, skin tones, keycaps and joined emoji. Optional VS16 is ignored. |
| `line-breaks` | The number of line breaks changed. CRLF counts as one. |

Token order is ignored. Signs and currencies are outside the numeric check. Legitimate localization can generate warnings. An empty list offers no guarantee of accurate wording or intact meaning.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for local checks and how to report a reproducible case. Use synthetic text only. The tests and examples do not interact with any chat account.

## License

[MIT](LICENSE)
