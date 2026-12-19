# 两版都是 9/10，哪一单变了？

[在线对齐实验](https://whwebeb65-del.github.io/agentsource-examples/#zh) · [GitHub 下载试对包](https://github.com/whwebeb65-del/agentsource-examples/releases/download/v1.4.0/three-table-trial.zip) · [官网抽查版](https://agent-source-lab.whwebeb65.chatgpt.site/samples/three-table-trial.zip) · [查看试用范围](https://agent-source-lab.whwebeb65.chatgpt.site/teams#trial) · [一张合并表的免费验收工具](https://agent-source-lab.whwebeb65.chatgpt.site/tools/batch-acceptance)

GitHub v1.4.0 每表最多 10 条。官网新版可勾选大表抽查，每张表最多 1 万条、1 MB。只核对参考表前 10 单的一个字段，不足 10 单则全部选取。下方 SHA-256 只对应 v1.4.0。

三份 CSV 来自同一批合成订单。表头不同，行序不同。直接对比文件行号会把不同的订单配成一对。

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

可用脱敏 CSV 在本机试对，每表 1 到 10 条、最多 1 MB 和 256 列，仅核对一个字段。按文本精确匹配，先统一单位。参考值缺失时，即使两边都是空白，也要先补参考。若需要多字段、分渠道门槛、同批自动复验，可用[通用选项咨询试点](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=team-trial.yml)。公开讨论请勿附原表、内部标识、个人信息或凭据。

## Same score, different orders

[Compare by position and ID](https://whwebeb65-del.github.io/agentsource-examples/#en) or [download the offline trial](https://github.com/whwebeb65-del/agentsource-examples/releases/download/v1.4.0/three-table-trial.zip), extract the ZIP, and open `trial.html` in a modern browser. The interface is in Chinese. Use the first button to run the built-in example. To verify the fixtures yourself, select the three files above, map each ID and delivery column as shown, and run the comparison. Reference row 4 is fixed while row 7 regresses. Both versions match 9 out of 10 references. Change only T-007 in a copy of the candidate to 自提 and rerun for 10/10. Delete that row and check that the comparison rejects a missing ID.

Use de-identified UTF-8 CSV files only. The trial compares a single field across 1 to 10 rows per file, up to 1 MB and 256 columns each. Processing is local. Keep any public questions synthetic.

GitHub v1.4.0 ZIP SHA-256 `3b3e115a0329a001f9a5a300d954c9f3fae522fea20bd6cfe9030f69ad640131`
