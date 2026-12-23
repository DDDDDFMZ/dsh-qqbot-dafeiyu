# 开源 QQ 机器人生态调研（截至 2026-12-22）

> 任务：task-2（调研开源 QQ 机器人生态并对比替代方案） · 作者：opensource · 访问日期：**2026-12-22（Asia/Shanghai）**
> 范围：NapCatQQ、LLOneBot（现 LLBot）、Lagrange.Core、NoneBot2、Koishi、AstrBot、deepseek-qq 类项目，及 2026-11 之后出现的替代品。
> 方法：GitHub 仓库/Release/Commit API、raw README/LICENSE、PyPI JSON、npm registry、官方文档站；星数/日期为 2026-12-22 抓取快照。文末列全部 URL。
> 标注：**【事实】**＝来源直接写明；**【判断】**＝基于事实的推断、评分或建议，不是上游承诺。

## 0. 一页结论（先看这里）

1. **最大的变化：NapCatQQ 已终止。** 2026-11-12，NapNeko/NapCatQQ 被清空到只剩一个 README：「# NapCatQQ → ## Ending → 到这里告一段落。」全部 tag/Release 清空、分支只剩 main、历史只剩 2 个 commit（最后一个是 `docs: ending`），原文档站 napneko.github.io 已 404。**任何仍写「装 NapCat」的教程/插件，都是过时路线。**（[E1][E2][E3]）
2. **社区接力项目 SnowCat 也很快归档**：2026-11-16 左右 archived（GitHub API archived=true，348★），同样不建议新部署。（[E4]）
3. **目前仍明显活跃的协议端是 LLBot（原 LLOneBot，LuckyLilliaBot）**：v9.1.1 发布于 2026-12-21，GPL-2.0，支持 OneBot 11 / Satori / Milky 插件、QQ 官方机器人、Telegram；但登录个人 QQ 的 NTQQ 协议插件需要 `auth.luckylillia.com` 的 **Auth Token**（第三方服务，价格/条款本次未能从站点读到）。（[E5][E6][E7]）
4. **Lagrange.Core 已转 V2 + Milky 协议，不再支持 OneBot 11**；仓库活跃（commit 到 2026-12-09，NuGet 2.1.4 于 2026-12-06），但 V2 主线**没有 LICENSE 文件**、GitHub Releases 仅有 2025-08-02 的 nightly —— 适合愿意跟协议/折腾的开发者，不适合求稳的生产部署。（[E8][E9][E10]）
5. **应用框架层**：AstrBot（AGPL-3.0，48.7k★，v4.30.5）自带 WebUI、DeepSeek 官方 provider、OneBot v11 与 QQ 官方机器人，最省事；NoneBot2（MIT，7.8k★，v2.5.0）与 Koishi（MIT，6.4k★，4.18.11）是需要自己组合适配器与插件的通用框架。三者都只是「应用端」，仍需一个协议端（或官方 QQ 机器人）。
6. **「deepseek-qq」并不是一个有影响力的主线项目**：GitHub 上没有一个可被视作权威的 `deepseek-qq` 仓库；同名的 deepseek-qqbot 类项目多为个人小仓库（30★→个位数，许多已 10+ 个月未更新，且部分无许可证）。**不建议直接采用；只可参考其提示词/群聊玩法。**（[E16][E17]）
7. **推荐路线（三选一，按优先级）**：
   - **A（合规优先）**：QQ 官方机器人 + `@tencent-connect/dsh-qqbot`（DSH 官方插件，MIT，v0.5.6，692★）或 AstrBot/LLBot 的官方 QQ Bot 适配。无个人号封号风险，但有开放平台门槛（详见 task-1 / task-3）。
   - **B（个人号、最快落地）**：**AstrBot + LLBot（OneBot 11 反向 WS）+ DeepSeek API Key**；用小号与白名单，低频触发。这是目前「全开源 + 带面板」组合里资料最全、维护最活跃的一条。
   - **C（开发者定制）**：**NoneBot2 或 Koishi 自建**（选 OneBot 11 或 Milky 适配器），或 **DSH + 社区 OneBot 插件**（如 dsh-onebot-qq / dsh-qq-link）；控制力最强，需要自己维护代码与运维。
   - **淘汰**：NapCatQQ / SnowCat 依赖；Lagrange V1 / Lagrange.OneBot 11；go-cqhttp 等历史项目；`deepseek-qqbot` 类小仓库；任何宣称「绝对安全/不封号」的第三方协议端。

---

## 1. 关键时间线（证据）

| 日期（UTC/北京） | 事件 | 来源 |
|---|---|---|
| 2024-03-26 | NapCatQQ 仓库创建 | GitHub API [E1] |
| 2026-11-12 02:58 / 03:26 | NapCat 提交 `Keep README only` → `docs: ending`；随后 main 只剩 README；0 tags / 0 releases / 1 branch | commit API [E2] |
| 2026-11-16 前后 | SnowCat 仓库 archived（archived=true；网页横幅显示 Nov 16, 2026） | [E4] |
| 2026-12-06 | Lagrange.Core NuGet 2.1.4；master 最新 push 2026-12-09 | NuGet / GitHub API [E9] |
| 2026-12-07 | 腾讯 `@tencent-connect/dsh-qqbot` v0.5.6 发布；仓库 pushed 2026-12-18 | GitHub API [E15] |
| 2026-12-16 | AstrBot v4.30.5 | GitHub Release [E14] |
| 2026-12-21 | LLBot v9.1.1（同日 v9.1.0）；LLOneBot/LLOneBot 已重定向到 LuckyLilliaDev/LuckyLilliaBot | GitHub Release [E5] |
| 2026-12-22 | NoneBot2 仍有提交（pushed_at 15:16Z 附近）；AstrBot pushed 07:30Z | GitHub API |

**【判断】** NapCat 的退场不是孤立事件：SnowLuma 同日 404、SnowCat 短期归档、多条 2026-12 的社区帖在讨论迁回官方 Bot。这说明「第三方 NTQQ 协议端」整体处在高波动期，选型必须留退路（把业务逻辑留在标准协议/应用框架层，协议端可替换）。

---

## 2. 总对比表

### 2.1 协议端（负责登录 QQ、收发消息）

| 项目 | 形态 / 协议 | 许可证 | 维护快照（2026-12-22） | 登录 / 风险 | 评价 |
|---|---|---|---|---|---|
| **NapCatQQ** | NTQQ 协议端；OneBot 11 | 现仓库无 license；存档版为 **Limited Redistribution License（禁商用）** | **已终止**：2026-11-12 清空；12,980★；0 release / 0 tag | 非官方协议端；现已无法从上游下载 | **淘汰** |
| **SnowCat 雪猫** | OneBot v12 默认 / v11 兼容 / Milky 1.3 / MCP | 沿用 NapCat 受限许可（README 标注） | **已归档**（2026-11-16 前后）；348★ | 非官方 | 不推荐（仅存档） |
| **LLBot（原 LLOneBot / LuckyLilliaBot）** | 一体化框架 + NTQQ 协议插件；**OneBot 11、Satori、Milky 插件**；内置 QQ 官方机器人 / Telegram | **GPL-2.0** | **活跃**：4,202★；v9.1.1 2026-12-21；push 2026-12-21 | 个人 QQ 需 `auth.luckylillia.com` 的 **Auth Token**（外部签名服务）；direct 纯协议 或 native 桥接官方 QQ；**非官方，有封号风险** | **可用（个人号路线首选协议端）** |
| **Lagrange.Core V2** | .NET NTQQ 协议实现（库/守护进程）；**Milky**，C ABI NativeAPI | **V2 主线无 LICENSE 文件**；v1 为 GPL-3.0-or-later | 活跃：3,107★；commit 2026-12-09；NuGet 2.1.4 2026-12-06；GitHub 仅 2025-08-02 nightly | 非官方纯协议；无 OneBot 11 | **观察 / 开发者备选** |
| NeroNet | 把已登录 QQ 作为 OneBot 11 端（Win/Linux/Docker） | 未声明（NOASSERTION） | 2026-12-22 有 push；299★ | 新项目、人气尚可，缺长期记录 | 观察，不盲选 |
| 其他（FrishLunaQQ / DeepSukiQQNT / New-QQbot…） | OneBot 11 / QQNT 旁挂等 | 各异 | 2026-12 活跃，但 4–40★ | 早期项目 | 仅线索，不建议生产 |

### 2.2 应用框架 / 一体化机器人（消费协议端消息并调用 DeepSeek）

| 项目 | 语言 | License | 维护快照 | DeepSeek 支持（证据） | 群聊 / 可观察性 | 部署难度（判断） |
|---|---|---|---|---|---|---|
| **AstrBot** | Python 3.12+ | **AGPL-3.0** | 48,702★；v4.30.5 2026-12-16；push 2026-12-22；1,372 open issues | **官方内置 DeepSeek provider**（docs 明确以 DeepSeek 为例） | 群聊/私聊、群聊上下文；WebUI + 日志 + 诊断 | **低**（一键脚本/Docker/桌面 + WebUI） |
| **NoneBot2** | Python ≥3.10,<4.0 | **MIT** | 7,795★；v2.5.0 2026-04-01；push 2026-12-22 | 核心无 LLM；社区插件 `nonebot-plugin-deepseek` 0.3.0（MIT，2026-07-24） | OneBot v11 / Milky / Satori 适配器；日志靠 loguru/自建，无官方 WebUI | **中**（自己搭适配器+插件） |
| **Koishi** | Node.js / TypeScript | **MIT** | 6,387★；核心 4.18.11（2026-03-09）；push 2026-10-08 | 核心无 LLM；ChatLuna 生态 + DeepSeek 适配器（2026-10-24） | OneBot 适配器 6.9.5（2026-10-08）；内置控制台 WebUI / 日志 | **中**（生态熟但组件多） |
| **LLBot 自带插件** | Node.js ≥24 | GPL-2.0 | 同上 | `@luckylillia-dev/plugin-aiprovider` = 统一 OpenAI 兼容模型（`ctx.ai`）；**未见 DeepSeek 专门预设** | 内置 WebUI、日志、插件市场 | **低–中** |
| **deepseek-qqbot（CikeSeven）等** | Python 等 | MIT（部分无 license） | 30★，最后 push 2025-02-23 | 直接用 DeepSeek API + LLOneBot | 功能少、无面板 | 不推荐（年久失修） |

---

## 3. 逐项证据与判断

### 3.1 NapCatQQ —— 淘汰

**证据**
- 仓库 API：12,980★、2,107 fork、created 2024-03-26、pushed 2026-11-12T03:26:19Z；license=null、archived=false、has_issues=false。
- `commits?per_page=5` 只返回 2 条：`363a59563d Keep README only`（2026-11-12 02:58:53Z）、`105f38e3ec docs: ending`（2026-11-12 03:26:19Z）。`tags` 返回 []，`branches` 只剩 main，`releases` 返回 []。当前 README 全文仅 32 个字符：`# NapCatQQ` / `## Ending` / `到这里告一段落。` ([E2][E3])
- 官方文档站 https://napneko.github.io/ 返回 404（2026-12-22 实测）。
- 存档仓库说明：原仓库删除全部 Release、代码、分支与 tag；社区从 GitCode 镜像恢复 761 个 tag、44 个分支（属第三方存档，非官方）。原许可证（存档副本）为 **Limited Redistribution License for NapCat © 2024 Mlikiowa**：再分发须附全文并署名；小修改可再分发但修改后的代码不得公开；**不得商用**。([E3b])
- 存档版 README 与最终版本号：多份存档称最后一版为 v4.18.42（2026-11 前后）；这点来自社区存档，非上游现网可核。

**【判断】** 曾经是「NTQQ → OneBot 11」事实标准（stars 最高、教程最多），但 2026-11-12 的自毁式退场让所有依赖它的一键脚本/镜像/文档立即失效。**新部署一律不要选 NapCat，也不要从不可信第三方下载「 NapCat 复活塞」当生产依赖**。若已有部署仍能跑，应视作临时遗产并制定迁移计划。

### 3.2 SnowCat 雪猫 —— 不推荐（已归档）

- 仓库 DandanLLab/SnowCatQQ：348★、173 fork、**archived=true**、最后 push 2026-11-14、license=NOASSERTION。README 顶部显示 `This repository was archived by the owner on Nov 16, 2026`。
- 自述定位：NapCat 4.18.28 底座 × SnowLuma 能力融合，适配 QQ 9.9.37；**OneBot v12 默认、v11 兼容、Milky 1.3 兼容、MCP**（Streamable HTTP）；提供 WebUI、便携环境制作器、稳定线。
- 公告原文明确承认：**「第三方客户端无法在绝对意义上保证账号安全，这是事实，我们不回避」**；并称「如果追求稳定性更推荐官方 Bot」（转述 NapCat 最后的公告）。([E4][E4b])
- **【判断】** 有技术继承价值（OneBot 12、MCP、V8 通道），但归档意味着无安全修复、无 QQ 新版本适配；不建议新部署。它也从侧面证实 NapCat 的「Ending」公告确实建议转向官方 Bot。

### 3.3 LLBot / LuckyLilliaBot（原 LLOneBot）—— 个人号路线首选协议端

**身份与活跃度（事实）**
- `https://github.com/LLOneBot/LLOneBot` 的 GitHub API 最终返回 `full_name = LuckyLilliaDev/LuckyLilliaBot`（重命名/转移）；当前仓库 4,202★、441 fork、**GPL-2.0**、created 2023-10-25、pushed 2026-12-21T11:41:57Z。
- 最新 release **v9.1.1（2026-12-21T11:44:39Z）**：修复打包/插件加载、旧插件 ESM 热更新、`--plugin` 自动更新、插件 SDK 1.3.1 等；v9.1.0 同日发布：升级 Cordis 4、新增内置 AI 工具注册中心 `builtin:tools`（`ctx.tools`）、宿主日志查询服务（`ctx.logs`）、插件生效范围 AND/OR、QQ 官方机器人引用补全等。
- 定位（官方文档）：「免费开源的多平台聊天机器人框架，支持接入 QQ 官方机器人、Telegram 等聊天平台」，有 WebUI / 插件市场 / 桌面端 / CLI / Docker / Android；对内可对接 Koishi、NoneBot2、AstrBot、Entari 等框架。

**协议与登录（事实）**
- 对外提供 **OneBot 11**（`@luckylillia-dev/plugin-onebot11`；正/反向 WS、HTTP + SSE；默认 127.0.0.1:3001 / 3000）与 **Satori**（内置，默认 5600）；另有 Milky 适配插件（npm `@luckylillia-dev/plugin-milky` 1.1.0，2026-12-14）。OneBot 11 只支持 NTQQ 账号。
- **NTQQ 协议**（`@luckylillia-dev/plugin-nt-protocol`）两种登录方式：`direct`（默认，纯协议，**无需安装 QQ**）或 `native`（桥接官方 QQ）；协议平台可选 linux/macos/windows/ipad/iphone/harmony 等。
- **登录个人 QQ 必须有 Auth Token**：默认 cf 线路在 https://auth.luckylillia.com 获取（大陆 china 线路在 llbot.wumiao.wang）。官方文档：只用 QQ 官方机器人和 Telegram 时**不需要** Auth Token。Token 存于 `data/plugin-data/@luckylillia-dev+plugin-nt-protocol/auth_token.txt`（明文）。
- **【判断/待核实】** Auth Token 是「签名服务」的凭据；本次用 curl 抓取 auth.luckylillia.com（SPA，JS 超时截断）后，**未能确认它是否收费、额度/有效期/隐私条款**。这不是纯本地自足方案，存在外部服务依赖与单点故障。上线前必须亲自打开站点确认。

**DeepSeek / 群聊 / 可观察性**
- LLBot 本体不是 LLM 框架；它通过 `@luckylillia-dev/plugin-aiprovider` 提供 «统一 OpenAI 兼容模型» 的 `ctx.ai` 服务（`list/get/chat/stream/request`）。**【判断】** 把 DeepSeek API 作为 OpenAI 兼容 baseUrl 配进去是合理可行路径，但官方文档没有 DeepSeek 预设/专门教程，属于需自测的推断。若想开箱即用，推荐套 AstrBot（见 3.7）。
- 群聊：OneBot 11 / Satori / 内置 QQ 官方 Bot / Telegram 均可收发群消息；群管、@ 等由插件/上层框架配置。
- 可观察性：**WebUI**（默认 http://localhost:3080）插件、账号、实例、日志管理；v9.1.0 起有 `ctx.logs` 查询；文件日志在 `data/logs/`。
- 部署：Desktop（Win/macOS，带 WebView2）、CLI、Docker（`linyuchen/llbot:latest`，数据卷 `/app/llbot/data`）、Node.js ≥24 手动安装；WebUI 首次设置密码。**难度：低–中**。
- 安全默认值：OneBot 11 / Satori 默认只监听 127.0.0.1；改 0.0.0.0 **必须设置 Token**，否则无法保存/启动（从侧面说明多实例暴露风险，须自行设好鉴权）。

**风险（判断）**：仍然是非官方 NTQQ 协议（或注入/桥接官方 QQ），腾讯未授权；有风控/封号风险。LLBot 文档站（llms-full.txt）**没有**关于封号风险的提示段落（本次全文检索「封号/风控/风险」未命中）——这不算免责声明充分。

### 3.4 Lagrange.Core V2 —— 开发者路线，短期不推荐生产

- 仓库 3,107★、400 fork、created 2023-05-22、pushed 2026-12-09T12:05:37Z；commits 最近 2026-12-09（消息缓存 TTL、@all 修复、好友 KeyNotFound、嵌套 MultiMsg 修复等），版本号 2026-12-06 更新 → 活跃。
- README：「**The current branch is V2 implementation**」；「**V1 已 sunset**，请查看 v1 分支」。V2 提供：.NET 库（NuGet）、C ABI 的 Lagrange.Core.NativeAPI、**Lagrange.Milky**（Milky 协议服务端）。
- 官方文档明确：**「由于 OneBot 11 协议的各种历史遗留问题，我们最终决定，LagrangeV2 不再支持 OneBot 11 协议，V1 的 OneBot 11 实现也一并不再维护。」** 因此 V2 必须走 Milky（或自接 NativeAPI）。
- 生态：Milky 有 NoneBot 适配器（`nonebot-adapter-milky` 1.3.0，MIT，2026-09-09）、Koishi 适配器（`koishi-plugin-adapter-milky` 0.2.0，2026-07-31）、LLBot 的 Milky 插件等；**AstrBot 当前文档只见 OneBot v11 / QQ 官方 / Satori，未见 Milky 官方适配**（需另行确认，不宜假设）。
- 发布：GitHub Releases 仅一个 `nightly`（2025-08-02，pre-release）；NuGet 最新 **2.1.4（2026-12-06）**（2.1.0 起转正式号）。
- **许可风险（重点）**：V2 master 根目录**没有 LICENSE/LICENSE.md**（GitHub API license=null，raw 404）；NuGet 2.x 元数据也没有 licenseExpression/licenseUrl；仅 v1 的 LICENSE 为 GPL-3.0，NuGet 0.3.1 及以前标 GPL-3.0-or-later。**【判断】** V2 目前许可不明，按默认版权可能「保留所有权利」，商用/再分发前应先向维护者确认；不要把「v1 是 GPL」直接套到 V2。
- 可观察性：库/守护进程自带日志有限，需自接日志与监控。部署：.NET（NuGet 包；具体运行时版本以发布要求为准）→ **难度高**。

### 3.5 NoneBot2 —— MIT、可控、生态大；需要自己搭

- 7,795★、663 fork、36 open issues；**MIT**；最新 release **v2.5.0（2026-04-01）**；仓库 2026-12-22 仍在 push（活跃）；PyPI `nonebot2` 2.5.0，`requires_python >=3.10,<4.0`（README 徽章写 3.11+）。
- 定位：Python 异步聊天机器人**框架**，不提供 QQ 登录；靠适配器：`nonebot-adapter-onebot` 2.4.6（MIT，**2024-10-24**，较久未更新 → 与 2.5.0 的兼容性需自测）、`nonebot-adapter-milky` 1.3.0（MIT，2026-09-09）、`nonebot-adapter-satori` 1.3.0（MIT，2026-03-03）。
- DeepSeek：核心不内置 LLM；社区插件 `nonebot-plugin-deepseek` 0.3.0（MIT，2026-07-24，KomoriDev）可直接接 DeepSeek；另有 `nonebot-plugin-llmchat`、`nonebot-plugin-aichatbyluxis` 等（多个选择，质量需逐个看）。
- 群聊：通过 OneBot 事件与规则（to_me、command、权限）实现；插件生态（如群管、AI 对话）丰富。
- 可观察性：**没有官方内置 WebUI**；日志由 loguru 输出，可接第三方 WebUI 插件/自建面板（判断）。
- 部署：pip/uv 安装 + nb-cli 脚手架 + .env 配置 + 一个协议端；需要 Python 运维能力。**难度：中**。
- **【判断】** 适合想自己写消息路由、限流、会话隔离、RAG/工具调用的团队；不建议只为「DeepSeek 群里聊天」而新学 NoneBot。

### 3.6 Koishi —— MIT、控制台最好用、插件多

- 6,387★、374 fork、116 open issues；**MIT**；最新 release **4.18.11（2026-03-09）**（npm 4.18.11 2026-02-27；核心更新频率下降）；仓库 2026-10-08 push。
- 适配器：`koishi-plugin-adapter-onebot` 6.9.5（MIT，**2026-10-08**）、Satori、Milky 0.2.0（2026-07-31）等。注意旧包 `@koishijs/plugin-adapter-onebot` 停在 6.0.2（2023）——应使用新包名 `koishi-plugin-adapter-onebot`。
- DeepSeek：核心无 LLM；**ChatLuna** 生态：`koishi-plugin-chatluna` 1.4.5（2026-11-10）+ `koishi-plugin-chatluna-deepseek-adapter` 1.4.2（2026-10-24）；也可用 `@nestim/koishi-plugin-qq-group-manager` 等群聊一体化插件。
- 群聊/可观察性：**内置 console WebUI**（插件市场、配置、日志）；插件生态有日志增强（`koishi-plugin-logger-plus`）。
- 部署：Node.js，`npm create koishi`、Docker 或 Koishi 桌面；**难度：中**。
- **【判断】** 适合 TypeScript/Node 团队或喜欢 Web 控制台的用户；但核心 4.18.11 已近 10 个月未发版（适配器仍有更新），长期维护预期需要观察。

### 3.7 AstrBot —— 最省事的「DeepSeek 群聊助手」

- 48,702★、3,855 fork、**1,372 open issues**；**AGPL-3.0**；最新 **v4.30.5（2026-12-16）**；2026-12-22 仍在 push。Python 3.12+；一键脚本 / uv / Docker / 桌面客户端 / 启动器。
- 能力：3000+ 插件市场；QQ、QQ 官方机器人、OneBot v11、Satori、Telegram、微信、飞书等多平台；内置 Agent / 工具 / 知识库 / 记忆 / 群聊上下文 / Web ChatUI。
- **DeepSeek**：官方文档专门以 DeepSeek 为例：控制台取 API Key →「模型提供商 → 对话 → 新增 → DeepSeek」填 API Key 与 `https://api.deepseek.com/v1` → 保存并获取模型 → 设默认对话模型。也支持 `$DEEPSEEK_API_KEY` 环境变量。
- **OneBot v11 接入**：官方文档要求协议端支持 **反向 WebSocket（AstrBot 做服务端）**；文档原话：**「如果您打算将 AstrBot 接入 QQ，推荐使用 QQ 官方机器人（WebSockets）……更稳定，支持一键扫码登录」**。这与 NapCat 的 Ending 建议一致。
- 群聊：支持 QQ 群聊与群聊上下文感知；@ 触发/白名单等可在 WebUI 配置（具体项需按版本核对）。
- 可观察性：**WebUI「数据与日志 → 日志」**；`data/logs/astrbot.log`、`event_loop_watchdog.log`（事件循环卡顿诊断）、`docker logs`；内置诊断文档很完整。
- **许可提示**：AGPL-3.0；如果你修改 AstrBot 并作为网络服务对外提供，需要按 AGPL 向用户提供对应源码（判断，非法律意见）。若只是自己内部用/不改，一般不触发。
- **【判断】** 对于「DeepSeek API + QQ 群聊助手」这类需求，AstrBot 是目前最成熟的一体化开源选项；代价是仓库体量大、issues 多、依赖其插件质量与 AGPL 约束。

### 3.8 「deepseek-qq」类项目 —— 没有主线，不建议

**事实**
- GitHub search `deepseek-qq in:name`：89 个结果，最高星的是 **CikeSeven/deepseek-qqbot**（30★，MIT，最后 push **2025-02-23**，基于 LLOneBot + DeepSeek API，README 要求 DeepSeek API Key）。
- 其余较相关的 2026 年仓库：`TianXian-Lucky/DeepSeek-QQ-Group-Chat-Bot-Persona-Venomous-Aggressive`（10★，2026-10-26，无 license）、`Mentha-Azure/deepseek-chan-qqbot`（8★，AGPL-3.0，2026-10-17，AstrBot 插件 + QQ 官方 Bot）、`ventie616/deepseek-whale-qqbot`（5★，MIT，2026-12-22，AstrBot 插件集）、`MoFanMon/DeepSeekQQ`（4★，MIT，2026-10-23，OneBot 11）、`sliverp/DeepSeek-harness-qqbot`（9★，MIT，2026-08-19，DSH QQ 插件）。
- 未发现可被视作「deepseek-qq」官方或主流项目的仓库（npm/PyPI 亦无同名知名包；本次未发现）。

**【判断】** 这些是个人作品：可用来抄提示词、群聊人设、记忆设计，但不应直接当生产依赖（缺维护、缺 license、缺安全审计）。需要 DeepSeek 能力时，用成熟框架接 DeepSeek 官方 API（AstrBot/NoneBot/Koishi/DSH）。

---

## 4. DSH 插件库里与 QQ 相关的线索（未审计，仅供交叉参考）

| 项目 | 来源 / 许可 | 快照 | 备注 |
|---|---|---|---|
| **@tencent-connect/dsh-qqbot** | github.com/tencent-connect/dsh-qqbot；MIT | 692★；v0.5.6 2026-12-07；npm 0.5.6；推送 2026-12-18 | 腾讯连接官方仓库的 DSH 插件，走 QQ 官方机器人；详情见 task-3 `research/dsh-qqbot-audit.md` |
| dsh-onebot-qq | npm 0.12.1（2026-12-14，BSD-3-Clause，repo mario841859784/dsh-onebot）；另有 GitHub **YUsaltyfish/dsh-onebot-qq**（325★，MIT，push 2026-12-16） | 两处名称相同，是否同一项目本次未核清 | 通过 OneBot 11 接 DSH，**依赖可用的 OneBot 协议端**；不要按旧教程配 NapCat |
| dsh-qq-link | npm 1.7.1（2026-12-13，SEE LICENSE IN LICENSE；github.com/Yuuyuko-uu/dsh-qq-link） | 198★，push 2026-12-13 | OneBot 11 HTTP 双向互通；README 写「SnowLuma / NapCat 都行」→ 上游已停止 |
| dsh-napcat-bridge | npm 0.3.6（2026-11-15，MIT） | — | npm 页自述「**停止开发新功能（2026-11-12）**：依赖的两个 QQ 协议端均已终止」→ **淘汰** |
| dsh-chacha-qq | github.com/lcalc-lcalc/dsh-chacha-qq（MIT） | — | 通过 NapCat（OneBot 11）驱动 QQ；同样受 NapCat 终止影响 |

**判断**：DSH 的 QQ 插件分两类——「官方 QQ Bot」（不碰账号，推荐先看）与「OneBot 桥接」（灵活但要自备仍可用的协议端，且风险自担）。若 DSH 官方插件能满足需求，应优先于任何自建 OneBot 路线。本次仅检索登记，未做代码审计；不要把我这里的星数当兼容性结论。

---

## 5. 推荐 / 淘汰路线（2–3 条）

### 路线 A（第一优先，合规）：QQ 官方机器人 + DSH 官方插件

- **是什么**：QQ 开放平台创建机器人 → 用 `@tencent-connect/dsh-qqbot` 接到 DSH（或 AstrBot/LLBot 的官方 QQ Bot 适配器）。
- **依据**：NapCat Ending 公告与 AstrBot 官方文档都「更推荐官方 Bot，更稳定」；官方 Bot 无「个人 QQ 被当机器人封号」的风险（平台审核/入群规则另说，见 task-1）。
- **代价**：开放平台申请、审核、群聊准入/白名单/频控等门槛（以 task-1 为准）；功能集受官方 API 限制。
- **适合**：真正要长期放在群里的助手；有企业/组织资质或符合开放平台规则的场景。

### 路线 B（个人号，最快落地）：AstrBot + LLBot（OneBot 11 反向 WS）+ DeepSeek API

1. 部署 AstrBot（Docker / 一键脚本），WebUI 里添加 DeepSeek provider，获取 API Key。
2. 部署 LLBot（Desktop/CLI/Docker），登录一个**专门的小号**；到 auth.luckylillia.com 拿 Auth Token → 装 NTQQ 协议 + OneBot 11 插件 → 配 **反向 WS** 指向 AstrBot 的 aiocqhttp 适配器。
3. 配置群白名单 / @ 触发 / 限频；先在测试群小流量试跑 1–2 周，观察风控与掉线。
- **依据**：AstrBot + OneBot v11 是官方文档一等公民；LLBot 是当下唯一有明确活跃记录、有 WebUI、有完整 OneBot 11 文档的协议端。
- **代价**：LLBot 的 Auth Token 外部依赖和收费未知；账号封禁/冻结风险仍在；LLBot GPL-2.0，AstrBot AGPL-3.0。
- **绝对不要**：用主号、大号；在多个群高频刷屏/主动发言；用来路不明的「复活包」或旧 NapCat 镜像。
- **备选替换**：如 LLBot 的 Auth Token 不可用/不满意，可评估 **Lagrange.Core V2 + Milky → NoneBot2（nonebot-adapter-milky）** 或 Koishi + Milky 适配器——技术可行、但 V2 许可不明、资料少、Milky 生态较小，列为「开发者实验」路线。

### 路线 C（开发者定制）：NoneBot2 / Koishi 自建，或 DSH + OneBot 插件

- 适合有开发能力、需要自控提示词/会话/限流/工具（RAG、数据库、定时任务）的团队。
- **NoneBot2**（MIT，Python）+ `nonebot-adapter-onebot` 2.4.6（较久未更新→自测）+ `nonebot-plugin-deepseek` 或其他 LLM 插件；或 `nonebot-adapter-milky` + Lagrange V2。
- **Koishi**（MIT，Node/TS）+ `koishi-plugin-adapter-onebot` 6.9.5 + ChatLuna + deepseek adapter；控制台体验最好。
- **DSH 既有用户**：优先官方 `@tencent-connect/dsh-qqbot`；若要接自建 QQ 号，再评估 `dsh-onebot-qq` / `dsh-qq-link` 等社区插件，并配 LLBot 这类仍在维护的 OneBot 端（不要配 NapCat）。

### 建议直接淘汰

| 淘汰对象 | 原因 |
|---|---|
| **NapCatQQ（含任何「一键包/镜像」）** | 2026-11-12 已被上游清空、0 release、0 tag；官网 404；无安全修复；继续用只能靠存档，供应链风险高。 |
| **SnowCat** | 已归档（2026-11-16）；无后续维护。 |
| **Lagrange V1 / Lagrange.OneBot 11** | 官方宣布 sunset，不再维护。 |
| **go-cqhttp、旧版 QQ 协议端（未列）** | 历史项目，协议早已变更，账号风险更高。 |
| **deepseek-qqbot 类小仓库** | 30★ 以下、缺 license、10+ 个月停更；只当参考资料。 |
| **dsh-napcat-bridge 等依赖 NapCat 的插件** | 上游已死（作者自己在 npm 说明停更）。 |

---

## 6. 风险与待核实（上线前必读）

1. **封号/风控（事实 + 判断）**：第三方协议端（NapCat/LLBot/Lagrange 等）不是腾讯授权客户端。社区资料（SealDice 手册）称 QQ 官方会检测异常登录并可能警告、封禁、临时/永久冻结；SnowCat 公告也承认无法保证账号安全。**判断**：只用小号；准备备用号；设置每日回复上限；不要群发、不要凌晨异常活跃；不要在同一 IP 跑大量号。**任何「不封号」承诺都不可信。** ([E18][E4b])
2. **Auth Token 的收费/条款未核实**：auth.luckylillia.com 是 SPA，本次未读到价格页；无法确认是否免费、额度、是否需要实名、是否记录 QQ 号或消息。**上线前须人工确认，并评估隐私合规。**
3. **Lagrange.Core V2 许可证未声明**（无 LICENSE 文件、NuGet 2.x 无 license 元数据）：商用/再分发前联系维护者。
4. **NoneBot 的 OneBot 适配器 2.4.6 停在 2024-10-24**：和 NoneBot2 2.5.0 的兼容性需自测；若选 NoneBot，建议锁版本并跑烟雾测试。
5. **AstrBot 的 AGPL-3.0** 对「修改后对外提供网络服务」有源码义务；只是内部使用/不改，一般不触发（非法律意见）。
6. **star 数不代表质量**；2026-12 的生态变化快（NapCat 一周内清空+继任者归档），本报告的星数/版本是 **2026-12-22** 快照，决策前重查。
7. **官方平台门槛**：见 task-1（`research/qq-open-platform.md`）；DSH 官方插件兼容性见 task-3（`research/dsh-qqbot-audit.md`）。
8. **Q 群/QQ 官方的服务条款**：第三方协议端可能违反腾讯用户协议——需自行评估；本报告不是法律意见。

---

## 7. 来源清单（全部访问日期：2026-12-22，Asia/Shanghai）

**NapCat / SnowCat**
- [E1] GitHub API `repos/NapNeko/NapCatQQ`：https://api.github.com/repos/NapNeko/NapCatQQ（及 https://github.com/NapNeko/NapCatQQ ）
- [E2] NapCat 最后 commit：https://github.com/NapNeko/NapCatQQ/commit/105f38e3ecb1428c147e0f9165f65f854233d988 ；`commits?per_page=5`：https://api.github.com/repos/NapNeko/NapCatQQ/commits?per_page=5
- [E3] NapCat 现 README：https://github.com/NapNeko/NapCatQQ/blob/main/README.md ；原文档站：https://napneko.github.io/ （404）
- [E3b] 社区存档（License、原 README、v4.18.42 说明）：https://github.com/XueyuanPang-Google/NapCatQQ ；License 原文：https://raw.githubusercontent.com/XueyuanPang-Google/NapCatQQ/main/LICENSE ；另见 https://github.com/XingYunStar/NapCatQQ
- [E4] SnowCat 仓库：https://github.com/DandanLLab/SnowCatQQ ；公告：https://github.com/dandanllab/snowcatqq/blob/e465fbaf7c66e79161c458b457c897cdae6258b4/docs-open/ANNOUNCEMENT.md ；README：https://github.com/DandanLLab/SnowCatQQ/blob/main/README.md
- [E4b] 同上公告（账号安全原句）；SnowLuma 原仓库 404。
- 2026-11 生态讨论（二手，仅背景）：https://github.com/dandanllab/snowcatqq/blob/e465fbaf7c66e79161c458b457c897cdae6258b4/docs-open/ANNOUNCEMENT.md

**LLBot（原 LLOneBot）**
- [E5] 仓库：https://github.com/LuckyLilliaDev/LuckyLilliaBot （原 https://github.com/LLOneBot/LLOneBot 跳转）；Release v9.1.1：https://github.com/LuckyLilliaDev/LuckyLilliaBot/releases/tag/v9.1.1 ；v9.1.0：https://github.com/LuckyLilliaDev/LuckyLilliaBot/releases/tag/v9.1.0
- [E6] 文档：https://luckylillia.com/guide/introduction ；快速安装 https://luckylillia.com/guide/choice_install ；命令行配置 https://luckylillia.com/guide/config ；文件配置 https://luckylillia.com/guide/config_file ；框架对接 https://luckylillia.com/guide/install_framework ；全文 https://luckylillia.com/llms-full.txt
- [E7] Auth Token 获取站：https://auth.luckylillia.com/ （另 https://llbot.wumiao.wang ）；npm `@luckylillia-dev/plugin-milky` https://www.npmjs.com/package/@luckylillia-dev/plugin-milky

**Lagrange.Core**
- [E8] 仓库：https://github.com/LagrangeDev/Lagrange.Core ；README：https://raw.githubusercontent.com/LagrangeDev/Lagrange.Core/master/README.md ；V1 分支 LICENSE：https://github.com/LagrangeDev/Lagrange.Core/blob/v1/LICENSE
- [E9] NuGet：https://www.nuget.org/packages/Lagrange.Core ；NuGet registration：https://api.nuget.org/v3/registration5-semver1/lagrange.core/index.json
- [E10] 官方迁移说明：https://lagrangedev.github.io/Lagrange.Doc/v2/ （「LagrangeV2 不再支持 OneBot 11」）；Milky：https://milky.ntqqrev.org/ ；Lagrange.Milky README：https://github.com/LagrangeDev/Lagrange.Core/tree/master/Lagrange.Milky

**NoneBot2**
- [E11] 仓库：https://github.com/nonebot/nonebot2 ；Release v2.5.0：https://github.com/nonebot/nonebot2/releases/tag/v2.5.0 ；文档：https://nonebot.dev/
- [E12] PyPI：https://pypi.org/project/nonebot2/ ；https://pypi.org/project/nonebot-adapter-onebot/ ；https://pypi.org/project/nonebot-adapter-milky/ ；https://pypi.org/project/nonebot-plugin-deepseek/

**Koishi**
- [E13] 仓库：https://github.com/koishijs/koishi ；Release 4.18.11：https://github.com/koishijs/koishi/releases/tag/4.18.11 ；npm：https://www.npmjs.com/package/koishi
- [E13b] OneBot 适配器：https://www.npmjs.com/package/koishi-plugin-adapter-onebot ；ChatLuna：https://www.npmjs.com/package/koishi-plugin-chatluna ；DeepSeek 适配器：https://www.npmjs.com/package/koishi-plugin-chatluna-deepseek-adapter ；Milky 适配器：https://www.npmjs.com/package/koishi-plugin-adapter-milky

**AstrBot**
- [E14] 仓库：https://github.com/AstrBotDevs/AstrBot ；README（中）：https://github.com/AstrBotDevs/AstrBot/blob/master/README_zh.md ；Release v4.30.5：https://github.com/AstrBotDevs/AstrBot/releases/tag/v4.30.5
- [E14b] DeepSeek 接入：https://docs.astrbot.app/providers/start.md ；OneBot v11：https://docs.astrbot.app/platform/aiocqhttp.html （官方推荐 QQ 官方 Bot 原句）；诊断/日志：https://docs.astrbot.app/others/diagnostics.md

**DSH / deepseek-qq 类**
- [E15] 官方 DSH QQ 插件：https://github.com/tencent-connect/dsh-qqbot ；npm：https://www.npmjs.com/package/@tencent-connect/dsh-qqbot ；v0.5.6 Release：https://github.com/tencent-connect/dsh-qqbot/releases/tag/0.5.6
- [E15b] 社区 DSH 插件：https://www.npmjs.com/package/dsh-onebot-qq ；https://github.com/YUsaltyfish/dsh-onebot-qq ；https://www.npmjs.com/package/dsh-qq-link ；https://www.npmjs.com/package/dsh-napcat-bridge ；https://github.com/lcalc-lcalc/dsh-chacha-qq
- [E16] CikeSeven/deepseek-qqbot：https://github.com/CikeSeven/deepseek-qqbot ；GitHub 搜索 https://github.com/search?q=deepseek-qq&type=repositories
- [E17] 其他 deepseek 类：https://github.com/TianXian-Lucky/DeepSeek-QQ-Group-Chat-Bot-Persona-Venomous-Aggressive ；https://github.com/Mentha-Azure/deepseek-chan-qqbot ；https://github.com/ventie616/deepseek-whale-qqbot ；https://github.com/MoFanMon/DeepSeekQQ ；https://github.com/sliverp/DeepSeek-harness-qqbot

**风险 / 其他**
- [E18] SealDice 社区手册「自搭建指南：QQ」：https://docs.sealdice.com/deploy/platform-qq.html （QQ 检测异常登录与封禁的社区描述，非腾讯官方口径）
- [E19] Milky 官方站：https://milky.ntqqrev.org/ ；OneBot：https://onebot.dev/
- [E20] 社区替代协议端线索：https://github.com/RinkaSK/NeroNet ；https://github.com/FrishLuna/FrishLunaQQ ；https://github.com/xiaojiang233/DeepSukiQQNT ；https://github.com/WuZihang-bit/New-QQbot-After-NapCat-Revived

---

*本报告仅做开源生态调研，不含安装/改动 DSH profile；DSH 插件审计与官方 QQ 平台门槛分别见 task-3、task-1 的产出。*
