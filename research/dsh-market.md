# DSH 社区 QQ 插件市场检索（dshmarket / awesome-dsh-plugin）

> 调研日期：**2026-12-22**（Asia/Shanghai，检索时段约 23:33–23:55）。本机 DSH 版本：`0.3.0-rc.3`（`dsh --version`）。
> 范围：只读检索 dshmarket 索引、npm 元数据、GitHub 搜索与社区目录。**未安装插件、未改 profile**。本文是调研笔记，不是安全审计。

## 0. 结论（先看这里）

1. **社区市场确实存在大量“非官方”的 QQ 插件。** `https://awesome-dsh-plugin.com/plugins.json`（updated 2026-12-21，`count: 16913`）里，有 **201 条**在名称 / npm 包名 / 描述中命中 QQ、OneBot、NapCat、SnowLuma、qqbot 等词。按关键词粗分：QQ 官方 Bot API 方向 11 条、OneBot v11 / NapCat / SnowLuma 方向 61 条、多通道 IM 桥 11 条、同时提两类协议的 1 条；其余 117 条为通知 / 审批 / 人设 / 记忆 / QQ 空间 / QQ 邮箱 / 音乐 / 皮肤等周边或误命中。201 条 ≠ 201 个可用 QQ 群聊助手。
2. **QQ 官方 Bot API 路线**（无需登录个人 QQ 号）：官方插件仍是体量最大者 `@tencent-connect/dsh-qqbot`（0.5.6，691★，30 天下载 61,584）。社区最大的是它的增强 fork **`@zaofan/dsh-qqbot`**（1.15.10，295★，29,996，2026-12-22 仍有提交），其次 **`dsh-roost`**（1.4.13，60★，14,290，AGPL-3.0-only）、`@yjrqz777/dsh-qqbot-lite`、`dsh-im-qq`、`dsh-adapter-qq`（仅单聊）。
3. **个人 QQ 号路线（OneBot v11：NapCat / SnowLuma）**：**`dsh-aurabot-qq`** 人设/陪伴向最热（871★，12,589，1.3.1；URL 已 301 重定向到 `aureth-labs/dsh-aurabot`）；通用通道里 `dsh-onebot`（npm `dsh-onebot-qq`，27★，27,195）下载最高，`dsh-qq-link`（197★，8,688）次之；`dsh-qq-bot`（arrow1031-dev，15★，5,209，覆盖 OneBot 11/12、Satori、Milky 及官方 Bot）、`dsh-onebot-channel`（明确实机验证 0.3.0-rc.1）、`dsh-qq-access`（1.6.8，9,927）等。
4. **多通道 IM 桥（含 QQ）**：`@xmanrui/dsh-im`（4,169★，167,938，9 通道）体量最大，但兼容声明最晚只到 0.2.3-alpha.3、**未列 0.3.0**；`@michengai/dsh-im-connect`（162★，40,211）与 `dsh-im-union`（0.6.65，338,301）的 engines 覆盖 0.3.x。
5. **和官方插件的关系**：社区不是“另一个官方”，可分四类——① 官方 Bot API 的 fork / 增强（功能更多，但许可证与跟进节奏各异）；② OneBot/NapCat 个人号桥（官方不涉及，需自备协议端，有账号风控风险）；③ 多通道聚合（含 QQ）；④ 只做通知/审批/人设/记忆的周边插件。
6. **风险要点**：个人 QQ 号走 OneBot 属非官方协议；多个插件自述“默认对所有人开放 / 无用户门禁”；部分插件带 `dynamic-code`、credentials 或明文 HTTP 等 capability 红线；索引**没有 DSH 版本字段**，本机 0.3.0-rc.3 下要逐包看 npm `engines.dsh`；fork 存在重复 Cordis id 不能同装。详见 §5。

## 1. 数据源与访问记录

| 来源 | URL / 方式 | 访问日期（Asia/Shanghai） | 读到什么 |
|---|---|---|---|
| **dshmarket 插件索引** | https://awesome-dsh-plugin.com/plugins.json | 2026-12-22 23:33 | 24,774,412 bytes；顶层 `name:"awesome-dsh-plugin"`、`updated:"2026-12-21"`、`count:16913`；star 快照 `2026-12-22T04:02:10Z`；下载窗口 2026-11-22 → 2026-12-21 |
| **dshmarket npm 包** | https://registry.npmjs.org/dshmarket | 2026-12-22 23:35 | `latest 1.88.8`，2026-12-21T07:37:19Z 发布；MIT；homepage https://dshmarket.com；repo github.com/dsh-market/dsh-market；简介 “Visual plugin market inside DeepSeek Harness…” |
| dshmarket README | https://github.com/dsh-market/dsh-market | 2026-12-22 | 自述 “The plugin market inside DeepSeek Harness: browse 12,000+ community plugins…”（12,000+ 是约数，实时索引 16,913） |
| awesome-dsh-plugin README | https://github.com/awesome-dsh-plugin/awesome-dsh-plugin | 2026-12-22 | 该清单同时是插件市场索引；写明 `awesome-dsh-plugin.com/index.json` 与 `dshmarket.com/index.json` 是同文档镜像；明确 “Being on this list is not a security review” |
| **第二社区目录（对照）** | https://raw.githubusercontent.com/dshworks/awesome-dsh-plugins/main/lists/channels-remote.md | 2026-12-22 | 频道/远程类 1096 条；每行带 “Verified against” DSH 版本（如 `0.3.0-rc.4 (2026-12-19)`）；QQ/OneBot 相关 328 行（含周边） |
| GitHub 仓库搜索 | `https://api.github.com/search/repositories?q=dsh+qq+in:name,description`（另查 q=dsh+onebot、q=dsh+qqbot，各 per_page=100） | 2026-12-22 | 3 次查询去重 269 个仓库；取 stars / pushed_at / license / archived |
| 最近提交时间 | 各仓库 `https://github.com/<owner>/<repo>/commits.atom` | 2026-12-22 | 表中“最近提交”列（默认分支最近一次 commit 时间，UTC 日期） |
| npm 兼容声明 | `https://registry.npmjs.org/<pkg>/latest` | 2026-12-22 | `engines.dsh`、`dsh.engines.dsh`、`dsh.compatibility.dshReleases`、peerDependencies |
| 本机 DSH 版本 | `dsh --version` | 2026-12-22 | `0.3.0-rc.3` |

**扫描方法**：对 16,913 条记录的 name / npm / 中英描述跑正则（qq、qqbot、onebot、napcat、snowluma、qq群、qq机器人、qq通道 等）得 201 条；再按描述语义粗分官方 Bot API、OneBot、多通道与周边。**正文只列代表性主入口，不逐条展开 201 条**。

**字段口径**：★ = 索引 stars 快照（2026-12-22T04:02Z）；下载 = 索引 30 天下载量（2026-11-22～12-21）；最近提交 = GitHub 默认分支 atom 最后一条（UTC 日期）；“—”= 索引无 npm / 未取到。索引**没有 DSH 兼容字段**，兼容列来自该包 npm 清单的声明，**不是实测**。索引页规律：`https://awesome-dsh-plugin.com/p/<owner>/<name>/`。
**安装命令**（索引 `install` 字段）：npm 条目为 `dsh plugin --profile web add <包名>`，GitHub-only 条目为 `dsh plugin --profile web add github:<owner>/<repo>`（本次未执行）。

## 2. 主入口 A：QQ 官方 Bot API（QQ 开放平台，需 AppID/AppSecret）

| 插件（npm 包） | 版本 | ★ | 30d 下载 | 最近提交 | DSH 兼容声明 | 差异 / 备注 |
|---|---:|---:|---:|---|---|---|
| `@tencent-connect/dsh-qqbot`（官方基线，tencent-connect） | 0.5.6 | 691 | 61,584 | 2026-12-18 | — | 官方；扫码绑定，私聊+群聊 @ 触发、分类型访问控制、重启免扫码（索引描述） |
| `@zaofan/dsh-qqbot`（zaofan-make，官方 fork） | 1.15.10 | 295 | 29,996 | 2026-12-22 | engines.dsh ≥0.2.0-rc.2 | 富媒体、表情包库、群管、定时唤醒、QQ 远程审批/提问卡、多账号、群友记忆、按消息价值唤醒省 token、上下文自动压缩、悬浮设置面板；AFL-3.0 |
| `dsh-roost`（roost-qq） | 1.4.13 | 60 | 14,290 | 2026-12-22 | engines.dsh ≥0.2.0 | 官方 QQ 机器人接口；按说话人分档收放本地工具、三层记忆、人格、定时主动搭话、侧栏；AGPL-3.0-only；群里任何人可聊，仅主人有完整本地工具 |
| `@yjrqz777/dsh-qqbot-lite` | 1.2.0 | 3 | 683 | 2026-10-21 | engines.dsh ≥0.2.1-rc.2 | 轻量；按会话切人格、交互提问、可选图片理解 |
| `dsh-qqbot-bridge`（Jiangsubei） | 0.1.5 | 6 | 3,025 | 2026-12-17 | engines.dsh ≥0.2.2-rc.5（peer 仍写 ^0.2.2-rc.5） | **仅官方 Bot API v2 单聊**；远程切换/新建会话；描述明确“未做按用户门禁” |
| `dsh-adapter-qq`（jixishi） | 0.3.1 | 7 | 2,751 | 2026-12-12 | engines.dsh ^0.3.0-rc.1 | **仅官方 C2C 单聊**；交互操作板、工作区会话管理、Web UI 同屏；适配 0.3.x 的少数插件 |
| `dsh-im-qq`（988hj7tczd-oss） | —（GitHub only） | 2 | — | 2026-08-22 | 未声明 | 官方 Bot；WS 长连接 / RESUME、每会话隔离、审批内联按钮、白名单 fail-closed；capability 含 credentials |
| `dsh-qqbot`（chaorenzeng，官方 fork） | —（GitHub only） | 0 | — | 2026-11-16 | 未声明 | 新增排队 / 插话（agent.followup）两种消息处理模式 |

**官方插件的周边（不是独立通道）**：`@yangfan1998/dsh-qqbot-plus`（0.2.2，1,898，整合包）、`dsh-qqbot-suite`（1.1.0，1,134）、`dsh-qqbot-suite-plus`、`qq-bot-pro`、`dsh-qq-waifu`、`dsh-qq-restricted-preset`、`dsh-qqbot-expands`、`dsh-qqbot-guard`、`dsh-qqbot-hot`、`dsh-qqbot-panel`、`dsh-qqbot-dispatch` 等。其中 `dsh-qq-waifu`、`qq-bot-pro` 等是**给已安装官方通道打补丁**的方案，与官方小版本强绑定，升级须重新适配。

## 3. 主入口 B：OneBot v11 / NapCat / SnowLuma（个人 QQ 号）

| 插件（npm 包） | 版本 | ★ | 30d 下载 | 最近提交 | DSH 兼容声明 | 差异 / 备注 |
|---|---:|---:|---:|---|---|---|
| `dsh-aurabot-qq`（aureth-labs；仓库现名 `dsh-aurabot`） | 1.3.1 | 871 | 12,589 | 2026-12-22 | 未声明 dsh engines；dshworks 验证 0.2.1-rc.2 | SnowLuma/OneBot v11 的“人设陪伴”大套件（记忆、心情、空间、B站等）；`dynamic-code`；索引红线“literal IP 333.788.0.0”；默认总开关关+试运行。与 dsh-qq-hub 同装冲突 |
| `dsh-onebot`（npm `dsh-onebot-qq`，mario841859784） | 0.12.1 | 27 | 27,195 | 2026-12-14 | engines 含 ≥0.3.0-alpha.1 <0.4.0 | 正/反向 WS、私聊群聊、图片/语音转写、t2i 文字图卡、合并转发、设置页；BSD-3-Clause；下载量最高的通用 OneBot 通道 |
| `dsh-qq-link`（Yuuyuko-uu） | 1.7.1 | 197 | 8,688 | 2026-12-13 | engines.dsh ≥0.2.1-rc.2；node ≥22 | OneBot 11 HTTP（SnowLuma/NapCat）；把 DSH 会话与 QQ 双向打通；license 文件 `SEE LICENSE IN LICENSE`（GitHub 判 NOASSERTION） |
| `dsh-qq-bot`（`@sputnikzaychik/dsh-qq-bot`，arrow1031-dev） | 0.14.7 | 15 | 5,209 | 2026-12-14 | engines.dsh ≥0.2.0-rc.2 <0.4.0 | 同时支持 OneBot 11/12、Satori、Milky、QQ 官方 Bot 接口；9 个工具；首次必须填所有者 auth.owners，默认拒绝 |
| `dsh-qq`（2710586329，npm `dsh-qq-onebot`） | 1.5.0 | 12 | 8,163 | 2026-11-17 | engines.dsh ≥0.2.0 | OneBot 11；私聊群聊、本地语音转文字、看图、10 个互动工具（戳一戳、贴表情、撤回等） |
| `dsh-qq-onebot-bridge`（cheesehaqi） | —（GitHub only） | 12 | — | 2026-12-22 | 未声明 | OneBot v11 反向 WS；每群/每私聊独立会话、@ 语音转文字、识图、表情；索引红线“明文 http:// → pushplus.plus” |
| `dsh-onebot-hub`（Funny1Potato） | 0.13.1 | 9 | 4,757 | 2026-12-21 | dsh.engines ≥0.1.7-rc.2 | OneBot v11 hub；会话时间线、动作账本、分层记忆、`onebot_*` 工具；更像中间层 |
| `dsh-channel-qq`（Aegink） | 0.1.0 | 7 | 1,958 | 2026-12-18 | 未声明 engines；dshworks 验证 0.2.1-rc.2 | OneBot v11 / SnowLuma；默认配对审批、长期记忆、知识库、管理后台；`dynamic-code` |
| `dsh-qq-access`（Applepinea） | 1.6.8 | 6 | 9,927 | 2026-12-22 | engines.dsh ≥0.2.1-rc.3 | NapCat 托管+扫码登录、私聊/群聊 AI 回复、归档、QQ 空间；**默认任何 QQ 用户都能引起回复**；索引红线明文 http → qzone |
| `dsh-qq-hub`（lecheng2018） | —（GitHub only） | 5 | — | 2026-12-22 | 未声明 | 改自 dsh-aurabot-qq（不能与上游同装）；按会话记忆/人格、图片转述、链接解析、网页面板 |
| `dsh-lingyu-bot`（leeyuchen4073） | 0.3.0 | 0 | 1,388 | 2026-12-21 | engines 含 ≥0.3.0-alpha.1 <0.4.0 | OneBot 11（NapCat/SnowLuma），Android/PC；独立会话、媒体、审批卡；dshworks 标 0.3.0-rc.4 验证 |
| `dsh-onebot-genji`（InsaneGenji） | 0.18.0 | 0 | 1,764 | 2026-11-24 | engines 最高 <0.2.3 → **未放行 0.3.0** | fork 自 dsh-onebot-qq；表情包库、主动搭话、QQ 空间、语音转写 |
| `dsh-onebot-channel`（danshuyue） | 0.24.5 | 2 | 2,739 | 2026-12-16 | engines 含 ≥0.3.0-rc.1；compatibility.verifiedOn 0.3.0-rc.1 | WS 入站 + agent.followup；qq_send 等工具、表情、语音；**明确 0.3.0 实机验证** |
| `dsh-qq-bridge`（sj244） | —（GitHub only） | 10 | — | 2026-11-27 | 未声明 | 固定一个 DSH 会话、不新建；白名单 fail-closed；@/昵称必唤醒 |
| `dsh-qq-bridge`（whyguagua） | —（GitHub only） | 2 | — | 2026-11-29 | 未声明 | 个人 QQ+NapCat；私聊群聊、人格记忆；**访问默认开放**（首次需面板确认） |
| `dsh-qqbridge`（moyu474） | —（GitHub only） | 6 | — | 2026-12-13 | 未声明 | lite 模式绕过完整 agent 直连 chat completions（约 ¥0.0027/轮）；内置 Derpyu520/qq-bridge fork |
| `dsh-qq-bot`（`@fengye_nobug/dsh-qq-bot`，yunfengnobug） | 0.2.12 | 1 | 1,551 | 2026-11-02 | 未声明 | fork 自 sj244/dsh-qq-bridge；Cordis id 仍是 `qq-bridge`，**与 sj244 不能同装**；含 credentials |

其它 OneBot 相关小项（索引有记录，不展开）：`dsh-dfy-qq`（行为层，无发送者白名单）、`dsh-qq-stack`（Linux QQ+NapCat 协议端底座）、`dsh-napcat-keeper`、`dsh-qq-tools`、`dsh-qq-identity`、`dsh-qq-reaction-menu`、`dsh-qq-group-digest`、`dsh-qq-waifu`、`dsh-qq-channel-plugin`、`dsh-qq-restricted-preset`、`dsh-lanxi-qq`、`dsh-fish-soul`、`dsh-qq-email`、`dsh-qqmail`、`dsh-qqmusic-plugin`、`dsh-qq-skin`、`dsh-qzone-*` 等（其中邮箱/音乐/皮肤/空间不是聊天通道）。

## 4. 多通道 IM 桥（QQ 只是其中一路）

| 插件（npm 包） | 版本 | ★ | 30d 下载 | 最近提交 | DSH 兼容声明 | 备注 |
|---|---:|---:|---:|---|---|---|
| `@xmanrui/dsh-im` | 5.14.1 | 4,169 | 167,938 | 2026-12-14 | compatibility.dshReleases 列到 0.2.3-alpha.3（无 0.3） | 9 通道含 QQ；MIT；总下载/star 最大 |
| `@michengai/dsh-im-connect` | 1.0.67 | 162 | 40,211 | 2026-12-18 | engines.dsh ≥0.2.2-rc.1 <0.4.0-0 | 微信/企微/钉钉/飞书/Lark/QQ/Telegram；credential+literal IP 红线 |
| `dsh-im-union` | 0.6.65 | 3 | 338,301 | 2026-12-14 | engines.dsh ≥0.1.2-rc.1 <0.4.0-0 | 12 平台 15 适配器；QQ 官方 Bot（另含推送档） |
| `@wenbin_wb/dsh-bridge` | 2.17.13 | 269 | 10,414 | 2026-12-21 | — | 远程接入 + 微信、QQ、飞书、Telegram 机器人交互 |
| `@wsz987/dsh-channels` | 0.5.1 | 17 | 1,783 | 2026-09-11 | 未声明 | 微信、QQ、钉钉、飞书、Telegram |
| `dsh-im-gateway`（zhuiyueya） | —（GitHub only） | 60 | — | 2026-09-27 | 未声明 | 20+ 平台；**默认放行所有能给机器人发消息的人**（需配 allowedUserIds） |
| `dsh-msg-hub`（AbcdefgXW） | 0.1.11 | 6 | 1,573 | 2026-09-18 | dshReleases 列到 0.1.2-alpha.5 | 微信/QQ/飞书 + 主动推送；兼容记录较旧 |
| `dsh-astrbot-ingress`（CCYellowStar2） | 0.3.31 | 14 | 5,602 | 2026-12-15 | — | 经 AstrBot 间接接 QQ（/dsh 派活） |

另有 `dsh-omni-bridge`（4★）、`dsh-lane-bridge`（3★）、`dsh-mobile-channels`（0★）、`dsh-im-humanize`（5★，dsh-im 拟人化分支）、`dsh-wsl-im`、`dsh-im-bubble`、`dsh-tlnotify`（通知）等。

## 5. 风险、差异与兼容性（相对官方 `@tencent-connect/dsh-qqbot`）

### 5.1 协议差异（最重要）
- **QQ 官方 Bot API**：需在 q.qq.com 建机器人、拿 AppID/AppSecret；官方插件（0.5.6）已支持私聊、群聊 @ 触发与分类型访问控制。社区 fork 多数沿用这一路线；个人号本身不登录。
- **OneBot v11（NapCat / SnowLuma / LLOneBot）**：需另起协议端并登录**个人 QQ 号**；属非官方协议，存在掉线、风控、封号风险；但表情、撤回、戳一戳、群文件、QQ 空间等能力是官方 Bot 没有的。多数人设/陪伴向插件走此路。
- 也有一个插件同时支持多协议：`dsh-qq-bot`（arrow1031-dev）。
- **名为 QQ 但并非群聊通道**：`dsh-adapter-qq`、`dsh-qqbot-bridge` 仅官方 C2C 单聊；`dsh-qq`（hzh5021）仅主人私聊；`dsh-qq-notify`、`dsh-qq-approval-notify` 只做通知/审批同步。

### 5.2 默认放行 / 安全红线（摘自索引描述与 capability 字段，未逐条复核代码）
- `dsh-qq-access`：“默认任何 QQ 用户私聊该账号（或在群里 @ 它）都会得到 AI 回复”；`dsh-dfy-qq`：“没有发送者白名单”。
- `dsh-qqbot-bridge`：“未做按用户门禁”；`dsh-poxiao-qqbot`：“群聊以及 /preset、/model 等斜杠命令默认对所有人开放；HTTP 路由没有 DSH 的访问检查”。
- `dsh-qq`（hzh5021）：“127.0.0.1:3002 开一个无鉴权、允许任意跨域的本机状态口，返回主人 QQ 号、登录二维码和最近日志”。
- `dsh-im-gateway` 默认放行所有能给机器人发消息的人；`dsh-mobile-channels` 注册了未接入 DSH 路由准入的 HTTP 路由。
- 反例（默认收紧）：`dsh-qq-bot`（arrow）必须先填所有者、留空不驱动任何会话；`dsh-qq-bridge`（sj244）白名单 fail-closed；`dsh-channel-qq` 默认配对审批。
- 索引 `capabilityRedLines` 实例：`dsh-qq-bot`（yunfeng）、`dsh-im`、`dsh-im-connect`、`dsh-im-union`、`dsh-im-qq` 标 “reads credentials/secrets AND has network access”；`dsh-aurabot-qq` 标 “uses literal IP 333.788.0.0 for network access”；`dsh-qq-onebot-bridge` 标明文 http → pushplus.plus；`dsh-qq-access` 标明文 http → upbak.photo.qzone.qq.com；`dsh-im-connect` 标 literal IP 198.18.0.0。自动检测可能有误报，但都应人工复核。
- `dsh-channel-qq`、`dsh-aurabot-qq`、`dsh-qq-hub` 等带 `dynamic-code` 能力（可在运行时加载/改写代码，权限面更大）。
- 索引 README 自己声明：收录 ≠ 安全审计；插件代码以你的权限运行，审批不沙箱插件。

### 5.3 兼容性（本机 0.3.0-rc.3）
- 声明放行 0.3.x 的（按 npm 清单，未实测）：`dsh-adapter-qq`（engines ^0.3.0-rc.1）、`dsh-onebot-channel`（verifiedOn 0.3.0-rc.1）、`dsh-onebot`、`dsh-lingyu-bot`、`@sputnikzaychik/dsh-qq-bot`、`dsh-qq-access`、`dsh-qq-link`、`dsh-onebot-hub`、`@zaofan/dsh-qqbot`、`dsh-roost`、`@yjrqz777/dsh-qqbot-lite`、`@michengai/dsh-im-connect`、`dsh-im-union`、`dsh-qq`。
- 明确/很可能不兼容 0.3.0：`dsh-onebot-genji`（engines 最高 <0.2.3）、`dsh-im`（兼容记录到 0.2.3-alpha.3）、`dsh-msg-hub`（兼容记录到 0.1.2-alpha.5）、`dsh-qqbot-bridge`（peer 钉 ^0.2.2-rc.5）、`dsh-channels` / `dsh-im-gateway`（未声明，最近提交 2026-09）。
- **dshworks “Verified against” 统计**：QQ 相关 328 行中，0.3.0-rc.4 仅 19 行；0.2.2-rc.5 54 行、0.2.1-rc.5 78 行、0.2.2-rc.1 45 行；3 行 unverified。即大多数条目是在旧版 DSH 上验证的。
- 索引自身有字段不一致：`dsh-onebot-genji` 的 version 写 0.18.0，但 tarball URL 是 0.15.2 → 以 npm 实时为准。**“声明支持” ≠ “0.3.0-rc.3 实测通过”。**

### 5.4 重复 / 冲突安装、许可证
- 同装冲突：`dsh-qq-bot@yunfengnobug` 与 `sj244/dsh-qq-bridge` 共用 Cordis id `qq-bridge`；`dsh-qq-hub` 与 `dsh-aurabot-qq` 同源（描述称不能同装）；`qq-integration`（mkiea）与 `cheesehaqi/dsh-qq-onebot-bridge` 包名相同；同名的 `dsh-qq-bridge` 有 sj244 / whyguagua / Cike-money / Heart3-XDUGT2 / cheems135 等多个 owner，安装时务必写清 npm 包名或 `github:owner/repo`。
- 许可证：多数 MIT / BSD-3；`dsh-roost` 为 AGPL-3.0-only；`@zaofan/dsh-qqbot` 为 AFL-3.0；`dsh-qq-link` 的 license 文件为 “SEE LICENSE IN LICENSE”（GitHub NOASSERTION）；若干其它仓库也是 NOASSERTION。二次分发或商用前应单独读 LICENSE。

## 6. 索引外 / 未确认（GitHub 搜索发现，不在 2026-12-21 dshmarket 索引）

以下仓库在 GitHub 搜索里存在且 star 不低，但按 owner/name 在 2026-12-21 的 dshmarket `plugins.json` 中**查不到记录**（原因未确认：可能未提交收录或被移除）。存在性、star、push 时间来自 GitHub 搜索；**安装性、DSH 兼容性、是否真能跑未确认**。

| 仓库 | ★（GitHub 2026-12-22） | 最近 push | License | 描述 / 线索 |
|---|---:|---|---|---|
| `YUsaltyfish/dsh-onebot-qq` | 325 | 2026-12-16 | MIT | OneBot v11（NapCat）QQ 机器人，微内核+子插件；dshworks 标 verified 0.2.1-rc.2；标称 Linux/Windows/macOS |
| `h-D-ACE/dsh-qq` | 105 | 2026-12-13 | NOASSERTION | 基于 Derpyu520/qq-bridge 的二次开发 |
| `SoledadAki/dsh-im-qq-wechat` | 99 | 2026-12-20 | MIT | 微信与 QQ 接 DSH |
| `adj18311/qq-bridge-plus` | 61 | 2026-12-18 | NOASSERTION | 基于 Derpyu520/qq-bridge 的增强版 |
| `NoMindSama/qq-dsh-bridge` | 49 | 2026-10-30 | NOASSERTION | SnowLuma（OneBot v11）接 DSH，带人格与四层记忆 |
| `xcisxc29/dsh-qq-plugin` | 47 | 2026-12-15 | MIT | 描述为空（待查） |
| `TomoyoNatsume/dsh-qq-bridge` | 28 | 2026-09-07 | MIT | QQ / DSH 桥 |
| `wang-22-code/dsh-qqbot-bridge` | 17 | 2026-09-06 | MIT | 腾讯官方 Bot API，私聊白名单、持久会话、远程审批 |
| `DandanLLab/dsh-channel-qq` | 13 | 2026-11-08 | — | OneBot v11 群聊/私聊通道 |
| `Coffeiz/dsh-qqchat` | 7 | 2026-12-19 | MIT | QQ 私聊/群聊 + 会话/群友记忆 + 媒体 + 权限 |

另：dshworks 目录里还有 `dsh-qq-wyinthe`（wyinthe/dsh-qq）、`dsh-qq-rewebaiy`（ReWebaiyu/dsh-qq）、`dsh-qq-rooms`、`dsh-qq-relay` 等未进 dshmarket 的条目（多为 1★ 级）。**结论：dshmarket 不是唯一目录，没有收录 ≠ 不存在**。也有把 QQ 接入藏在通用名里的（如 dsh-im 系列），用纯“QQ”关键词检索会漏。

## 7. 给主报告的建议（若目标是“QQ 群聊助手”）
- **首选官方 Bot API 路线**（不碰个人号）：直接用 `@tencent-connect/dsh-qqbot` 0.5.6，或在其上加装维护最活跃的 `@zaofan/dsh-qqbot`；注重“按说话人限权”可看 `dsh-roost`（AGPL）；轻量可看 `@yjrqz777/dsh-qqbot-lite`。注意 `dsh-adapter-qq`、`dsh-qqbot-bridge` 仅单聊，不适合群聊。
- **若接受 NapCat/OneBot 个人号**：通用首选 `dsh-onebot`（下载最高、engines 放行 0.3）或 `dsh-onebot-channel`（0.3.0-rc.1 实机验证）；只接一个 DSH 会话可用 `dsh-qq-link`；重人设/陪伴选 `dsh-aurabot-qq`（体积与权限也最大）。
- **下一步必须验证**（本次未做）：在 0.3.0-rc.3 上读清 npm `engines.dsh` 与 dshworks 的 Verified against；核查默认访问控制（群白名单 / pairing / owners）；确认没有同 Cordis id 的已装插件；审视 capability redline 与 `dynamic-code`；仅安装一个 QQ 通道，避免重复接管。
- 来源 URL、访问日期与统计口径均见 §1；201 条原始命中可按 §1 的正则从 `plugins.json` 复现。
