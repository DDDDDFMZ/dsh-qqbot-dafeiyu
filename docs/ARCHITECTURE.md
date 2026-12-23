# 架构调研与选型

> **v2 更新（2026-12-23）**：本文件为 v1（2026-12-22）历史记录。当前状态、根因修复、大肥鱼设定卡、表情包/文件/远程任务和一键脚本以 [README](../README.md) 和最新更新为准：v2 → [V2-UPDATE.md](V2-UPDATE.md)，v3 → [V3-UPDATE.md](V3-UPDATE.md)，v4（最新）→ [V4-UPDATE.md](V4-UPDATE.md)。


> 研究日期：2026-12-22。详细证据与来源见 `research/` 四份报告；这里给结论和主链路。

## 0. 一页结论

采用 **QQ 官方 Bot API + 腾讯官方 DSH 频道插件 `@tencent-connect/dsh-qqbot` + 独立 `qqbot` profile**：

```text
QQ 群成员
   │  @机器人 / 私聊
   ▼
QQ 开放平台（官方 Bot，AppID/AppSecret，GROUP_AND_C2C 事件）
   │  WSS（插件主动出站，无需公网入站）
   ▼
dsh-qqbot 网关（运行在 qqbot profile 的 DSH Host 内）
   │  access → history → @mention → rate limit → slash/queue → agent
   ▼
DSH Agent 会话（每群/每人独立；preset = chat，仅 web_search/web_fetch）
   │  ctx.llm（deepseek-account/deepseek-flash，复用 DSH 登录态）
   ▼
DeepSeek API  →  DSH 出站  →  QQ 群（分条 Markdown；群聊不流式）
```

关键点：不登录个人 QQ、不使用 NapCat/OneBot；无公网服务器也能收发（WebSocket 由本机主动连到腾讯）。扫码绑定和设置页都在本机回环地址 `127.0.0.1:61683` 上。

## 1. 部署前的现状（本机）

| 项 | 实测值 |
|---|---|
| DSH | `0.3.0-rc.3`（`D:\DSH\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh\package.json`） |
| 运行时 | DSH Electron 内置 Node `v24.22.3`；系统 Node 24.16 仅用于辅助脚本 |
| Harness home | `C:\Users\ASUS\.dsh`；最初只有 `desktop` profile |
| 默认模型 | `deepseek-account` / `deepseek-flash`（`desktop` 的 `cordis.patch.yml`） |
| DeepSeek API Key | 环境变量无 `DEEPSEEK_API_KEY`；`deepseek-official` 模型目录为空（无 key） |
| DeepSeek 账号 | 已登录；`deepseek-account` 能列出 `deepseek-flash`、`deepseek-v4-pro` |
| QQ 凭据 | 无 AppID/AppSecret、无 QQ 机器人绑定 |
| 工作区 | `D:\Work\chat` 初始为空 |

DSH 中与本次接入相关的既有扩展点：

- **profile / bundle / patch**：profile 的 `package.json` 声明启用 bundle，`cordis.patch.yml` 是用户覆盖层；loader 的 `config` 是**整块替换**（不是深合并）。
- **Agent 预设**：`agent-preset-registry` + 多个 `dsh-agent-preset`。`standard`/`ptc` 含文件、终端、子 agent 等完整工具；`chat` 使用 `tool-registry-native` 的 `allow: [web_search, web_fetch]`，只暴露联网搜索/抓取。
- **模型路由**：`deepseek-account`（已登录账号，走 DeepSeek Messages 路由）与 `deepseek-official`（API Key，凭据引用 `DEEPSEEK_API_KEY`）都在 base 中；模型目录由各自 adapter 提供。
- **QQ 插件（待装）**：负责扫码绑定、QQ 网关、每会话映射、access 中间件、history、@ 门控、slash 命令、审批/问答桥接、图片/文件工具等。
- **Web host / connection**：给插件设置页、扫码页与 `api/dsh-qqbot/*` RPC 提供宿主认证与来源围栏。

QQ 官方平台侧（先看这三条，细节见 [qq-open-platform.md](../research/qq-open-platform.md)）：

1. 个人也能做群聊助手，但只能在自己的群私域使用：未认证/个人主体只能加“自己是群主或管理员”的群；个人认证最多 5 个机器人、2000 个群、暂不支持公开；企业主体才可公开。
2. 群聊默认只收 @ 消息；如要全量消息/不 @ 也回复/主动发言，必须群主在最新版手机 QQ 的群成员机器人设置里放权。新版已无“沙箱环境”，管理员账号可直接测试，另有 20 个内部体验号码。
3. 接入免费，但需遵守运营规范/AIGC 要求；真正成本在设备与 DeepSeek token。旧教程里的沙箱/审核上架流程已过时。

## 2. 目标架构（本次部署实际值）

| 层 | 部署值 |
|---|---|
| 独立 profile | `C:\Users\ASUS\.dsh\profiles\qqbot`，模板 `web`：`dsh-base` + `dsh-web-app` + `@tencent-connect/dsh-qqbot` |
| 插件 | `@tencent-connect/dsh-qqbot`，GitHub `main` commit `0f84f1f5610cfae8a24ea3c9ac2a280ac8e762a7`（manifest 版本 0.5.6） |
| 插件配置落点 | `C:\Users\ASUS\.dsh\profiles\qqbot\cordis.patch.yml`；基线副本 `config/qqbot.cordis.patch.yml` |
| 本机控制台 | `http://127.0.0.1:61683/`（loopback，本次启动带一次性 URL token；见 `run/qqbot-url.txt`） |
| 模型 | `deepseek-account/deepseek-flash`（`agent-default-model` 与 `im-qqbot` 均显式指定） |
| QQ 会话预设 | `chat`，仅允许 `web_search`、`web_fetch` |
| 触发 | 群聊必须 @ 机器人（`requireMention: true`） |
| 访问控制 | `c2cMode=allowlist`、`groupMode=allowlist`、`commandMode=allowlist`，初始名单为空 |
| 工作目录 | `D:\Work\chat\qqbot-workspace`（独立空目录） |
| 数据目录 | 默认 `C:\Users\ASUS\.dsh-qqbot`（模型偏好、媒体、成员/配对码）；会话落 `C:\Users\ASUS\.dsh\sessions` |
| 启动方式 | `scripts\qqbot-ctl.ps1 start`，后台进程，`--no-open --port 61683` |
| 进程隔离 | 独立于运行本对话的 Desktop Host（61682）；`desktop` profile 三个核心文件哈希未变 |

## 3. 关键链路说明

### 3.1 扫码绑定（从 waiting 到 bound）

1. 插件 `apply()` 发现 `appId`/`appSecret` 为空，启动 `BindingService`，经 `q.qq.com` 的扫码连接 SDK 生成一次性链接和二维码（出站 HTTPS，无需公网）。
2. 你在浏览器打开 qqbot Web UI → 设置 → QQ 机器人 → 手机 QQ 扫码，选择已创建的 QQ Bot 并确认。
3. 插件拿到 `appId`、`appSecret` 与扫码者 `userOpenid`；`persistCredentialsToProfile` 把凭据写入本 profile 的 `im-qqbot` config，把 `c2cMode` 设为 `allowlist` 并把扫码者写入 `c2cAllow`。写盘触发 HMR 重载。
4. 新 fiber 以凭据启动 `QQBot`（`transport: websocket`）→ `q.qq.com` 换 token → 连接 `api.bot.qq.com` 网关；设置页显示连接状态与心跳延迟。

### 3.2 一条群消息

`messageFilter`（去重/过滤 bot 回声）→ 配对码认领（在 access 之前）→ **accessPolicy**（group allowlist）→ `historyBuffer`（默认缓存 10 条，即使未 @ 也记录）→ **mentionGate** → 内容清洗 → 限流 → slashCommand → 并发队列 → 附件/引用 → `handleInbound` → `SessionManager.getOrCreate`。

会话键：`qqbot:${appId}:${scope}:${peerId}`；群聊 `peerId = group_openid`，私聊 `peerId = user_openid`。每个 peer 有独立的 DSH session id（持久化到 `~/.dsh-qqbot/model-prefs.json`，跨重启恢复），因此上下文按群隔离。

### 3.3 模型与权限

- `SessionManager` 用 `preset: chat` 挂载预设：`persona`（complete）+ `latest-reminder` + `tool-registry-native(allow: web_search, web_fetch)` + `tool-web` + `compaction`。**没有** `tool-pwsh`、`tool-fs`、`tool-bash`、子 agent 等。
- 模型路由：`provider: deepseek-account`、`model: deepseek-flash`（当前账号目录列出两个模型：`deepseek-flash`、`deepseek-v4-pro`）。这会走 DeepSeek API 的账号凭据；不需要在插件里写 API Key。若切到 API Key，请见 `docs/DEPLOYMENT.md` 的“切到 DeepSeek API Key 路由”。
- 出站：agent 事件 → `createOutboundHandler` → `sendMarkdown` / 编辑；群聊不流式；`ReplyLimiter` 控制同一 msgId 的被动回复次数并在过期/超限时降级主动推送。
- 群历史与身份：`historyLimit: 10`，`envelopeFormatter` 带发送者与引用；未被 @ 的消息只进背景缓冲，触发后作为“群聊背景”交给模型。

### 3.4 访问控制语义（务必知道）

| 模式 | 当前值 | 谁能说话 | 备注 |
|---|---|---|---|
| 私聊 `c2cMode` | `allowlist` + `c2cAllow` | 扫码绑定者（扫码后自动加入）；可再加人 | 手动填 AppID/Secret 不会自动加人 |
| 群聊 `groupMode` | `allowlist` + `groupAllow` | 只有配对码认领过的群（或手工填的 group_openid） | **刚进群不会自动回复**，需生成群配对码 |
| 斜杠命令 `commandMode` | `allowlist` + owners | 只有 owner 名单（需生成 `owner` 配对码认领） | 防止普通群成员 `/preset standard` 提权 |
| @ 门控 `requireMention` | `true` | 群里必须 @ 机器人 | 全量消息模式要平台+配置两边都改 |

配对码认领路径位于 accessPolicy **之前**：即使群还不在白名单，@ 机器人发送有效配对码仍能被处理并加入白名单。二维码/配对码都短时有效，详见插件设置页。

## 4. 做过哪些路线检索

### 4.1 DSH 插件库

- DSH 自带官方 bundle 目录（`plugin_manager list_bundles`，30 个）中**没有 QQ/QQBot 连接器**；有飞书、企业微信、钉钉、腾讯会议、Notion、腾讯文档、Linear 等官方 connector。
- 腾讯 QQ 官方文档的 “DeepSeek Harness 接入 QQ Bot” 单独推荐 `@tencent-connect/dsh-qqbot`；npm latest 为 0.5.6（2026-12-07），GitHub `tencent-connect/dsh-qqbot`（692★、90 forks，2026-12-18 仍有提交）。
- 社区市场 `dshmarket` / `awesome-dsh-plugin.com/plugins.json`（2026-12-21 快照 16,913 条）里，201 条命中 QQ/OneBot/NapCat/QQBot 等关键词：官方 Bot API 方向 11 条、OneBot/NapCat/SnowLuma 方向 61 条、多通道 11 条、其余多为周边。**收录 ≠ 安全审计**，且索引无 DSH 版本字段。

### 4.2 备选路线对照

| 路线 | 代表 | 优点 | 主要代价/风险 | 本次结论 |
|---|---|---|---|---|
| **QQ 官方 Bot + 腾讯官方 DSH 插件** | `@tencent-connect/dsh-qqbot` | 腾讯维护、无个人 QQ 登录、原生 DSH 会话/预设/工具、扫码绑定、群聊 @ 与访问控制 | 个人主体只能自有群；插件对 0.3.0-rc.3 是 main 未发版适配；`qqbot-connector` UNLICENSED | **采用** |
| 官方 Bot 的社区增强 fork | `@zaofan/dsh-qqbot`、`dsh-roost`、`@yjrqz777/dsh-qqbot-lite` | 功能多、更新活跃；例如多账号、记忆、群闸 | 许可证不同（AFL/AGPL）、要审代码/默认门禁；部分功能与 DSH 版本耦合 | 备选；当前只需要最小问答，不引入 |
| OneBot v11 + 个人 QQ | LLBot（原 LLOneBot，仍活跃）/ Lagrange V2 + `dsh-aurabot-qq`、`dsh-onebot`、`dsh-onebot-channel`、`dsh-qq-access` 等 | 个人号功能丰富（表情、撤回、空间、人设）；部分下载高 | 非官方协议，登录风险/封号；默认开放较常见；需再装协议端；权限面大。**NapCatQQ 已于 2026-11-12 终止、SnowCat 已归档**，旧教程不可照用 | 不采用；除非用户明确接受个人号风险 |
| 多通道 IM 桥 | `@xmanrui/dsh-im`、`dsh-im-connect` 等 | 同时接 QQ/微信/其他 | 多一层复杂度；兼容声明常滞后（如 dsh-im 只到 0.2.3-alpha.3） | 不采用 |
| 独立开源框架 | AstrBot（内置 DeepSeek/QQ，一体化）/ NoneBot2 / Koishi + 适配器 | 生态成熟、AstrBot 开箱即用、可独立进程 | 另一套部署/鉴权/会话；与 DSH 的预设/工具/审计脱节；需自己实现群策略；AstrBot 为 AGPL-3.0 | 备选；基于个人号时是首选（AstrBot + LLBot），本次直接借 DSH 插件 |

更细的逐项数据、星数、下载量、兼容声明见 [dsh-market.md](../research/dsh-market.md)；OneBot/NoneBot 等开源生态见 [open-source.md](../research/open-source.md)。

## 5. 版本和兼容性决策（重点）

- DSH 运行版本 **0.3.0-rc.3**；npm 最新插件 0.5.6 的 4 条 DSH peer（`>=0.2.0-rc.2`）在 includePrerelease 语义下通过 DSH 自带的 `evaluatePluginCompatibility`，**安装门禁不拦**。
- 但 0.5.6 在 2026-12-07 发布，早于 DSH 0.3.0 适配：main 的 **#153**（12-14，`dsh-session` 的 `./fork` 移除、`agentPresets.serviceFor` 探测、问答超时）和 **#159**（12-16，等宿主 tools 服务后注册 QQ 工具）都没进 0.5.6；在本机 rc.3 上 `@deepseek-ai/dsh-session/fork` 确实不可解析。
- 所以本次装的是 **main `0f84f1f5`**（2026-12-18）；安装后核对了 `lib/session/session-manager.js` 已用包根 `buildForkSeed`，`lib/gateway/bootstrap.js` 已改为 `ctx.inject(['tools', ...])`。
- **不能把 main 当作已发布稳定版**：manifest 版本仍是 0.5.6；作者只声明 0.3.0-rc.1 做过运行时验证，本机 rc.3 没在官方验证矩阵里。安装后的加载、RPC、绑定状态机在本机已实测通过；`/model`、`/compact` 等未做真实 QQ 端到端验证。
- 当前 DSH 最新 0.3.0-rc.4（12-17）已发布，但本机没升级；未擅自升级 DSH。升级后需要重新验收插件。

## 6. 数据、存储与隐私

| 路径 | 内容 |
|---|---|
| `C:\Users\ASUS\.dsh\profiles\qqbot\cordis.patch.yml` | 插件配置；绑定后会含**明文 AppSecret**（插件机制）；`appSecret` 不会在 UI/RPC 回显 |
| `C:\Users\ASUS\.dsh-qqbot\model-prefs.json` | 每 peer 模型/预设偏好与 sessionId 映射 |
| `C:\Users\ASUS\.dsh-qqbot\members-<sha>.json` / `pairing-<sha>.json` | 命令 owner/白名单、配对码（10 分钟 TTL） |
| `C:\Users\ASUS\.dsh-qqbot\media` | 下载的图片/视频，默认 24h TTL |
| `C:\Users\ASUS\.dsh\sessions` | QQ 会话日志（每 peer 独立 session）；`historyLimit: 10` 群历史缓冲 |
| `D:\Work\chat\qqbot-workspace` | 本部署指定的 QQ agent cwd（当前 chat 预设没有文件工具） |

## 7. 已知问题与边界

- 插件 open issues（2026-12-22）：#111（allowlist 只管谁能说话，不管 bot 能读什么）、#149（会话偶尔丢失）、#142（流式重复）、#59（示例审批/sandbox 风险）、#90（TIM 消息显示不支持 markdown）等。
- 本部署缓解 #111：`preset: chat` + 群/命令白名单 + @ 门控 + 专属 cwd；但**没有**把群成员完全隔离在只读网页检索之外，提示词注入仍是模型层的软约束。
- 0.3.0-rc.3 的 `chat` 预设只有 web 工具；媒体/视觉/文件发送/群管理等功能未启用或当前不可用（`vision.enabled: false`）。
- `qqbot-connector@1.2.0` 是 `UNLICENSED`；如果后续要对外分发/商用，需要先解决许可。
- 所有“真实 QQ 收发”的验收仍待你扫码；当前只到 `phase=waiting`、模型目录与配置 live RPC 通过。
