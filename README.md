# 模型请求并发

DeepSeek Harness 桌面插件，兼容基线为 **0.2.2-rc.5**。从侧栏打开「模型请求并发」，可配置全局默认值，也可让单个 Provider 跟随默认、自定义或关闭控制。插件启停由 Harness 的插件管理负责。

同一个 Harness 实例内，同一 Provider 的模型请求按到达顺序共享名额。会话、模型和工作区各异时仍共用该 Provider 的队列。其他 Provider、独立 Worker 和独立 Harness 实例各自管理请求。请求重试及超时沿用 Harness 现有策略。

| 参数 | 默认值 |
| --- | ---: |
| 并发上限 | 12 路 |
| 初始并发 | 6 路 |
| 每次提额所需连续成功数 | 6 次 |
| 默认冷却时间 | 30 秒 |
| 传输异常观察窗口 | 60 秒 |

运行中降低上限时，已开始的请求继续。被明确限流、服务过载，或不同会话集中出现传输故障时，当前额度减半并冷却。排队请求取消后立即移出队列。设置按 profile 写入其目录下的 `provider-concurrency.json`。

## 安装

安装包可用 Node.js 24+ 在仓库内生成。

```powershell
npm.cmd test
npm.cmd run package
```

在桌面版的「插件」页面添加 `dist/dsh-provider-concurrency-0.1.0.tgz` 的绝对路径并启用。需要重启时，按 Harness 的提示重启。也可用与 Desktop 匹配的 DSH CLI 安装，操作前退出桌面应用。

```powershell
dsh plugin --profile desktop add "E:\Projects\dsh-provider-concurrency\dist\dsh-provider-concurrency-0.1.0.tgz"
```

## 源码

- `src/host.mjs` 接入 Harness 的 `llm/stream` 和桌面侧栏的设置接口。
- `src/queue.mjs` 负责 FIFO、取消、实时调整和冷却。
- `src/feedback.mjs` 将宿主的流结果映射到队列反馈。
- `src/settings.mjs` 负责配置校验和持久化。
- `src/client.cjs` 是由 Harness 加载的设置页。
