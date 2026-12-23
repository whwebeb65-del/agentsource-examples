# 抽查都是 9/10，为什么漏掉了第 53 单？

[下载三表离线试对包 v1.5.0](https://github.com/whwebeb65-del/agentsource-examples/releases/download/v1.5.0/three-table-trial.zip) · [官网直接试对](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#try) · [在线对齐实验](https://whwebeb65-del.github.io/agentsource-examples/#zh)

解压打开 `trial.html`，点「试试 100 单乱序表」。工具取参考表前 10 个编号，在乱序的旧版和新版表中查找同一批订单，只核对配送方式。第 53 单在未评分的 90 单里。

| 合成数据范围 | 旧版一致 | 新版一致 | 已修正 | 新增差异 |
| --- | --- | --- | --- | --- |
| 抽查前 10 单 | 9/10 | 9/10 | 第 4 单 | 第 7 单 |
| 对照全部 100 单 | 99/100 | 98/100 | 第 4 单 | 第 7、53 单 |

在仓库根目录用 Node.js 22+ 运行下列命令，可对照两行结果。脚本只运行固定的合成样例，不接受客户文件或其他输入。

```sh
node acceptance/three-tables/sampling-demo.mjs
```

输出中 `firstTen` 是抽查结果，`all` 是完整对照，`missed` 应为 `["T-053"]`。

## 用随包的 10 单复现列映射

随包的三份 CSV 与本目录一致，各有 10 单。100 单示例内置在网页里。三份表的表头和行序各不相同，直接按行号比较会配错订单。

1. 解压后打开 `trial.html`。点击“运行 10 单示例”，查看置顶的两行变化。
2. 点“清空”，依次选择本目录的三份 CSV。按下表选择列，点击“按编号核对”。
3. 参考表第 4 单从自提改回配送，第 7 单却把自提改成了配送。两次对比都只错一单。

| 文件 | 编号列 | 核对字段 |
| --- | --- | --- |
| [reference.csv](reference.csv) | 样本编号 | 配送方式 |
| [before.csv](before.csv) | order_key | method |
| [after.csv](after.csv) | 记录号 | 履约 |

| 参考序号 | 合成编号 | 参考 | 旧版 | 新版 | 结论 |
| --- | --- | --- | --- | --- | --- |
| 7 | T-007 | 自提 | 自提 | 配送 | 新增差异 |
| 4 | T-004 | 配送 | 自提 | 配送 | 已修正 |

**自己验证一次。** 复制一份 `after.csv`，只把 `T-007,配送` 改为 `T-007,自提`，重新选择新版和两列。新版应为 10/10。再从副本删掉这一行并重新选列，应提示缺少一个编号，旧报告消失。

## 免费试对和团队试点

免费版可在本机选取三份脱敏 UTF-8 CSV。默认每表 1–10 条，使用相同的编号集合。v1.5.0 勾选大表抽查后，每表最多 1 万条，仍只核对参考表前 10 单的一个字段，不足 10 单时全选。每表最多 1 MB、256 列。编号必须唯一且非空，缺少抽中的编号会停止评分。按文本精确匹配，请先统一单位、补齐参考值。

已有一张合并表可用[免费单表验收](https://agent-source-lab.whwebeb65.chatgpt.site/tools/batch-acceptance)。三表整批对齐、多字段复核、按渠道设限和同批自动复验属于[团队试点](https://agent-source-lab.whwebeb65.chatgpt.site/teams)，离线试对包不含团队程序。

可自愿使用[官网反馈入口](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#feedback)或 [GitHub 公开反馈表](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=pilot-feedback.yml)。运行内置或随包的三表示例时，请在 GitHub 表单中选择「三表配套样例」。未试用也可咨询。请勿附上订单、公司信息、联系方式或内部文件。

## What did the first ten orders miss?

[Download v1.5.0](https://github.com/whwebeb65-del/agentsource-examples/releases/download/v1.5.0/three-table-trial.zip), extract the ZIP and open `trial.html`. Select **试试 100 单乱序表** in the Chinese interface. The trial looks up the first ten reference IDs in two shuffled exports. Both versions match 9/10. Order 4 is fixed and order 7 regresses. The full synthetic comparison finds a second regression on order 53. Matches drop from 99/100 to 98/100.

Run `node acceptance/three-tables/sampling-demo.mjs` from the repository root with Node.js 22+ to compare `firstTen` and `all`. Expect `["T-053"]` under `missed`. The script uses fixed synthetic orders only and accepts no customer input.

[Compare by position and ID](https://whwebeb65-del.github.io/agentsource-examples/#en) or load the three bundled 10-row CSVs using the column mapping above. To verify the fix, change T-007 to 自提 in a copy of `after.csv` and rerun for 10/10. Delete that row to check that scoring stops.

The free local trial checks one field on 1–10 orders. Use de-identified UTF-8 CSVs, up to 1 MB and 256 columns each. Sampling mode accepts up to 10,000 rows per file but scores only the first ten reference IDs. Full three-file checks across multiple fields, per-channel thresholds and automated retests are separate team pilot features.

[Site feedback](https://agent-source-lab.whwebeb65.chatgpt.site/pilot#feedback) and the [public GitHub form](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=pilot-feedback.yml) are optional. Choose “Sample CSVs” on GitHub for the built-in and bundled three-table examples. You can ask before trying. Keep business data and contact details private.

## 下载校验 · ZIP SHA-256

| GitHub 版本 / Release | `three-table-trial.zip` SHA-256 |
| --- | --- |
| v1.5.0 · 支持大表抽查 / Sampling | `23d788126dfb6bb53f3ce6a47f92166da2d7dea38fbfd9dfede695594bc7886c` |
| [v1.4.0](https://github.com/whwebeb65-del/agentsource-examples/releases/download/v1.4.0/three-table-trial.zip) · 每表最多 10 单 / 10 rows per file | `3b3e115a0329a001f9a5a300d954c9f3fae522fea20bd6cfe9030f69ad640131` |
