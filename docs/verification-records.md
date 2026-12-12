# 历史源码验证记录

[文档入口](./README.md) · [验证范围](./verification.md) · [发布验收](./release-acceptance.md)

本页按时间保存 2026-10-29 前后在维护者本机完成的单次源码验证记录。它们说明当时的环境、模型身份和结论边界，不代表当前代码或任何发行包的状态；当前结论与缺口以[验证范围](./verification.md)为准。新的单次记录优先放入 PR、CI artifact 或对应版本的发布说明，不再追加到本页。

## MTP 源码接入验证

2026-10-29 本机验证基于 `c2fa21e4ce4e02c192322c60a0f0246a54830aaf` 加 MTP 工作区变更，环境为 M5 Pro / 64 GiB、Python 3.12.13、MLX 0.32.1、MLX-VLM 0.6.14。主模型为上述 Qwen3.8 27B Uncensored 4-bit；配套 `mtp` 来自同仓库 revision `a92a9d3492320048ca96924262d158f75ab5ce8b`，权重 SHA-256 为 `c32e7deb5a95b551be1c24fc8576df7e130fef67e79ff7c4071e4f14d9aa9760`。

隔离数据库的源码 Supervisor/Worker 已通过配置开关、块长 3/4、HTTP/SSE 与持久化、多轮 APC 命中、重新生成、重启、取消恢复和结构化工具调用。温度 0.7 的首轮测试暴露上游 `random.state` 赋值不兼容；改用已有的带种子采样入口后通过。单次同题 256-token 参考测量为普通模式 17.35 tok/s、MTP 3 为 30.40、MTP 4 为 33.03；关闭后为 17.76。3300-token 请求复用 3223 token，命中首字约 0.35 秒。这里不是严格同 token 输出或多轮性能统计，不能外推为稳定加速倍数。

后续真机补测确认：损坏草稿加载返回 `MTP_LOAD_FAILED`，恢复正确配置后可继续生成；Coding 温度 0.2 的工具调用，以及温度 0.7 的取消后恢复均通过，两组隔离 Supervisor 正常退出。源码检查、完整自动化测试与 Web 构建通过；测试最初受 localhost 沙箱限制的 7 项已在允许本机端口的环境重跑通过，Python AST 检查使用项目要求的 Python 3.12。

本机原始脚本与报告保存在未入库的 `.build/`，没有公开 CI 或发行包证据。已有引擎探针发现部分贪心输出与普通模式不同，原因尚未确认，因此默认关闭并标记实验性。图片加速未启用；完整 Pi 文件工具闭环、长期稳定性、原生设置界面和冻结发行包尚未验收。自动化回归覆盖配置持久化/恢复、加载拒绝、取消清理、目录引用保护和界面设置状态，但这些替身测试不证明模型质量。

## 统一草稿开关与 DFlash2 源码验证

2026-10-29 基于同一 `c2fa21e4ce4e02c192322c60a0f0246a54830aaf` 加当前 MTP/DFlash2 工作区变更，在上述 M5 Pro / 64 GiB 环境验证。没有升级运行依赖：Python 3.12.13、MLX 0.32.1、MLX-VLM 0.6.14、MLX-LM 0.29.1。DFlash2 为 `incoai/Qwen3.8-27B-DFlash2` revision `015e795645c74b1a0eeef3b570031fb62e769bc5`，权重 SHA-256 `67fc76d68dc5a9415511a4f394ef744d67510cd20e93b37cc2cc7d28e4bab65c`；本地严格加载后在内存中量化为 4bit/group64。

源码 EngineSession 验证通过自动分流、温度 0/0.2/0.7 的 DFlash2 生成、长输入、取消后恢复、关闭后普通生成和原始目标层恢复。短代码样本的 MLX 峰值约 18.4 GiB，长输入样本约 20.7 GiB；预填充不再保留逐 token 回滚状态。此数据不代表任意上下文的上限，也不能用样本端到端耗时替代公平吞吐对照。

隔离临时资料库的真实 HTTP/SSE 验证通过开关持久化、自动模式下 MTP 聊天缓存（复用 1736 token）、DFlash2 Coding 温度 0.2/0.7 的结构化工具调用、DFlash2 聊天、取消恢复、关闭回退、损坏权重的 `DRAFT_LOAD_FAILED`、重新配置后恢复和 Worker 重启。测试 Supervisor 正常退出。首次验收在比较 `/var` 与 `/private/var` 临时目录时出现测试断言失败；规范化测试路径后重跑通过。所有输入均为合成资料，不修改个人资料库。

`pnpm check`、`pnpm test`、`pnpm build web` 通过；Python AST 检查使用 Python 3.12，Node 22.23.1。完整测试包括前端 373 项、Runtime 381 项及 Coding/验收工具/命令入口回归。最初新增 UI 测试存在 Modal stub 和 fixture 参数问题，修正后完整测试与类型检查通过。Web 构建仍有大分包提示。没有新增依赖，第三方网络代码和许可证随源码保留；API 类型由 `pnpm generate api` 生成。

原始本机证据位于未入库的 `.build/draft-product-20261029/`（`native.json`、`http-v2.json`），检查日志位于 `.build/draft-*.log`。本次未打包或安装 `.app`/DMG，也未运行 Rust 检查；原生设置界面、冻结 Sidecar、长期稳定性和跨任务质量仍未验收。Pi 文件工具闭环的后续限定样本见下节。DFlash2 的聊天 APC 特征快照尚未接入；自动模式仍保留 MTP 聊天缓存。两套头在同一环境按请求选择，不是同一轮叠加加速。

## Coding 空项目执行与中文进度验证

2026-10-29 基于 `c2fa21e4ce4e02c192322c60a0f0246a54830aaf` 加当前工作区修改，环境、主模型和 DFlash2 身份同上，Node 22.23.1、Pi 1.2.0。通过只读历史记录确认原问题：一次空项目请求运行约 392 秒，执行 25 次工具调用，其中 23 次为命令，没有文件写入；命令反复查询同一 Vue CLI 依赖并扩大筛选条件。这是已取消的现场记录，不是受控吞吐基线。

最终复验使用隔离临时资料库、空项目、源码 HTTP → Coding Host → Pi → 本地模型完整链路，输入同一句“用vue-cli开发一个web版本的图书管理系统。简单的crud即可”。自动模式选择 DFlash2、块长 5、温度 0.2；命令使用审批模式，只放行实验项目内的安装和构建。约 5.05 秒出现中文说明、26.17 秒首次写入文件、49.30 秒写入应用入口等源文件、255.67 秒取得构建完成输出、311.36 秒任务进入 `completed`。共 14 次工具调用，命令只有依赖安装和构建两次，没有依赖元数据查询；留下 10 个受管文件及安装生成的锁文件。任务的 9 次模型调用均成功，另有 4 次能力预检调用。Supervisor 退出码为 0，检查未发现遗留实验进程。

构建证据来自命令实际输出中的 `DONE Build complete`，不依赖模型自述，也不将任务状态中的 `verification: not_run` 当成独立收尾验证通过。生成项目有两条 style 导出警告；安装报告 Vue 2 弃用及 16 项依赖漏洞。该临时项目只用于执行流程验证，未做浏览器 CRUD 操作、发布质量或依赖安全验收。模型没有修改个人项目或资料库；模型权重仅用于只读加载。

此前迭代不能计为通过：受限命令探针曾因实验限制或推理错误结束；第一轮完整链路虽已构建，但随后启动额外服务并超过实验期限，Supervisor 最终被强制终止；下一轮在脚手架安装阶段主动取消；第三轮在长文件生成中以泛化推理错误失败。第三轮原始错误未保留，不能断言由输出截断造成。随后补齐执行策略、空目录事实、Coding 输出预算及 SSE 错误码传递；相关实现边界见 [Coding 子系统](./subsystems/coding.md)。最终单样本成功不代表所有任务稳定，也不能据此计算 token/s 或通用效率提升百分比。

`pnpm check`、`pnpm test`、`pnpm build web` 通过；检查和测试通过 `UV_CACHE_DIR=/tmp/ownloom-uv-cache UV_NO_SYNC=1 uv run --project services/runtime --python 3.12` 运行，避免使用系统 Python。完整测试包括前端 392 项、Runtime 381 项、Coding 106 项及 Runtime 策略 5 项、验收工具 8 项、命令入口 10 项。中文操作描述及 SDK 错误码回归均先复现失败、修改后通过。最后的扩展预算对齐另外通过 `pnpm test coding`（107 项），覆盖 Coding 与 Agent Chat 的不同预算准入，日志为 `final-coding-test.log`。Web 构建仍有大分包提示，没有新增 Ownloom 依赖。

本机证据保存在未入库的 `.build/coding-efficiency-20261029/`：`product-dflash-v4.json`、对应运行日志、`final-check.log`、`final-test.log`、`web.log` 和回归失败/通过日志。这些本机路径不是公开验收制品。本次没有重新打包 `.app`、运行 Rust 检查或完成原生 GUI 验收；后端修改需要重启开发版才能生效，旧会话的重复查询历史不会被自动改写。

## Pi 原生工具纠错与自动输出预算

2026-10-29 后续验证仍基于上述 `c2fa21e4ce4e02c192322c60a0f0246a54830aaf` 加工作区修改，使用相同 Mac、Node/Python、Qwen 主模型与 DFlash2。只读现场记录确认另一次任务以 `TOOL_ARGUMENTS_INVALID` 结束；原始错误参数未保存，不能从截图判断具体字段。源码核对发现 XML 适配器会将缺少必填参数或额外参数直接变为 Provider 失败，而 Pi 原生工具校验本可反馈错误并继续。职责修正见 [Coding 参考](./subsystems/coding.md#验证证据与当前限制)；未增加客户端任务重试循环。

隔离完整链路复验（`product-native-pi-v5.json`）保留当时必填哈希的工具声明，真实模型自然出现 3 次缺少 `expectedHash` 的写入。Pi 拒绝这些调用、返回字段校验错误，模型随后补齐参数并成功写入；之前成功的文件仍保留。任务约 561.41 秒进入 `completed`，实际构建输出包含 `DONE Build complete`、退出码 0，Supervisor 正常退出。该样本验证原生纠错链路，不作为速度提升或所有工具故障可恢复的证据。

最终兼容调整允许新建文件省略哈希，已有文件仍要求匹配哈希。真实本机短任务（`product-native-pi-v6.json`）按“创建两个文件、不运行命令、省略哈希”的输入完成，约 7.05 秒写入、12.07 秒结束，两个文件存在、没有失败工具调用，Supervisor 退出码 0。字段省略和拒绝无哈希覆盖的确定性证据由真实 Pi SDK/临时 Workspace 回归提供。完整图书项目样本先于这个兼容调整；未在最终版本重跑完整图书项目或做浏览器操作验收。

实际 Worker 预算记录（`native-pi-budget.json`）显示 32,768 窗口中输入 1538 token、输出上限 31,102、余量 128；输出仍在完成时提前结束。这证明 8192 固定限制已解除，不代表每轮能生成 32K、扩大实际模型窗口或验证了长输出质量。

`pnpm check`、`pnpm test` 通过：前端 392 项、Runtime 385 项、Coding 109 项，另有 Runtime 策略 5 项、验收 8 项、工具入口 10 项。最终哈希兼容修改后再通过 `pnpm check` 和 `pnpm test coding`（110 项）；使用同前节的 Python 3.12 环境。回归覆盖缺参/多参由单次 `pi.prompt` 原生纠错、先前写入不重复、已有文件冲突保护、自动预算随实际输入缩小、模型窗口约束及压缩请求保留独立预算。XML 提前拒绝、固定输出上限与新文件省略哈希均有修改前失败记录。API 类型已重新生成，没有新增依赖。

本机证据位于未入库的 `.build/coding-efficiency-20261029/`，日志包括 `native-pi-tests.log`、`native-pi-final-coding.log`、`native-pi-final-check.log`、`pi-validation-before.log`、`pi-validation-after.log`、`write-compat-before.log`。本轮没有前端行为修改，未重跑 Web 构建或 Rust，也未打包/安装应用；开发版后端需重启后生效。格式破损、重复 XML 参数、未知工具及截断仍可能使请求失败，不能宣称所有本地模型输出均可自动修复。

## Coding 多轮缓存实测

2026-10-29，在 `c2fa21e4ce4e02c192322c60a0f0246a54830aaf` 加本轮工作区修改上，沿用前节 Mac M5 Pro / 64 GiB、Node 22.23.1、Python 3.12.13、MLX 0.32.1、MLX-VLM 0.6.14、Pi 1.2.0 及同一 Qwen3.8-27B-Uncensored 4bit 主模型、MTP/DFlash2。使用合成项目资料与独立进程/临时资料库，模型只读加载；没有执行个人项目中的命令。实现边界见 [Coding 多轮前缀缓存](./subsystems/runtime.md#coding-多轮前缀缓存)。

引擎对照先用 11,302 token 合成项目历史建立缓存，再提交相同“帮我启动服务”输入（11,326 token、温度 0、最多 128 输出 token）。每种模式分别测一次暖缓存追问、一次重复追问及一次无缓存请求；下表使用第一次追问，耗时从调用引擎到完整工具调用返回，不包含模型加载或命令实际启动。

| 方案     | 无缓存   | 缓存命中 | 等待减少 |
| -------- | -------- | -------- | -------- |
| DFlash2  | 26.61 秒 | 1.33 秒  | 95.00%   |
| MTP      | 26.03 秒 | 1.50 秒  | 94.25%   |
| 关闭草稿 | 26.76 秒 | 2.22 秒  | 91.72%   |

三种模式首次追问均复用 11,286 token，并将检查点推进到 11,310；重复追问命中推进后的检查点。每种模式的冷热工具名称和参数均一致，为 `run_command` / `npm run serve`，不比较随机调用 ID。DFlash2 含特征快照约 0.94 GiB，其他两种约 0.85 GiB。此处是单个固定任务的响应等待改善，不是生成 token/s 提升、统计分布测试或所有代码任务的速度保证。

完整产品链路通过临时项目 `HISTORY.txt` 引入历史，首个 Pi 运行读取后完成，随后在同一会话提交新运行“帮我启动服务，我要看下效果”。DFlash2 实际输入 14,315 token，复用 14,275，仅重新处理 40；Runtime 推理约 1.302 秒，提交到命令审批约 1.455 秒。Pi usage 确实记录 `input=40`、`cacheRead=14275`，总上下文仍包含缓存部分。测试在审批阶段取消，未执行启动命令；运行终态 `cancelled`，Supervisor 退出码 0。该证据覆盖跨运行、工具结果和 Provider usage，不代表真实服务器启动耗时。先前直接发送超长合成用户消息的探针被产品长度校验拒绝，没有计入成功样本。

`pnpm check` 与 `pnpm test` 通过，使用前节 Python 3.12 环境。完整测试含前端 392 项、Runtime 396 项、Coding 110 项，另有 Runtime 策略 5 项、验收工具 8 项、命令入口 10 项。初次 `pnpm test` 的 7 项 HTTP 集成用例被受限环境禁止绑定回环端口，之后在允许回环监听的隔离环境重跑通过。最后将模型范围限制在已验证的 `qwen3_5` 配置，并补充退出缓存回归，定向 19 项与全量静态检查通过。缓存单元回归覆盖长前缀、检查点推进、历史修改/缩短、会话与语义隔离、取消/失败释放、包含草稿特征的容量上限、未知尺寸和存取失败；特征回归验证滑动窗口数值与绝对位置恢复。能力授权回归验证新运行继承同会话范围且请求不能冒用范围，普通聊天/压缩与不支持模型继续退出缓存。

本机证据保存在未入库的 `.build/coding-cache-20261029/`：`bench-result.json`、`bench.log`、`product-result.json`、`product-v2.log`、`final-check.log`、`tests-authorized.log`、`final-targeted.log`。没有新增依赖、下载权重或修改上游环境。未重新构建 Web、Rust 或安装版 `.app`，未验证 MoE、跨模型泛化、32K 极限稳定性、长时间内存压力或概率分布等价。需重启开发版后端生效；首次请求建立缓存，Worker 重启后需要重新建立。

## 缓存与草稿评审修复的验证边界

2026-10-29，针对 `da82ac08ff776f9c2402d2d407610e47aa2995fb` 的评审修复，在 Linux 隔离环境使用 Node 22.23.1、pnpm 11.11.0、Python 3.12.14 与冻结依赖进行源码和协议验证。该环境没有 MLX/Metal 设备或模型权重，不能重跑上方 Mac 模型样本，也不能继承它们作为修复后版本的速度或质量证据。

新增[预填充契约](../tests/test_coding_prefill_contract.py)覆盖完整 attention mask、后缀绝对位置与不支持输入的冷路径；[聊天契约](../tests/test_chat_prefill_contract.py)覆盖暖检查点推进、长输入复用、时间后缀边界、取消与真实跨请求命中数。它们以锁定 MLX-VLM 0.6.14 的调用契约和 CPU 数值/录制替身检查参数和状态，不等同于真实模型输出等价测试。此前 Coding 单样本缓存耗时记录保留为历史结果；修复完整 mask 后，需要在固定 Mac、模型与温度下重新测量。

[活动引用回归](../tests/test_draft_run_lifecycle.py)覆盖任务准备、排队、工具间隙、变更等待推理锁、失败/取消和子任务关闭；[凭据提交回归](../tests/test_coding_submission_credentials.py)覆盖等待异步连接凭据和准备失败释放。真实 Node Host 与 HTTP 集成同时覆盖等待审批和排队时拒绝更改草稿设置。配置失败不绕过既有模型身份校验。

[Worker 计时回归](../tests/test_generation_measurements.py)使用可控时钟区分原生输入准备、首段可见文字和完整推理；[Pi 统计回归](../services/coding-agent/tests/pi-measurements.test.mjs)使用真实固定版本 SDK 和本地 SSE 服务，验证成功提交、缺失或畸形扩展、失败终态与下一请求隔离。没有从时间估算 tok/s，也没有把本轮手工预填充计作先前请求缓存。现有 Chat 持久化、取消和最终空帧回归继续验证统计的生命周期。

本轮未执行真实模型、Metal GPU、采样分布等价、原生 GUI 或长期内存压力测试；发布制品、Rust 与 DMG 的结果以对应 PR/Release 的 CI 记录为准。新增测试代码、Linux 检查通过和最终发行包通过是不同证据，不互相替代。
