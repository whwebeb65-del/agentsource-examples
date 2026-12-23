# 这份报告验的是要上线的那个版本吗？

[切换合成候选](https://agent-source-lab.whwebeb65.chatgpt.site/teams#compare) · [完整示例报告](https://agent-source-lab.whwebeb65.chatgpt.site/samples/comparison-output.zip) · [免费单表验收](../README.md)

这批 1,000 条合成订单用同一张参考表、同一份旧版结果和同一套规则。评测程序指定候选 2 为上线目标。此目录的 `comparison.json` 就是 ZIP 里的同名文件，不需要安装依赖或下载原表。

| 候选 | 整单一致 | 本例判定 | 哪一项影响决策 |
| --- | --- | --- | --- |
| 1 | 999/1,000 | 拦截 | 渠道 B 仅 9/10，未达到 95% |
| 2 | 998/1,000 | 通过 | 仍有两条旧备注差异，付款及金额均正确，没有新增整单退步 |
| 3 | 999/1,000 | 拦截 | 付款状态出错，关键字段不允许出错 |

## 先在本机试错一次

在仓库根目录用 Node.js 22 或更新版本执行。终端若配置为出错即停，请单独运行第二条，它故意要求错误目标。

```sh
node acceptance/target/check-target.mjs 2 < acceptance/target/comparison.json
node acceptance/target/check-target.mjs 1 < acceptance/target/comparison.json
```

PowerShell 7 使用下面的命令。需要在每条命令后用 `$LASTEXITCODE` 查看状态。

```powershell
Get-Content -LiteralPath acceptance/target/comparison.json -Raw -Encoding utf8 | node acceptance/target/check-target.mjs 2
Get-Content -LiteralPath acceptance/target/comparison.json -Raw -Encoding utf8 | node acceptance/target/check-target.mjs 1
```

第一条返回 0。第二条返回 **2**。你期望验收候选 1，手里却是候选 2 的报告。报告里即使有其他版本通过，也不能拿来放行。运行 `node --test target.test.mjs` 可覆盖三种退出码。

| 退出码 | 含义 | 构建处理 |
| --- | --- | --- |
| 0 | 目标匹配且满足报告里的门槛 | 继续下一项检查 |
| 1 | 目标匹配，未满足门槛 | 停止发布，查看未达标项 |
| 2 | 目标不匹配、输入无效或汇总不一致 | 停止发布，先核对产物来源和配置 |

## 接入注意

从**构建配置**传入预期候选编号，不要从同一份报告反读参数。为每次构建创建独立目录，保留构建编号、输入来源、版本与候选编号的对应关系。未生成当次报告时停止，不要用旧文件。内部报告可能包含业务别名或字段名，请勿公开。

此脚本检查 1.0 版对照报告中指定目标、已列明的门槛、关键计数和分组合计的一致性。输入为不超过 16 MiB 的 UTF-8 JSON。它不读取客户订单，不调用模型，无法核实原始表、真实模型身份、规则是否完整或文件来源。请只处理来自可信构建任务的报告。示例规则只用于说明流程。

## Check the expected release target

A CI job is about to release candidate 1. A passing report arrives for the same 1,000 test orders. Should the job continue? Check which candidate the report actually evaluated before trusting its result.

Use Node.js 22+ in the repository root. The fixture contains aggregate results for synthetic orders. After downloading the example you can run it offline, with no package install or model credentials. Run the commands separately if your shell stops on errors.

**Bash or another POSIX shell**

```sh
node acceptance/target/check-target.mjs 2 < acceptance/target/comparison.json
echo "$?"
node acceptance/target/check-target.mjs 1 < acceptance/target/comparison.json
echo "$?"
```

**PowerShell 7**

```powershell
Get-Content -Raw -Encoding utf8 acceptance/target/comparison.json | node acceptance/target/check-target.mjs 2
$LASTEXITCODE
Get-Content -Raw -Encoding utf8 acceptance/target/comparison.json | node acceptance/target/check-target.mjs 1
$LASTEXITCODE
```

**Compare the two runs**

| Expected candidate | Report target | Exit | Decision |
| --- | --- | --- | --- |
| 2 | 2 | 0 | Candidate 2 passes the configured checks. |
| 1 | 2 | 2 | Stop. The passing report belongs to another candidate. |

Exit 1 means the target matches but fails a release rule. Exit 2 can also mean the input is invalid. Run `node --test target.test.mjs` to see both failure modes. The exercise only checks aggregate consistency within this v1.0 report format.

**Why the higher scores lost.** Candidate 2 matches 998 of 1,000 orders. Candidate 1 matches 999 but falls below the minimum for a small channel. Candidate 3 also matches 999 but gets a payment status wrong. Changing the expected index does not re-evaluate a candidate. A different release needs its own report.

Pass the expected index from your build configuration, independently of the report. This check cannot verify the underlying orders, model identity, intended policy or provenance. Keep real reports private.

[Compare the synthetic candidates](https://agent-source-lab.whwebeb65.chatgpt.site/teams#compare) · [Share your two runs or ask about CI and team pilots](https://github.com/whwebeb65-del/agentsource-examples/issues/new?template=team-trial.yml). The final dropdown is optional. Choose an outcome only after running both checks. GitHub issues are public. Please leave out reports and company details.
