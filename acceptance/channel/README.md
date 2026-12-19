# 1,000 单中只错一单，为什么要单独复跑这 10 单？

[中文交互案例](https://agent-source-lab.whwebeb65.chatgpt.site/tools/batch-acceptance?case=channel) · [两次验收报告](https://agent-source-lab.whwebeb65.chatgpt.site/cases/team-acceptance) · [51 秒视频](https://www.bilibili.com/video/BV1dAUJzQED3/) · [离线复跑 ZIP](https://agent-source-lab.whwebeb65.chatgpt.site/samples/channel-replay.zip)

## 在仓库根目录运行

需要 Node.js 22 或更新版本，不用安装依赖。

```sh
node acceptance/acceptance.mjs acceptance/channel/channel.csv acceptance/channel/rules.json
node acceptance/acceptance.mjs acceptance/channel/corrected.csv acceptance/channel/rules.json --format junit
```

| 输入 | 整单通过率 | 两版都错且有新增差异 | 退出码 |
| --- | --- | --- | --- |
| channel.csv | 9/10 | 1 | 1 |
| corrected.csv | 10/10 | 0 | 0 |

第一条命令返回 1 符合预期。请分别运行，避免使用第一条失败就提前退出的一串命令。2 表示输入或执行有误。

## 对照 R-997

这 10 行是从一批 1,000 条合成订单里预先合并、筛选出的渠道 B 子集。全表另外 990 条属于渠道 A，新版全部通过。此处仅运行渠道 B 的规则，每批至少 10 条，最低通过率 95%。样本数较小，这批里只要出现一个错误就低于门槛。该例演示规则的行为，不能推断真实模型在未来订单上的效果。

第 7 条数据的编号 R-997 对应原参考表第 997 条。旧版提取错了备注。新版把备注修对，却将履约方式从自提改成了配送。两次都错，所以整单从对到错的数量为 0。对比两个 CSV，只有这条的“新版.delivery”改变，规则文件完全相同。

实际接入时，先核对样本量和编号，再让所有必要分组及总体检查都通过。免费脚本每次读取一张已整理完的表。需要自动对齐三表时可以了解[离线团队试点与交付样本](https://agent-source-lab.whwebeb65.chatgpt.site/teams)。

## Reproduce the segment failure

Use Node.js 22+ to run the two commands above separately from the repository root. The first command intentionally exits with code 1. The second exits with 0. Code 2 means invalid input or execution failure.

The synthetic segment has 10 prejoined rows and a 95% minimum. The candidate fails one delivery field on the seventh row, R-997. A different field was already wrong in the previous version, so the count of newly failed orders is zero. Changing one cell brings the segment from 9/10 to 10/10. The full synthetic batch has 990 other passing rows, which raises the original aggregate to 999/1000.

Please reproduce any issue with synthetic data. Never post customer records, account details, secrets or internal screenshots.
