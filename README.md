# DeepSeek Harness · 模型请求并发

为 **DeepSeek Harness** 的每个模型服务商（Provider）管理请求并发。普通聊天和上下文摘要等请求按 Provider 排队。服务正常时逐步提高并发，遇到限流或过载时自动降额冷却。打开侧栏即可查看实际并发、运行中请求和排队数量。

[快速开始](#快速开始) · [并发规则](#并发规则) · [默认参数](#默认参数) · [开发](#开发)

![Harness 侧栏中的模型请求并发页面，显示测试 Provider 的实时请求状态和高级参数](docs/provider-concurrency.png)

*截图使用本地测试 Provider。*

## 快速开始

插件适配 **DeepSeek Harness Desktop 0.2.2-rc.5**。从 [GitHub Releases](https://github.com/YimingLUVICK/dsh-provider-concurrency/releases) 下载 `.tgz`，在 Harness 的「插件」页添加并启用。也可在 DSH Market 搜索 `dsh-provider-concurrency`，以社区目录的收录状态为准。

从源码打包需要 **Node.js 24+**。在 Windows PowerShell 中运行以下命令。

```powershell
git clone https://github.com/YimingLUVICK/dsh-provider-concurrency.git
cd dsh-provider-concurrency
npm.cmd run package
(Resolve-Path .\dist\dsh-provider-concurrency-0.1.0.tgz).Path
```

1. 在 Harness 的「插件」页添加上一步输出的安装包路径，并启用插件。若 Harness 提示重启，重启后加载。
2. 从侧栏打开「模型请求并发」，在「全局默认」设置各 Provider 默认沿用的参数。
3. 单击一个 Provider，选择「跟随默认」「自定义」或「关闭」，然后保存。

如果已安装与桌面版匹配的 `dsh` CLI，也可以在退出 Harness Desktop 后，从仓库根目录安装。

```powershell
dsh plugin --profile desktop add (Resolve-Path .\dist\dsh-provider-concurrency-0.1.0.tgz).Path
```

## 并发规则

同一个 Harness 进程内，同一 Provider 的不同模型、会话和工作区共享一条先进先出队列。比如给 Provider A 和 B 分别设置 2 路和 4 路，A 下的两个模型合计最多运行 2 路，B 可以同时运行自己的 4 路。

| 场景 | 队列行为 |
| --- | --- |
| 首次收到请求 | 从初始并发和并发上限中的较小值开始。 |
| 连续成功达到设定次数 | 当前额度加 1，直到配置的上限。 |
| 服务商限流或过载 | 当前额度减半，最低 1 路。冷却期间暂停放行，优先采用服务商给出的有效等待时间。 |
| 不同会话在观察窗口内先后出现连接失败或流超时 | 对相应 Provider 降额冷却。 |
| 运行中调低上限 | 已开始的请求继续。运行数低于新上限后，恢复放行。 |
| 请求取消 | 排队中取消会移出队列，已放行的请求在流结束时归还名额。 |

请求超时和重试沿用 Harness 的策略，RPM 和 TPM 仍遵循服务商规则。各 Harness 实例和独立 Worker 分别管理自己的并发。

## 默认参数

| 设置 | 默认值 | 作用 |
| --- | ---: | --- |
| 并发上限 | 12 路 | 单个 Provider 的并发上限。 |
| 初始并发 | 6 路 | 队列开始工作时的额度。 |
| 每次提额所需连续成功数 | 6 次 | 连续成功达到该次数时增加 1 路。 |
| 默认冷却时间 | 30 秒 | 服务商未提供有效等待时间时采用。 |
| 传输异常观察窗口 | 60 秒 | 判定不同会话的传输异常是否集中发生。 |

配置保存在当前 profile 的 `provider-concurrency.json` 中。插件重启后会读取配置，运行状态重新统计。API 地址、模型和密钥继续在 Harness 的模型设置中管理。

## 开发

```powershell
npm.cmd test
npm.cmd run package
```

| 模块 | 职责 |
| --- | --- |
| [`src/host.mjs`](src/host.mjs) | 接入 Harness 的模型流与设置接口。 |
| [`src/queue.mjs`](src/queue.mjs) · [`src/feedback.mjs`](src/feedback.mjs) | 管理队列、并发升降和错误反馈。 |
| [`src/settings.mjs`](src/settings.mjs) | 校验并保存每个 profile 的配置。 |
| [`src/client.cjs`](src/client.cjs) | 注册侧栏入口，展示状态和参数表单。 |
| [`test/control.test.mjs`](test/control.test.mjs) | 覆盖 Provider 隔离、取消、冷却、配置更新和持久化。 |

## 发布

提交 `package.json` 中的新版本后，推送同名的版本标签（例如 `v0.1.1`）。GitHub Actions 会运行测试、打包并发布带 `.tgz` 的 Release。

如需同时发布 npm，先在 npm 包设置中将本仓库的 `release.yml` 注册为 [Trusted Publisher](https://docs.npmjs.com/trusted-publishers/)，再将 GitHub Actions 仓库变量 `PUBLISH_TO_NPM` 设为 `true`。
