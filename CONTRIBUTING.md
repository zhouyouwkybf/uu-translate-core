# Contributing

Run `npm test` and `npm run demo` with Node.js 20 or newer. No external services are required.

For a bug report, include a short synthetic draft, the expected output, the actual output and the Node.js version. Remove real messages, credentials and identifying details. If the text contains personal names or order numbers, invent replacements that preserve the behavior.

For changes, add a test that fails before the fix. Include a nearby case that must keep working. Keep the public JavaScript API, TypeScript declarations and both README files aligned. Do not add network calls to the default test suite.

## 中文

在 Node.js 20 或更新版本运行 `npm test` 和 `npm run demo`。报告问题时请附虚构输入、预期结果、实际结果及 Node.js 版本。请勿包含真实消息、个人信息、账号凭据或日志。

修复时请附一个能复现原问题的测试和一个不应受影响的对照测试，同时更新类型声明和中英文文档。默认测试须离线运行。
