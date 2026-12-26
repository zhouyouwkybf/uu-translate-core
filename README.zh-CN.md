# UU Translate Core

[English](README.md) · JavaScript ES 模块 · 附 TypeScript 类型声明 · 无第三方依赖

在英文消息中临时改几个汉字，只把需要处理的片段交给你选择的翻译函数。翻译后可以对照原文，检查数字、链接、表情和换行有没有变化。

这个库来自聊天翻译中遇到的编辑需求，独立于商业客户端。库本身不访问网络、不保存消息、不登录账号，也不会替你发送任何内容。你可以接入本地词表或自己的翻译服务。

## 离线试用

在项目目录中使用带 `Intl.Segmenter` 的 Node.js 20 或更新版本。无需安装依赖、注册账号或填写密钥。

```sh
npm run demo
npm test
```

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

示例在项目内通过包名调用自身。要在相邻的另一个项目中使用，可执行 `npm install ../uu-translate-core`，路径按实际位置修改。示例无需依赖 npm 公网发布。

## 三个功能

### 1. 提取汉字段落

`findHanSpans(text)` 返回片段、起始位置和结束位置。位置使用 UTF-16 下标，结束位置不计入片段，可直接交给 `slice`。

默认跳过常见 HTTP(S) 和 www 网址、简单邮箱、@提及、#标签、单反引号和三反引号代码。连续汉字中含日文假名时整段保留。纯汉字的日文、人名和品牌仍可能被选中。网址后紧连的中文也可能属于网址本身。

该功能只按文字特征拆分，无法完整解析富文本或自动识别所有语言。有编辑器提供的原始链接范围时，优先采用可靠的实体信息。请勿依赖它自动删除隐私数据。

### 2. 调用你的翻译函数

`translateHan(text, callback, options)` 按顺序逐个调用你的函数。每次传入片段和可选的取消信号。可以同步返回译文，也可以返回 Promise。重复片段分别处理，没有待译片段时调用次数为零。返回空白或抛错会结束本次处理，不交付半份译文，也不自动重试。

- `spaceLatin` 默认关闭。打开后，两侧拉丁字母紧挨译文时按需补空格。原有空格、换行保持不变。
- `signal` 接收 AbortSignal。取消后不再处理下个片段，迟到的结果会被舍弃。已经开始的网络操作需要你的函数配合取消。

若你接入在线服务，选中的片段会由你的回调发送给该服务。是否采用译文、是否发送消息，始终由调用方决定。

### 3. 对照原文与译文

`checkTranslation(source, translation)` 只给出提示，不修改内容。每种提示至多返回一次。

| 标识 | 对照内容 |
| --- | --- |
| `empty` | 译文为空或全是空白 |
| `numbers` | 数字写法、精度、分隔符和重复次数，排除 HTTP(S) 链接和表情 |
| `links` | HTTP(S) 网址内容及数量，排除常见句末标点 |
| `emoji` | 表情组合、旗帜、肤色、键帽及重复次数，忽略可选的 VS16 |
| `line-breaks` | 换行次数，CRLF 计作一次 |

检查不考虑这些内容的先后顺序。数字不检查正负号和币种。合理的本地化可能产生提示，没有提示也不能证明译文语义正确。

## 反馈

请参考[贡献指南](CONTRIBUTING.md)，提供自己编写的最小复现样例。请勿上传真实聊天、账号、密钥或私有日志。

## 许可证

[MIT](LICENSE)
