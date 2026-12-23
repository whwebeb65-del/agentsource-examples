# AgentSource Examples

**[Free replay in Chinese · Would you ship if both runs scored 999/1,000?](https://agent-source-lab.whwebeb65.chatgpt.site/pilot)** Find the new error in a synthetic order batch, then see why the corrected version passes.

[Try three de-identified CSVs locally](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#try) to check one field on 1–10 orders by ID. [Optional public feedback](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=pilot-feedback.yml) uses fixed choices. Keep orders and files private.

[Compare two sets of order extractions in your browser](https://agent-source-lab.whwebeb65.chatgpt.site/tools/ai-json) · [Free browser tools](https://agent-source-lab.whwebeb65.chatgpt.site/en/) · [中文说明](README.md)

**Free examples and the paid edition.** This repository and its releases remain free to download. [AgentSource Team 1.0.0](https://agent-source-lab.whwebeb65.chatgpt.site/teams) adds an offline three-table workbench, per-channel rules, repeat checks that separate fixes from new errors, and a CLI for comparing 2–8 candidates. The full package is sold separately.

[Buy on Afdian · CNY 199 once](https://afdian.com/item/456c328efeb411f183f7525400c8052f) for ongoing internal use of this version by one buyer or one organization, up to five users. Includes 30 days of help with downloads, startup and the included examples. The product and order instructions are in Chinese. See the listing for terms.

[Ask about the team workflow](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=team-trial.yml) in a public issue. Select a generic scenario only. Never include company details, credentials, real records or contact information.

## Did CI check the candidate you intend to ship?

One candidate passes with 998 correct orders. The other two each match 999 but violate a segment or payment rule. [Run the local report check](acceptance/target/README.md#check-the-expected-release-target) to see how an unexpected target stops the build. Uses synthetic aggregates, Node.js 22+ and no dependencies.

## Which order changed when both scores stayed at 9/10?

[Interactive alignment lab](https://whwebeb65-del.github.io/agentsource-examples/#en) · [Offline three-CSV trial](https://github.com/whwebeb65-del/agentsource-examples/releases/download/v1.5.0/three-table-trial.zip) · [Column mapping, fixtures and expected results](acceptance/three-tables/README.md)

Open `trial.html` and choose **试试 100 单乱序表**. In the first ten reference IDs, both versions match 9/10. Order 4 is fixed and order 7 regresses. What happened to order 53?

Run `node acceptance/three-tables/sampling-demo.mjs` from the repository root. The same synthetic fixture scores 99/100 before and 98/100 after. The `missed` array shows which regression the first ten IDs missed. This demo accepts no files or model keys.

The [online trial](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#try) and offline HTML are in Chinese. Each handles three de-identified UTF-8 CSVs locally, up to 1 MB and 256 columns per file. Default mode checks 1–10 rows. Sampling accepts up to 10,000 rows per file and checks one field for the first ten reference IDs only. For complete three-table reruns or per-channel release rules, [see how the team workbench works](https://agent-source-lab.whwebeb65.chatgpt.site/teams#workbench).

In browsers with WebMCP, call `agentsource_check_alignment` with `{"variant":"original","mode":"id"}`. Switch just the mode to `"position"` and both counts fall from 9 to 1. Set the variant to `"missing"` to get null scores. The controls and read-only action use the same local function. Run `node --test alignment.test.mjs` to check the fixtures against the CSV files.

## Both orders match, yet the release is blocked

Both predictions match a blank reference on the second order. Only one payment label has usable evidence. Fill that label, then fix the prediction and watch the result change.

[Reproduce all three decisions](acceptance/coverage/README.md) · [Step through the example](https://agent-source-lab.whwebeb65.chatgpt.site/teams#coverage)

## A 99.9% aggregate can hide a 90% segment

[Run the 10-row example](acceptance/channel/README.md) · [Change one delivery field online](https://agent-source-lab.whwebeb65.chatgpt.site/tools/batch-acceptance?case=channel) · [Download sample review reports](https://agent-source-lab.whwebeb65.chatgpt.site/samples/team-output.zip)

The segment has a 95% threshold. Run the original and corrected fixtures with the same policy. Both use synthetic orders and the existing offline runner. [Report feedback with a synthetic fixture](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=acceptance.md).

## Block a release even when accuracy rises from 97% to 99%

[Try the batch review](https://agent-source-lab.whwebeb65.chatgpt.site/tools/batch-acceptance) · [Input and policy guide in Chinese](acceptance/README.md) · [Offline browser tool](https://agent-source-lab.whwebeb65.chatgpt.site/samples/order-review.zip)

In 100 synthetic orders, the previous version gets the note on row 17 wrong. The replacement fixes the note but marks an unpaid order as paid. Row-level regressions stay at zero. Requiring zero critical-field errors catches the change.

Run these commands separately from the repository root with Node.js 22+. The first run exits with `1` for a blocked release. Correcting only the payment flag makes the second run exit with `0`. Invalid inputs exit with `2`.

```sh
node acceptance/acceptance.mjs acceptance/orders.csv acceptance/rules.json
node acceptance/acceptance.mjs acceptance/corrected.jsonl acceptance/rules.json --format junit
```

The [policy](acceptance/rules.json) checks minimum sample count, pass rate, regressions, critical errors and reference coverage per key. Compare up to 10,000 records within the character limits. CSV and TSV preserve cell text. JSONL compares typed values. Reports include rule field names and use row numbers for review. Use de-identified inputs.

[Review CSV](acceptance/expected.csv) · [Markdown summary](acceptance/expected.md) · [JUnit XML](acceptance/expected.xml) · [Local ID check over loopback HTTP](guides/order-id-check.mjs)

## Both versions scored 10/12. Which two orders regressed?

A prompt change fixed two orders and broke two that used to pass. The total stayed flat. Run the [A/B regression check](guides/order-regression.mjs) on [12 synthetic Chinese orders](guides/orders.jsonl) to find all four changes by order. Both sets of outputs are illustrative and say nothing about the performance of a real model.

Run from the repository root with Node.js 22+. The check works offline without dependencies.

```sh
node guides/order-regression.mjs guides/orders.jsonl
```

Expect **10/12 before**, **10/12 after**, **2 regressions** and **2 fixes**. The sample deliberately includes regressions, so the process exits with code `1`.

### Try the spreadsheet example

Open [spreadsheet review](https://agent-source-lab.whwebeb65.chatgpt.site/tools/ai-json?mode=sheet) and select **试用这三单**. Order A-001 fails both times. The new response fixes the note but changes an unpaid order to paid. An order-level regression count alone misses this change.

- Open the [UTF-8 TSV template](guides/orders-template.tsv) in a spreadsheet. Set long identifiers to text before typing. Paste the complete range with Chinese headers. Whitespace is significant and blank cells are empty strings.
- The sheet compares text. Use [single response mode](https://agent-source-lab.whwebeb65.chatgpt.site/tools/ai-json?mode=one) to check typed JSON values. Keep customer data out of public issues.
- Run `node guides/order-regression.mjs --fail-on-path guides/orders.jsonl` to exit with code 1 for any newly differing path. Changes to a parent object can also change the paths. Review the underlying values.

### Use your own data

The browser tool supplies a blind prompt for all 12 cases. Save the two responses as before.jsonl and after.jsonl with a string id and an output value per line. Run `node guides/order-regression.mjs guides/orders.jsonl before.jsonl after.jsonl`. Matching uses IDs and rejects missing or duplicate records. Run the ten regression tests with `node --test order-regression.test.mjs`.

Write one JSON object per line in a JSONL file. Use `id` for the case identifier and optionally include the original text in `source`. Supply the reference answer, old output and new output as JSON values in `expected`, `before` and `after`. Nested objects and arrays are supported. This order regressed because the new output quoted a boolean.

```json
{"id":"demo-01","source":"订单 0012，尚未付款","expected":{"id":"0012","paid":false},"before":{"paid":false,"id":"0012"},"after":{"id":"0012","paid":"false"}}
```

Each output is checked against the reference field by field. Object key order is ignored. Array order, types and values must match exactly.

| Exit code | Meaning |
| --- | --- |
| `0` | No regressions. Existing failures can remain. |
| `1` | At least one previously correct order failed, even if the total improved. |
| `2` | Invalid data. Check the input file. |

## Why did `"false"` make the order look paid?

JavaScript treats every nonempty string as truthy, so `Boolean("false")` returns `true`. Run the [order example](guides/ai-json-order.mjs) from the repository root with Node.js 22+. It runs offline with no dependencies.

```sh
node guides/ai-json-order.mjs
```

| AI output | Result |
| --- | --- |
| `{"paid":"false","amount":39,"note":"待核"}` | Missing `id`, wrong type for `paid`, unexpected `note` |
| `{"id":"0012","paid":false,"amount":39}` | Shape accepted, leading zeros preserved |

This single-order check covers keys and types. Verify actual payment status with your payment provider.

## Run two HTTP requests on your computer

Download the [free single-file demo](guides/node-http-preview.mjs) and run `node node-http-preview.mjs` in its directory with Node.js 22+. It starts a temporary loopback server, sends two fixed requests, checks HTTP 200 for a string ID and HTTP 400 for a numeric ID, then exits.

[Chinese video walkthrough](https://www.bilibili.com/video/BV12asD6SEH3/) · [Download instructions and full kit contents](https://agent-source-lab.whwebeb65.chatgpt.site/products/integration-kit#http-preview). The video uses AI-assisted original graphics and local synthetic narration.

## Short debugging demos

| Chinese video on Bilibili | Free example |
| --- | --- |
| [JSON long IDs lose their last digit](https://www.bilibili.com/video/BV14jWV6GEsB/) | [Try the browser tool](https://agent-source-lab.whwebeb65.chatgpt.site/tools/json-id-string) |
| [Seconds versus milliseconds](https://www.bilibili.com/video/BV14jWV6GEag/) | [Try the browser tool](https://agent-source-lab.whwebeb65.chatgpt.site/tools/timestamp) |
| [Base64-encoding Chinese text with UTF-8](https://www.bilibili.com/video/BV14jWV6GEvi/) | [Try the browser tool](https://agent-source-lab.whwebeb65.chatgpt.site/tools/base64?example=base64-cn) |

Each video is about 30 seconds, with public sample data, AI-assisted original graphics and local synthetic narration. The browser tools use Simplified Chinese.

## Walkthrough: why did one query parameter disappear?

[English guide](guides/url-parameters.en.md) · [中文教程](guides/url-parameters.md) · [Open the browser preset](https://agent-source-lab.whwebeb65.chatgpt.site/tools/url.html?example=url-tags). Compare `get`, `getAll`, and `Object.fromEntries`, then reproduce plus-to-space decoding and direct Base64 interpolation. Run `node guides/url-parameters-demo.mjs` for 9 assertions, with no dependencies or network requests.

A [28-second Chinese video and transcript](https://agent-source-lab.whwebeb65.chatgpt.site/guides/url-duplicates.html#url-video-title) is available without registration, with optional Chinese captions. Also [watch on Bilibili](https://www.bilibili.com/video/BV1nZna65Es4/). The video uses AI-assisted original graphics, actual webpage screenshots, and local synthetic narration.

## Website update: visible JSON number warnings

The [free JSON tool](https://agent-source-lab.whwebeb65.chatgpt.site/tools/json.html) now compares raw numeric tokens with the browser's serialized number representation. It flags rounding, unsafe integers, overflow, underflow and negative zero, and can select the original token. Try `{"id":9007199254740993}`, then quote the ID and compare. The homepage lab and compatible browser agents receive the same diagnostics. The interface is in Simplified Chinese.

This is a website update; this repository's example APIs are unchanged. The warnings do not provide lossless parsing, duplicate-key detection or a guarantee of decimal arithmetic precision. [Release details and scope](https://agent-source-lab.whwebeb65.chatgpt.site/updates.html#json-number-warnings).

## New: one request, four boundaries

Try the [free editable request preview](https://agent-source-lab.whwebeb65.chatgpt.site/cases/node-intake.html): preserve a long string ID, declare timestamp units, decode UTF-8 Base64, and retain repeated query parameters. The preview and copyable walkthroughs in [English](guides/request-boundaries.en.md) and [Chinese](guides/request-boundaries.md) are free. The browser interface is currently in Simplified Chinese.

Use the free [request-body JSON](https://agent-source-lab.whwebeb65.chatgpt.site/data/intake-request.json) to paste a complete runnable input into the preview. The separate [request-and-expected-result fixture](https://agent-source-lab.whwebeb65.chatgpt.site/data/intake-example.json) is for checking the output; paste only its `request` property if using that file as input.

For developers who want organized local files, the [separate kit page](https://agent-source-lab.whwebeb65.chatgpt.site/products/integration-kit.html) lists a Node.js HTTP server, client, 15 integration tests, eight utility modules and 64 base cases. The listed price is CNY 29 for one delivery via Afdian, which requires login. It is local learning material, without a hosted API, authentication, database or production security audit. No purchase is required to use this repository or the browser preview.

## Run locally

Use Node.js 22 or later. There are no third-party dependencies and no installation step.

```sh
node examples.mjs
npm test
```

The repository includes 69 tests. The examples are educational and AI-assisted; passing these tests is not a production audit.

## Import the examples

```js
import {unixUtc, utf8Base64, base64Utf8, queryPairs} from './examples.mjs';

unixUtc(1000, 's');  // 1970-01-01T00:16:40.000Z
unixUtc(1000, 'ms'); // 1970-01-01T00:00:01.000Z

utf8Base64('你好');      // 5L2g5aW9
base64Utf8('5L2g5aW9'); // 你好

queryPairs('https://example.com/?tag=tools&tag=data');
// [['tag', 'tools'], ['tag', 'data']]
```

Timestamp units are required. The example accepts safe integer values and rejects invalid or out-of-range dates. The Base64 decoder checks padding, unused bits, and UTF-8 validity. URL parameters remain an ordered array so repeated keys survive; a query-string `+` is a space, while `%2B` is a literal plus sign.

## Valid JSON can still change a number

```js
JSON.parse('{"id":9007199254740993}').id;   // 9007199254740992
JSON.parse('{"id":"9007199254740993"}').id; // '9007199254740993'
```

A long identifier that is not used in calculations can be represented as a string by agreement across the entire data path. Converting an already-rounded number to a string cannot recover its original digits.

[Watch the 57-second comparison and read the transcript](https://agent-source-lab.whwebeb65.chatgpt.site/guides/json-integers.html#json-video-title): numeric IDs, string IDs, and numeric overflow. The Chinese video combines actual webpage screenshots with original explanatory graphics, AI-assisted composition, and synthetic narration. The browser tool is free and requires no registration.

## The website

AgentSource provides an order comparison lab, a long ID converter and eight free browser-local utilities with documented rules, sources and limits. The English page is an overview; full tool interfaces and guides are currently in Simplified Chinese. Preset links contain public example IDs rather than visitor input.

In compatible browsers, an open tool page also exposes a WebMCP calculation action. It uses the same validated, visible form workflow. The website does not offer a remote calculation API. [Read the browser-agent guide](https://agent-source-lab.whwebeb65.chatgpt.site/agents.html).

This repository contains independent learning examples. It does not include the complete website source or the separate engineering kit. For reproducible issues with these examples, use this repository's Issues. Attribute AgentSource and the relevant version when citing the original examples; third-party references retain their own terms.

## Primary references

- [MDN: Unix time](https://developer.mozilla.org/en-US/docs/Glossary/Unix_time)
- [Node.js: Buffer and character encodings](https://nodejs.org/api/buffer.html)
- [MDN: URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
- [MDN: Number.MAX_SAFE_INTEGER](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER)
