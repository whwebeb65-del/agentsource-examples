# AgentSource Examples · 源栈实战示例

[English documentation](README.en.md) · [English website overview](https://agent-source-lab.whwebeb65.chatgpt.site/en/)

**[免费试用 · 两轮都对了 999 单，能上线吗？](https://agent-source-lab.whwebeb65.chatgpt.site/pilot)** 在 1,000 条合成订单里找出新增错单，再看修正版如何通过复验。

[用三份脱敏 CSV 在本机试对](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#try)，按编号抽查 1–10 单的一个字段。也可[自愿反馈试用结果](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=pilot-feedback.yml)。反馈公开，只需勾选，请勿附上订单或文件。

[在浏览器里对比两版订单提取结果](https://agent-source-lab.whwebeb65.chatgpt.site/tools/ai-json) · [实战示例索引](https://agent-source-lab.whwebeb65.chatgpt.site/examples) · [B 站订单示例](https://t.bilibili.com/1283587432119271425)

**免费示例和企业版有什么区别？** 本仓库和 Releases 里的示例可免费下载，包含单表验收、CI 示例和三表抽查。要让运营每周复验同一批订单，可用[源栈企业版 1.0.0](https://agent-source-lab.whwebeb65.chatgpt.site/teams)在本机对齐三张表、按渠道设规则，列出已修好和新出错的订单。命令行还能对照 2–8 份候选结果并导出 JUnit 报告。

[爱发电购买企业版 · ¥199 一次](https://afdian.com/item/456c328efeb411f183f7525400c8052f) · 本人或一家机构最多 5 人内部长期使用本版，附 30 天下载、启动和随附示例排障支持。付款后按订单自动回复领取，完整企业版未放入本仓库。

[团队公开咨询](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=team-trial.yml) · 选择通用场景即可，无需赞助。请勿公开真实订单、公司信息或联系方式。

## 最高分能直接上线吗？

三份候选分别对了 999、998、999 单。第一份未达到小渠道门槛，第三份错在付款状态，只有第二份符合本例规则。[切换上线目标](https://agent-source-lab.whwebeb65.chatgpt.site/teams#compare)或[在本机校验对照报告](acceptance/target/README.md)。故意传入错误目标，看看流水线为什么应该停止。

## 三张表顺序不同，怎么知道 AI 改错了哪一单？

[按行与按编号交互实验](https://whwebeb65-del.github.io/agentsource-examples/#zh) · [离线试对三份 CSV](https://github.com/whwebeb65-del/agentsource-examples/releases/download/v1.5.0/three-table-trial.zip) · [列映射与反例](acceptance/three-tables/README.md) · [查看分组验收与自动复验](https://agent-source-lab.whwebeb65.chatgpt.site/teams)

解压后打开 `trial.html`，选「试试 100 单乱序表」。前 10 个编号，两版都对了 9 单。第 4 单修好了，第 7 单却又错了。**第 53 单呢？** 它不在抽查范围内。

在仓库根目录运行 `node acceptance/three-tables/sampling-demo.mjs`，可以对照同一组合成数据。看 `all`，整批正确数从 99 降到 98。看 `missed`，漏掉的是 `T-053`。脚本仅演示合成订单，不读取业务表。

[55 秒对齐演示](https://www.bilibili.com/video/BV1XeUnznEVi/) · [免费在线试对](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#try) · [给同事的验收核对单](https://agent-source-lab.whwebeb65.chatgpt.site/pilot-sheet)

在线和离线试用均可选三份脱敏 CSV。每表至多 1 MB、256 列，默认 1–10 条。勾选抽查后每表最多 1 万条，按参考表前 10 个编号核对一个字段。整批复验、分渠道设限或接入 CI，可[咨询团队版](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#feedback)。

浏览器支持 WebMCP 时，可以调用 `agentsource_check_alignment`，传入 `{"variant":"original","mode":"id"}`。只将 `mode` 改成 `"position"`，两版的相同值都会从 9 变成 1。将 `variant` 改成 `"missing"`，程序会拒绝给分。网页按钮和智能体使用同一段代码。运行 `node --test alignment.test.mjs` 可对照三份 CSV 独立验证。

## 两单都与参考一致，为什么验收仍失败？

第 2 单的参考答案和两版输出都留空，付款状态只覆盖了一半。补齐参考后，一致数从 2 降到 1，才看见原来的漏提。

[三步复现与退出码](acceptance/coverage/README.md) · [在线切换三个阶段](https://agent-source-lab.whwebeb65.chatgpt.site/teams#coverage)

## 总体 999/1000，小渠道 9/10

[复跑渠道 B 的 10 单](acceptance/channel/README.md) · [在线修改第 997 单](https://agent-source-lab.whwebeb65.chatgpt.site/tools/batch-acceptance?case=channel) · [查看四类验收输出](https://agent-source-lab.whwebeb65.chatgpt.site/teams)

同一个合成批次，99.9% 的总通过率会掩盖小渠道里的配送错误。先用仓库自带的脚本复现拦截，再用同一份规则核验修正表。只需改一个单元格。欢迎用[合成样例反馈](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=acceptance.md)，请勿提交实际业务数据。

## 通过率从 97% 提到 99%，为什么不能上线？

[在浏览器验收这批订单](https://agent-source-lab.whwebeb65.chatgpt.site/tools/batch-acceptance) · [规则与接入指南](acceptance/README.md) · [单文件离线复核](https://agent-source-lab.whwebeb65.chatgpt.site/samples/order-review.zip)

100 条合成订单中，旧版把第 17 条的备注抄错了。新版把备注修好，却把未付款改成已付款。只看整单退步会得到 0。按默认规则，付款状态错一单就要拦截。两版结果均为构造样本。

用 Node.js 22+ 在仓库根目录逐条运行。第一条返回 `1`，第二条只修正第 17 条，返回 `0`。输入无效返回 `2`。

```sh
node acceptance/acceptance.mjs acceptance/orders.csv acceptance/rules.json
node acceptance/acceptance.mjs acceptance/corrected.jsonl acceptance/rules.json --format junit
```

- [规则文件](acceptance/rules.json)控制最少样本量、通过率、退步上限、关键错单上限和每个关键字段的参考覆盖率。每次最多 10,000 条，另有字符限制。
- [复核表](acceptance/expected.csv)按样本序号定位。评审看 [Markdown 摘要](acceptance/expected.md)，构建流程读取退出码和 [JUnit XML](acceptance/expected.xml)。请只使用脱敏样本，报告保留规则字段名。
- [单号验收](guides/order-id-check.mjs)可独立运行。两份字符串单号都能通过示例接口的格式检查，对照原始单号才能找出错号。
- 如果还需要定制表头、多业务线规则或接入既有流程，可用[企业需求单](https://agent-source-lab.whwebeb65.chatgpt.site/teams#contact)整理问题。定制服务不含在企业版价格内。

## 两版都答对了 10/12，哪两单退步了？

改完提示词，新版修好了两单，也把原本答对的两单改错了。总分没变。用 [12 条中文合成订单](guides/orders.jsonl) 跑一次 [A/B 回归检查](guides/order-regression.mjs)，可以按订单找到这四处变化。两版输出都是为教学构造的，不能用作真实模型跑分。

在仓库根目录用 Node.js 22+ 运行，无需联网或安装依赖。

```sh
node guides/order-regression.mjs guides/orders.jsonl
```

预期结果为旧版 **10/12**、新版 **10/12**，其中 **2 单退步，2 单修复**。示例特意保留退步，进程应返回 `1`。

### 不写代码也能找到新错项

[表格复核](https://agent-source-lab.whwebeb65.chatgpt.site/tools/ai-json?mode=sheet)中点击「试用这三单」，展开 A-001。这单两版都错，旧版抄错备注，新版修好备注却把未付款写成已付款。只看整单退步会漏掉这次变化。

- 在 Excel 或 WPS 中打开 [UTF-8 模板](guides/orders-template.tsv)，按「样本编号、参考.字段、旧版.字段、新版.字段」填表。长单号列应先设为文本。连表头一起粘贴，空格会保留，空单元格按空字符串处理。
- 表格按文本比较。要区分布尔值和字符串，请用 JSON 模式。[只测一份回答](https://agent-source-lab.whwebeb65.chatgpt.site/tools/ai-json?mode=one)可以先从一题开始。请勿把客户资料发到公开仓库。
- 想让每个新增差异路径都触发退出码 1，执行 `node guides/order-regression.mjs --fail-on-path guides/orders.jsonl`。父级结构变化也会改变路径，需结合字段含义复核。

### 换成自己的数据

在网页点「测两个模型」，复制不含答案的 12 道题。把两次回答分别保存为 before.jsonl 和 after.jsonl，每行包含字符串 id 和 JSON 值 output，然后运行 `node guides/order-regression.mjs guides/orders.jsonl before.jsonl after.jsonl`。程序按 id 对齐，漏号与重号都会报错。执行 `node --test order-regression.test.mjs` 可运行 10 项回归检查。

JSONL 每行放一个对象。`id` 标识用例，`source` 可选，用来记录原文。`expected`、`before`、`after` 分别填入标准答案、旧版输出和新版输出，直接使用 JSON 值，支持嵌套。下面这单把布尔值写成了字符串。

```json
{"id":"demo-01","source":"订单 0012，尚未付款","expected":{"id":"0012","paid":false},"before":{"paid":false,"id":"0012"},"after":{"id":"0012","paid":"false"}}
```

两版分别与标准答案逐字段精确比较。对象键的顺序无关，数组元素顺序、字段类型和值都必须一致。

| 退出码 | 含义 |
| --- | --- |
| `0` | 没有退步，仍可能存在两版都答错的订单 |
| `1` | 至少一单从正确变成错误，即使总分提高也会触发 |
| `2` | 数据有误，先检查输入文件 |

## AI 返回了 `"false"`，为什么订单显示已付款？

JavaScript 把非空字符串当作真值，所以 `Boolean("false")` 的结果是 `true`。在仓库根目录用 Node.js 22+ 运行[订单示例](guides/ai-json-order.mjs)，无需安装依赖或联网。

```sh
node guides/ai-json-order.mjs
```

| AI 输出 | 检查结果 |
| --- | --- |
| `{"paid":"false","amount":39,"note":"待核"}` | 缺少 `id`，`paid` 应为布尔值，多出 `note` |
| `{"id":"0012","paid":false,"amount":39}` | 结构通过，订单号保留前导零 |

这个单订单示例只核对字段和类型，实际付款状态还要向支付系统核实。

## 先在自己的电脑跑通两次 HTTP 请求

下载[免费试跑文件](guides/node-http-preview.mjs)，在文件所在目录运行 `node node-http-preview.mjs`。需要 Node.js 22+，脚本在临时本机端口发送两个固定请求，核对字符串 ID 的 HTTP 200 与数字 ID 的 HTTP 400，完成后退出。

[35 秒操作讲解](https://www.bilibili.com/video/BV12asD6SEH3/) · [下载页、运行说明和完整版清单](https://agent-source-lab.whwebeb65.chatgpt.site/products/integration-kit#http-preview)。视频使用 AI 辅助制作的原创图解与本机合成语音。

## 接口调试短视频

| B 站讲解 | 免费试用 |
| --- | --- |
| [JSON 长 ID 最后一位变了](https://www.bilibili.com/video/BV14jWV6GEsB/) | [在网页复现](https://agent-source-lab.whwebeb65.chatgpt.site/tools/json-id-string) |
| [同一个时间戳：秒和毫秒](https://www.bilibili.com/video/BV14jWV6GEag/) | [在网页复现](https://agent-source-lab.whwebeb65.chatgpt.site/tools/timestamp) |
| [中文转 Base64：先取 UTF-8 字节](https://www.bilibili.com/video/BV14jWV6GEvi/) | [在网页复现](https://agent-source-lab.whwebeb65.chatgpt.site/tools/base64?example=base64-cn) |

每条约 30 秒，使用公开测试数据、原创图解与本机合成语音，含 AI 辅助制作。

## URL 参数为什么少了一个 tag？

[中文教程](guides/url-parameters.md) · [English walkthrough](guides/url-parameters.en.md) · [一键运行网页预设](https://agent-source-lab.whwebeb65.chatgpt.site/tools/url.html?example=url-tags)。比较 `get`、`getAll` 和 `Object.fromEntries`，再复现查询串中加号与空格的差别，以及直接拼接 Base64 的问题。运行 `node guides/url-parameters-demo.mjs` 可核对 9 个断言；没有第三方依赖或网络请求。

[28 秒视频与完整文字稿](https://agent-source-lab.whwebeb65.chatgpt.site/guides/url-duplicates.html#url-video-title)已上线，也可在 [B站观看](https://www.bilibili.com/video/BV1nZna65Es4/)。含 AI 辅助制作、本机合成语音、原创排版与网页截图；网页端无需注册，附可选中文字幕。

## 网页更新：直接看见 JSON 数值风险

[免费 JSON 工具](https://agent-source-lab.whwebeb65.chatgpt.site/tools/json.html)现在会对比原始数字与浏览器数值表示，提示舍入、不安全整数、溢出、下溢及负零，并可定位输入。试试 `{"id":9007199254740993}`，再将 ID 改为字符串比较。首页快速体验和支持的浏览器代理也提供相同提醒。

这是网页体验的更新；本仓库示例接口保持原样。提醒不提供无损解析，不检测重复键，也不保证小数运算精确。[更新与范围说明](https://agent-source-lab.whwebeb65.chatgpt.site/updates.html#json-number-warnings)。

## 新增：把四个边界放进一条请求

[阅读可复制运行的教程：一条请求，四个数据边界](guides/request-boundaries.md)。从长 ID 字符串、明确时间单位、UTF-8 Base64 到重复查询参数，逐个核对输入含义。

教程也有 [English walkthrough](guides/request-boundaries.en.md)，包含同一份输入、可运行代码和预期结果。

也可以直接打开[免费可编辑预演](https://agent-source-lab.whwebeb65.chatgpt.site/cases/node-intake.html)，修改正常输入与反例，查看实际结果。需要整理好的 HTTP 服务、客户端和测试文件时，再看[独立工程包的文件清单与适用范围](https://agent-source-lab.whwebeb65.chatgpt.site/products/integration-kit.html)。免费示例不需要购买。

可直接取用[请求体 JSON](https://agent-source-lab.whwebeb65.chatgpt.site/data/intake-request.json)，整份粘贴到预演即可运行；[含预期结果的完整示例](https://agent-source-lab.whwebeb65.chatgpt.site/data/intake-example.json)用于核对输出，两者均免费。

## Run / 直接运行

需要 Node.js 22 或更新版本。没有第三方依赖，不需要 `npm install`。

```sh
node examples.mjs
npm test
```

## Four small problems / 四个容易踩的坑

### 1. 时间戳不能只看数字

```js
unixUtc(1000, 's')  // 1970-01-01T00:16:40.000Z
unixUtc(1000, 'ms') // 1970-01-01T00:00:01.000Z
```

单位应是输入合同的一部分。本例只接受安全整数，并明确拒绝缺少单位或超出 Date 范围的输入。

### 2. 中文先转字节，再做 Base64

```js
utf8Base64('你好')    // 5L2g5aW9
base64Utf8('5L2g5aW9') // 你好
```

Base64 是编码，不是加密。解码得到字节不等于得到有效 UTF-8；本例会拒绝 `/w==` 对应的无效 UTF-8。

### 3. URL 的重复参数别丢掉

```js
queryPairs('https://example.com/?tag=tools&tag=data')
// [['tag', 'tools'], ['tag', 'data']]
```

使用键值对数组保留顺序与重复值。查询参数中的 `+` 会变成空格，字面加号需要 `%2B`。

### 4. JSON 解析成功不代表数值无损

```js
JSON.parse('{"id":9007199254740993}').id   // 9007199254740992
JSON.parse('{"id":"9007199254740993"}').id // '9007199254740993'
```

不参与计算的长 ID，适合在上下游都约定为字符串。普通 JSON 格式化不能恢复已经损失的精度。

[57 秒实测讲解与完整文字稿](https://agent-source-lab.whwebeb65.chatgpt.site/guides/json-integers.html#json-video-title) 对照数字 ID、字符串 ID 与溢出数值。视频为真实网页截图和原创讲解排版，含 AI 辅助制作及合成语音；无需注册，可直接在网页免费复现。

## About the project / 关于源栈

源栈提供订单对比、长 ID 转换和 8 款基础浏览器工具，包括JSON、Unix 时间戳、Base64、URL 解析、SHA-256、长度、光子能量、频率与周期。输入在浏览器内处理，页面提供来源与适用范围；没有远程计算 API。

这个仓库提供独立的学习示例，完整网站源码与工程资料包不在这里发布。示例由 AI 辅助编写，已通过仓库内列出的 69 项测试。用于生产前，请按实际业务要求独立验证。

如需反馈，请提交与这些示例有关的 Issue，或到上方 B 站动态留言。引用这些原创例子时请注明源栈与具体版本。第三方规范适用其各自条款。

## Primary references / 参考来源

- [MDN: Unix time](https://developer.mozilla.org/en-US/docs/Glossary/Unix_time)
- [Node.js: Buffer and character encodings](https://nodejs.org/api/buffer.html)
- [MDN: URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
- [MDN: Number.MAX_SAFE_INTEGER](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER)

English: Reproducible examples for timestamp units, UTF-8/Base64, repeated URL parameters, and JSON number precision. The website offers free browser-local tools; this repository contains educational examples rather than a hosted API.
