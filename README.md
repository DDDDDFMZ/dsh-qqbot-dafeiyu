# DeepSeek × QQ 群聊助手（大肥鱼版） · v5.3

> 2026-12-23 晚 ｜ DSH `0.3.0-rc.4` ｜ 独立 `qqbot` profile ｜ 已绑定 QQ Bot：`bound` / `connected`
> **v4.1 已部署并运行**：真正修好 gate 取 llm 的 ctx bug（v4 曾全部 fail-open）、加 session preload；提示词 v4、vision/send_meme 加固保留。
> 最新复盘与 7 项路线见 [docs/V5-ANALYSIS-PLAN.md](docs/V5-ANALYSIS-PLAN.md)。
> **V5.4（12-24 晚）按聊天记录迭代**：修旧会话仍 pin 在 account（主群聊才真正走 API Key）；judge prompt 加全群发问/第三人称指代；表情包 prompt 提高频率（下一条群消息已发出第一张）；见 [docs/V5.4-CHAT-ITERATION.md](docs/V5.4-CHAT-ITERATION.md)。
> **V5.3（12-24 00:50）API Key 路由**：qqbot/desktop 模型改走 `deepseek-official/deepseek-flash`（key 在 DSH 凭据库，不入库），token 消耗可在 DeepSeek 平台看；见 [docs/V5.3-API-KEY.md](docs/V5.3-API-KEY.md)。
> **V5.2（12-24 00:40）未回复历史 + 倒序选句 + 语言风格**：修「四句只看到最后一句」——gate 放行的未@消息也带 pending history、长间隔不再当旧话题、单叫“鱼”也算叫 Dの鱼；见 [docs/V5.2-PENDING-HISTORY.md](docs/V5.2-PENDING-HISTORY.md)。
> **V5.1（12-24 00:20）智能接话调优**：修正「只接主人」——放宽 20 秒/owner 特权/addressee 硬门槛；见 [docs/V5.1-SMART-REPLY.md](docs/V5.1-SMART-REPLY.md)。
> **P1–P4 已实施**：[docs/V5-IMPLEMENTATION.md](docs/V5-IMPLEMENTATION.md) ｜ GitHub 公开仓库（已审计/脱敏）：https://github.com/DDDDDFMZ/dsh-qqbot-dafeiyu
> 最新文档 [docs/V4-UPDATE.md](docs/V4-UPDATE.md)；手机 QQ 全量消息前提见 [docs/V3-UPDATE.md](docs/V3-UPDATE.md) §1（必须先开，否则一切无从谈起）。

v1（2026-12-22）完成官方 Bot 部署；v2（12-23 中午）修掉 complete prompt 根因并加上大肥鱼设定卡/表情包/文件/远程任务；**v3（12-23 晚）处理多个 @、全量水群、戳一戳边界与提示词 v3.2**。

## v4.1 先看：智能接话这才真修好 + 7 项路线

- **97 条未 @ 消息全没进过判定**：v4 gate 用中间件 ctx 取 `llm` 失败 → 每次 fail-open，所以仍每句都回；`logs/v5-judge-llm-unavailable.log` 是证据。**v4.1** 改用 Cordis `pluginCtx`，并加 session preload（重启后 `recentConversation=10`）。真实群消息已出现 `decision=silent`、不再有 `llm unavailable`。
- 最新分析/决策表：[docs/V5-ANALYSIS-PLAN.md](docs/V5-ANALYSIS-PLAN.md)：网络用语建议用 dsh-net-slang（非全 prompt/向量 RAG）；时间差/对象判断；Qwen 本地评估；knowledge 外置记忆；顺序与难度。

## v4 先看：智能接话 / 提示词 / 工具

- **智能接话每句都回**：judge 本身能调通，但旧版只看会被清空的 `history`，几乎看不到上下文；提示词也把“群里的问题”列为该接。已加 `recentConversation`（最近 10 条真实对话，含 user/assistant），并改成**默认沉默**：只有叫名字、追着大肥鱼说、主人对它说、引用它才接；群友聊动漫/游戏/问谁厉害默认不插嘴。
- **提示词 v4**：回答“谁厉害/哪个好”可以随口押一个、随机选一个，不用每次“作者没定论”；看图/表情包先看前文是谁在说话——`@魂魄` 呲牙→流泪后发“指人狂笑”是在笑他，不是笑大肥鱼。
- **工具**：`send_meme` 在 QQ 双宿主下原来不给模型 absPath（只给 `[表情]`）；已给候选行加 `| path=...`；`qqbot_describe_image` 空文本高概率是 reasoning 吃光 maxTokens，已 `reasoningEffort:"off"` 且 `vision.maxTokens=2048`。
- 诊断日志：`logs/qqbot-group-reply.log`（每条 gate/decision/error），真实 QQ 接话是否正常先看它。
- v4 累计补丁：[patches/qqbot-v4-20261223](patches/qqbot-v4-20261223/)（9 文件 + manifest + `scripts/apply-qqbot-v4-patch.ps1`）。

## v3 先看：手机 QQ 开「获取全部信息」

**群主**用最新版手机 QQ：进群 → 群设置 → 群成员列表 → 点机器人「大肥鱼」→「群消息管理设置」/「设置权限」→「可获取群聊消息范围」→ **获取全部信息**。

- 不开它，DSH 的 `requireMention=false` /「群聊仅回复 @ 机器人」怎么关都不会收到未 @ 的群消息，也拿不到你 @ 的其他成员（平台仅 @ 事件不保证带其他 mention）；详见 [docs/V3-UPDATE.md](docs/V3-UPDATE.md) §1。
- **多 @**：全量模式下已做归一化，模型看到 `@A（ID前8位） 去找 @B（ID前8位） (@you)`，不再只剩 `去找 (@you)`。
- **水群**：新增设置页开关「群聊智能接话」（`groupSmartReply:true`）：未 @ 的群消息先做轻量接话判定，合适才接，否则静默；想验证全量到了就看每条，可先临时关掉这个开关。
- **戳一戳**：QQ 官方 Bot 没有 poke 事件，做不到真接收；群规里已加“戳一戳 / 拍了拍 XX”文字兜底。
- **提示词 v3.2**：根据你 12-23 晚“八股鱼/认/背锅/记下了”的反馈继续收紧；改后冒烟回复「行吧，白饭我吃，粑粑请你收回去」。
- 本地插件补丁：[patches/qqbot-v3-20261223](patches/qqbot-v3-20261223/)（6 个文件 + apply 脚本；原文件已备份）。
> 为让 v3 prompt 生效，已再次清空 `model-prefs.json` 的 `sessionIds`：下一次群消息会新建会话；旧会话仍在 DSH 历史里，但新会话不会记得旧聊天。

## 现在直接用

- **群聊**：先在手机 QQ 给该群开「获取全部信息」；`requireMention:false` + `groupSmartReply:true` 下，@ 机器人直接回，未 @ 的消息由智能接话挑着回（不是每条都回）。想先验证全量消息到达，可在设置页临时关「群聊智能接话」开关。
- **换设定 / 改群规**：编辑 [`config/persona-dafeiyu.md`](config/persona-dafeiyu.md)（基础设定卡）、[`config/group-prompt.md`](config/group-prompt.md)（群规）、[`config/direct-prompt.md`](config/direct-prompt.md)（私聊），然后双击 **`刷新QQ助手.cmd`**。
- **发表情包**：在群里说“来张表情包 / 斗图”→ `send_meme` 选图 → `qqbot_send_file` 发原生图片；24 张大肥鱼表情内置在 dsh-meme。
- **发文件**：把文件放进 [`qqbot-workspace/outbox/`](qqbot-workspace/outbox/) → 在 QQ 里说“把 outbox 里的 xxx 发我”。机器人也能看群友发来的图（`qqbot_describe_image`）。
- **远程任务**：仅限主人私聊：`/preset standard` → `/new` → 说任务；办完 `/preset reset` → `/new`。群聊保持 `chat`，不受影响。
- **一键文件**（根目录，双击即可）：`启动QQ助手.cmd`、`刷新QQ助手.cmd`、`停止QQ助手.cmd`。

## 最重要的一件事（为什么之前像机器人）

v1 的 `groupPrompt` / `directPrompt` 其实**从未进入模型**：`chat` 预设的人设是 `complete:true`，DSH 会让它成为唯一 system prompt，把 QQ 插件的提示词段全部丢掉。v1 的 QQ 会话日志只剩一句“该助手为DeepSeek，由深度求索公司创造。”，工具也只有 `web_search` / `web_fetch`。

v2 把 `persona.complete` 改为 `false`，让 QQ 规则与社区 `dsh-meme` 的表情包提示词正常注入；同时停用 4 个会让 QQ 提示词混入 16,542 字 CUA/Web 专用段的无用宿主插件行（`harness-dev-context`、`deliverable-file-references`、`ui-cua`、`cua-runtime`）。Web 冒烟结果：6 段、6 个工具、单轮约 3.2K token，回复“哟，来啦。验货可以，别拿尺子量我胖瘦就行。”

**因为旧 QQ 会话保留旧 preset revision，已清空 `model-prefs.json` 的 `sessionIds`**：下一次群消息会新建 QQ 会话（旧会话仍在 DSH 历史里）。所以请先发一条群消息验收新人设。

## 一键文件

| 文件 | 作用 |
|---|---|
| [`启动QQ助手.cmd`](启动QQ助手.cmd) | 未运行时后台启动；已运行则显示状态；随后打开带 token 的 qqbot 控制台。 |
| [`刷新QQ助手.cmd`](刷新QQ助手.cmd) | 停旧进程 → 重新启动 → 重读设定卡/配置 → 重连 QQ → 打开新控制台。**改完人设/配置后点它。** |
| [`停止QQ助手.cmd`](停止QQ助手.cmd) | 只停止 qqbot 进程，不影响 Desktop。 |

三个文件已用 `cmd /c` 实测 exit 0；刷新后 PID 改变并重新 `connected`。控制台当前 URL 见 [`run/qqbot-url.txt`](run/qqbot-url.txt)（token 是控制台密码，别外发）；状态/高级操作用 [`scripts/qqbot-ctl.ps1`](scripts/qqbot-ctl.ps1)。

## 当前部署

- `qqbot` profile：`C:\Users\ASUS\.dsh\profiles\qqbot`（独立于 `desktop`）；
- 插件：`@tencent-connect/dsh-qqbot` main `0f84f1f5…` + `dsh-meme@0.2.1`；
- 模型：`deepseek-official/deepseek-flash`（DeepSeek API Key 路由；key 存在 DSH 凭据库 `~/.dsh/.credentials.yaml`，不在本仓库；见 [docs/V5.3-API-KEY.md](docs/V5.3-API-KEY.md)）；
- 安全：`chat` 预设开放 7 个工具（`web_search`、`web_fetch`、`send_meme`、`meme_list`、`qqbot_send_file`、`qqbot_describe_image`、`slang_lookup`）；c2c/群/命令三个 allowlist；群聊/私聊权限与 owner 见 [docs/V2-UPDATE.md](docs/V2-UPDATE.md)。
- 群聊 owner：**DFMZ**（按发送者 OpenID 识别，不是按昵称，详见 V2 文档）；其他群友不叫主人。
- `sendFile.extraRoots`：`qqbot\node_modules\dsh-meme\memes` 与 `C:\Users\ASUS\.dsh\meme-packs`；仍 `restrictPaths:true`。

## 文档地图

| 文件 | 内容 |
|---|---|
| [docs/V5.5-MEDIA.md](docs/V5.5-MEDIA.md) | **最新**：看视频与QQ语音插件落地记录、DeepSeek语音引擎、扫码登录待办 |
| [docs/V5.4-CHAT-ITERATION.md](docs/V5.4-CHAT-ITERATION.md) | **最新**：基于 185 轮群聊的迭代（会话模型 pin 修复、judge prompt、发表情包频率） |
| [docs/FEASIBILITY-VIDEO-VOICE.md](docs/FEASIBILITY-VIDEO-VOICE.md) | 看视频 / 语音聊天可行性、候选插件、DeepSeek ASR/TTS 实测、成本 |
| [docs/V5.3-API-KEY.md](docs/V5.3-API-KEY.md) | **最新**：切到 DeepSeek API Key 路由（qqbot/desktop）、消耗查看入口、回滚 |
| [docs/PUBLIC-RELEASE-AUDIT.md](docs/PUBLIC-RELEASE-AUDIT.md) | 公开前审计：密钥全历史扫描 0 命中、OpenID/邮箱脱敏、仓库公开 |
| [docs/V5.2-PENDING-HISTORY.md](docs/V5.2-PENDING-HISTORY.md) | V5.2：四句测试真实日志、未回复历史进入主 Agent、persistent history、语言风格、topic seeds |
| [docs/V5.1-SMART-REPLY.md](docs/V5.1-SMART-REPLY.md) | **最新**：V5「只接主人」的聊天证据、根因与 v5.1 放宽（时间/owner/addressee）、9 条回放 probe |
| [docs/V5-IMPLEMENTATION.md](docs/V5-IMPLEMENTATION.md) | **最新**：P1 网络用语 dsh-net-slang、P2 时间差/指向、P3 knowledge 账本、P4 自动 curator |
| [docs/V5-ANALYSIS-PLAN.md](docs/V5-ANALYSIS-PLAN.md) | V4 聊天复盘、gate ctx bug 与 v4.1 修复、7 项建议与难度顺序 |
| [docs/V4-UPDATE.md](docs/V4-UPDATE.md) | v4：提示词 v4、vision/send_meme 加固（§1 智能接话原结论已被 v4.1 更正） |
| [docs/V3-UPDATE.md](docs/V3-UPDATE.md) | 多 @ 修复、手机 QQ 全量权限、戳一戳边界、提示词 v3.2 |
| [docs/V2-UPDATE.md](docs/V2-UPDATE.md) | 上一轮：complete prompt 根因、大肥鱼设定卡、表情包/文件、远程任务、一键文件 |
| [research/persona-2026-12-23.md](research/persona-2026-12-23.md) | 大肥鱼来源、四份主流人设对比、活人感规则、16 条来源 |
| [research/qq-media-2026-12-23.md](research/qq-media-2026-12-23.md) | dsh-meme / dsh-qqbot-expands 审计；allow list、extraRoots 验证 |
| [research/remote-task-2026-12-23.md](research/remote-task-2026-12-23.md) | 私聊 owner 远程任务：/preset 语义、沙箱/审批、回滚 |
| [docs/DEBUGGING.md](docs/DEBUGGING.md) | v1 首次扫码/绑定/群白名单验收记录（历史）；v2 验收见 V2-UPDATE §5 |
| [docs/PLAN.md](docs/PLAN.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | v1 计划与架构选型（历史） |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · [docs/SECURITY.md](docs/SECURITY.md) · [docs/VERIFICATION.md](docs/VERIFICATION.md) | v1 部署、安全、验证记录（历史；v2 更新见 V2-UPDATE） |
| [research/dsh-market.md](research/dsh-market.md) · [research/dsh-qqbot-audit.md](research/dsh-qqbot-audit.md) · [research/qq-open-platform.md](research/qq-open-platform.md) · [research/open-source.md](research/open-source.md) | v1 调研：DSH 插件库、插件审计、QQ 官方平台、开源生态 |

## 仍需你验收

1. 群里（不 @）发 3–5 句普通闲聊/问句（如“宿傩和五条悟谁厉害”“今天好累”“大肥鱼你怎么看”）：看是否**有的不接**；查 `logs\qqbot-group-reply.log` 的 `decision`。
2. 发带“大肥鱼”的：应 `decision=reply` 并正常回。
3. 让 @魂魄 先【呲牙】再【流泪】，然后发“指人狂笑”图：看它是否理解成“在笑魂魄从笑到哭”。
4. 问“秤金次和里梅谁厉害”：看是否随口押一个。
5. 说“发张开心表情包”：看是否拿到 `path=` 后 `qqbot_send_file` 真发出图；再发之前失败过的图确认 `qqbot_describe_image` 不再空文本。
6. 仍每句都回 → 把 `logs\qqbot-group-reply.log` 最后 20–30 行和消息时间回传；**别发 AppSecret/token**。

## 限制（简版）

- DSH `0.3.0-rc.4`；插件 main 未发版，v4 走本地补丁（`patches/qqbot-v4-20261223/`，11 个文件；上游更新覆盖后跑 `scripts\apply-qqbot-v4-patch.ps1` 重打）。
- 群聊全量消息/多 @/智能接话的真实 QQ 端到端需要你先在手机 QQ 开「获取全部信息」才能验收；戳一戳官方 Bot 无事件、无法接收。
- v4 本地补丁修改了已安装的 8 个 dsh-qqbot 文件 + 1 个 dsh-meme 文件；不要直接 `dsh plugin` 重装/升级而不重打补丁（见补丁 README）。
- `@tencent-connect/qqbot-connector@1.2.0` 是 `UNLICENSED`，个人自用无碍，分发/商用先确认。
- `chat` 预设没有本地文件/终端/子 agent，这是为了群聊安全；远程任务只在 owner 私聊切 `standard` 时临时开启，完事务必 `/preset reset`。
- 应用 Secret 仍以明文保存在 qqbot profile 的 `cordis.patch.yml`；不要外发。
- 改动前备份在 `logs/`；回退与文件清单见 [docs/V2-UPDATE.md](docs/V2-UPDATE.md) §6。
