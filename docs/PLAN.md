# 计划：DeepSeek API 接入 QQ 群聊助手

> **v2 更新（2026-12-23）**：本文件为 v1（2026-12-22）历史记录。当前状态、根因修复、大肥鱼设定卡、表情包/文件/远程任务和一键脚本以 [README](../README.md) 和最新更新为准：v2 → [V2-UPDATE.md](V2-UPDATE.md)，v3 → [V3-UPDATE.md](V3-UPDATE.md)，v4（最新）→ [V4-UPDATE.md](V4-UPDATE.md)。


> 执行日期：2026-12-22（Asia/Shanghai）  
> 目标机器：本机 Windows，DSH 0.3.0-rc.3，独立 `qqbot` profile  
> 当前状态：**部署已完成到“等待你扫码绑定”**。扫码与真实群聊验收需要你本人用手机 QQ 完成。

## 1. 目标与验收口径

做一个只在可信 QQ 群内使用的 DeepSeek 群聊助手：

- 群里 **@机器人** 才触发，默认不在群里主动插话。
- 每个群一个独立 DSH 会话，保留上下文；群与群之间不共享会话。
- 模型经 DeepSeek API 调用；默认走本机 DSH 已登录的 DeepSeek 账号（`deepseek-account/deepseek-flash`），也可以切到 API Key 路由（`deepseek-official`）。
- 不登录个人 QQ 号、不使用 NapCat/OneBot 等非官方协议；使用 QQ 官方 Bot API。
- 群聊能力采用最小权限：`chat` 预设（仅联网搜索/网页抓取）、群白名单、命令白名单、@ 触发。

验收分成两段：

| 阶段 | 验收标准 | 谁来做 | 状态 |
|---|---|---|---|
| M0 调研选型 | 官方/社区/开源路线对照，明确推荐及原因 | 助手 | 完成 |
| M1 部署 | 独立 profile + 官方 QQ 插件安装，不污染 `desktop` profile | 助手 | 完成 |
| M2 加固与启动 | 配置生效；服务在 127.0.0.1:61683 运行；等待扫码 | 助手 | 完成 |
| M3 QQ 绑定 | 手机 QQ 扫码后插件状态变为 `bound` / 在线 | **你** | 待做 |
| M4 群聊验收 | 群白名单/命令白名单配置完成；@ 有回复、不 @ 不回复 | **你**（助手给步骤） | 待做 |
| M5 运行交接 | 启动/停止/状态/回滚/API Key 切换均有文档 | 助手 | 完成 |

## 2. 关键决策（架构决策记录）

| 决定 | 选择 | 不选什么 / 原因 |
|---|---|---|
| 接入渠道 | **QQ 官方 Bot API（QQ 开放平台）** | 不选 NapCat/OneBot 个人号：非官方协议，存在风控/封号与合规风险；官方 Bot 有正式群聊入口。 |
| 运行框架 | **DSH + 腾讯官方 `@tencent-connect/dsh-qqbot`** | 不自写 QQ 协议。DSH 内部已有会话、preset、工具权限、模型路由；插件由腾讯 `tencent-connect` 组织维护。 |
| 插件版本 | Git `main` 的 **`0f84f1f5`**（包版本仍显示 0.5.6） | 不直接用 npm `0.5.6`：发布早于 DSH 0.3 适配，缺 #153/#159 等修复（详见审计）。main 属于未发版代码，只声明验证到 0.3.0-rc.1；风险已记录。 |
| Profile | 新建独立 **`qqbot`**，模板 = `web` | 不装进 `desktop`：保留桌面对话/凭据不动，且 0.3.0-rc.3 上对 main 分支还没做完整运行时验收。 |
| 模型 | `deepseek-account/deepseek-flash` | 当前无 `DEEPSEEK_API_KEY`。复用 DSH 已登录 DeepSeek 账号；要 API Key 时可切换。 |
| 工具权限 | `preset: chat` | 不能沿用 DSH 默认 `ptc`/`standard`：它们含 PowerShell、文件读写等工具；群成员若能驱动，会形成本机文件/命令外泄面。 |
| 访问控制 | 私聊/群/斜杠命令全部 **allowlist** | 插件实际代码默认是 `open`（与 CHANGELOG 说法不一致）；显式收紧，空名单 fail-closed。 |
| 触发方式 | `requireMention: true` | 先只做 @ 触发。要“always 模式”必须群主在手机 QQ 放权并把 `requireMention` 改为 false，另见调试文档。 |
| 部署形态 | 独立本机 DSH Web host，仅监听 `127.0.0.1:61683` | 不暴露公网；QQ 连接由插件主动出站 WebSocket，不需要公网 IP/域名。 |

## 3. 实施阶段（实际执行记录）

1. **盘点本机**：Windows、DSH `0.3.0-rc.3`、Electron 内置 Node `24.22.3`、`desktop` profile 默认模型为 `deepseek-account/deepseek-flash`；没有 `DEEPSEEK_API_KEY`、没有 QQ 凭据、没有现成 `qqbot` profile。
2. **调研**：并行完成四份报告（QQ 官方平台、开源生态、DSH 插件审计、DSH 社区插件库），见 `research/`。
3. **创建隔离环境**：从出厂 `web` 模板初始化 `C:\Users\ASUS\.dsh\profiles\qqbot`（`dsh-base` + `dsh-web-app`），不动 `desktop`。
4. **安装插件**：用 DSH 自带的 pnpm 11.28.5 安装 `github:tencent-connect/dsh-qqbot#0f84f1f5…` 到 `qqbot`；37 个包，约 21 秒；DSH 兼容门禁通过。
5. **写加固配置**：`preset: chat`，三类 allowlist，`requireMention: true`，隔离 `cwd`，群/私聊提示词，模型/预设/访问配置均已通过 live RPC 回读确认。
6. **启动并验证**：启动 `qqbot` profile，监听 127.0.0.1:61683；确认 Web boot 含 QQ 客户端插件；`bind.state` = `waiting`（已生成二维码/绑定链接）；`config.get` 与配置一致；模型目录能看到 2 个 DeepSeek Account 模型。
7. **交接**：等待你完成 QQ 扫码、入群、白名单配对与验收；按 `docs/DEBUGGING.md` 逐项做。

## 4. 需要你完成的部分（最短路径）

1. 在 [QQ 开放平台](https://q.qq.com/) 登录并创建 QQ Bot（个人自用可先走快速创建；长期使用建议完成个人实名认证）。
2. 打开本机 QQ 机器人控制台（链接见 `run/qqbot-url.txt`，也见 `docs/DEBUGGING.md`）→ 设置 → QQ 机器人 → 手机 QQ 扫码绑定。
3. 用最新版手机 QQ，把机器人加进你是群主或管理员的群。
4. 在 QQ 机器人设置里：群聊白名单生成**配对码**，在群里 **@机器人** 后发送；命令白名单也生成配对码发给它，把自己设为命令 owner。
5. 群里 @机器人 发消息验收；按 `docs/DEBUGGING.md` 的清单逐项确认。

> 为什么加群后还要配对码？因为我把 `groupMode` 设为 `allowlist` 且初始为空（安全默认）。配对码认领路径在访问控制之前生效，所以可以完成“先收紧、后授权”。

## 5. 风险、限制与回退

- **主要功能依赖你完成扫码**：助手不能代替你扫手机 QQ。未扫码前只验证到插件加载/配置/绑定状态机，不等于真实群聊客户端验收。
- **版本风险**：插件 `main` 是未发版提交；作者声明 0.3.0-rc.1 运行时验证，本机是 rc.3。已通过兼容门禁并成功加载/启动，但 `/model`、`/compact`、工具注册等 rc.3 行为未做真实端到端验证。当前 `chat` preset 本来就不用文件/视觉工具。
- **许可**：`@tencent-connect/qqbot-connector@1.2.0` 声明 `UNLICENSED`；个人自用风险有限，若对外分发/商用先确认许可。
- **安全**：群聊白名单 ≠ 模型工具权限；本部署用 `chat` preset 把工具限制在 `web_search`/`web_fetch`。禁用场景不要切回 `standard`/`ptc`。另 AppSecret 将以明文写入 `qqbot` 的 `cordis.patch.yml`（插件机制如此）。
- **回退**：停止 `qqbot` 服务后删除新建的 `qqbot` profile 即可回到部署前；`desktop` 未改（哈希核对通过）。详见 `docs/DEPLOYMENT.md`。

## 6. 关联文档

- 架构与选型：`docs/ARCHITECTURE.md`
- 部署与运维：`docs/DEPLOYMENT.md`
- **需要你调试/验收**：`docs/DEBUGGING.md`
- 安全与合规：`docs/SECURITY.md`
- 验证证据：`docs/VERIFICATION.md`
