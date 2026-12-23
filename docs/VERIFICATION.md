# 验证记录（如实区分已验证 / 未验证）

> **v2 更新（2026-12-23）**：本文件为 v1（2026-12-22）历史记录。当前状态、根因修复、大肥鱼设定卡、表情包/文件/远程任务和一键脚本以 [README](../README.md) 和最新更新为准：v2 → [V2-UPDATE.md](V2-UPDATE.md)，v3 → [V3-UPDATE.md](V3-UPDATE.md)，v4（最新）→ [V4-UPDATE.md](V4-UPDATE.md)。


> 验证时间：2026-12-22 23:45–23:50（Asia/Shanghai）。本部署**尚未完成 QQ 扫码**；下表只覆盖扫码之前的可验证范围。

## 1. 已验证（通过）

| # | 检查 | 结果 | 证据 |
|---|---|---|---|
| 1 | DSH 运行版本 | `0.3.0-rc.3` | `D:\DSH\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh\package.json`；`logs\dsh-version.txt` |
| 2 | 运行时 Node | `v24.22.3`（Electron 44.11.5） | 以 `ELECTRON_RUN_AS_NODE=1` 调用 `DSH_NODE_EXECUTABLE` |
| 3 | `qqbot` profile | 由 shipped `web` 模板新建（`dsh-base`、`dsh-web-app`、`@tencent-connect/dsh-qqbot`） | `C:\Users\ASUS\.dsh\profiles\qqbot\package.json` |
| 4 | 插件来源 | Git main `0f84f1f5610cfae8a24ea3c9ac2a280ac8e762a7`；manifest 0.5.6；MIT | `qqbot\package.json`、`pnpm-lock.yaml`；`logs\qqbot-install.out.txt` |
| 5 | 安装结果 | exit 0；37 包；20.9s；`+ @tencent-connect/dsh-qqbot 0.5.6` | `logs\qqbot-install.out.txt` |
| 6 | main 版 0.3 修复已进产物 | `lib/session/session-manager.js` 无 `dsh-session/fork` 导入、有根 `buildForkSeed`；`lib/gateway/bootstrap.js` 用 `ctx.inject(["tools"` 注册 | 对已装文件静态检查 |
| 7 | 配置组合 | `--profile qqbot --dump-config` exit 0、stderr 空；`im-qqbot` 配置为加固后版本 | `logs\qqbot-composed-configured.txt`（53,926 字节） |
| 8 | `desktop` profile 未改 | 部署前备份与当前 `cordis.patch.yml`、`package.json`、`cordis.yml` 哈希逐一相等 | `logs\profile-backup-20261222-233126` |
| 9 | 服务启动 | `qqbot` 进程 PID 32832；监听 `127.0.0.1:61683` | `run\qqbot.pid`；`Get-NetTCPConnection`；`logs\qqbot-server.out.log` |
| 10 | Web UI 加载插件 | `GET /` → 200（51,674 字节），`__DSH_BOOT__` 含 `@tencent-connect/dsh-qqbot` 客户端条目 | `logs\qqbot-index.html` |
| 10a | 设置页真实渲染（Chromium/CDP） | 无头 Edge 打开控制台 → 点《预览版说明》的“继续” → 点左侧“QQ 机器人” → 页面显示扫码二维码、三个访问模式均高亮“白名单”、未绑定时提示“先完成 QQ 机器人绑定，才能配置认领” | `logs\qqbot-ui-qqbot-page.png`；`logs\qqbot-ui.png` |
| 11 | 插件 host 已激活 | RPC `POST /api/dsh-qqbot/bind` → `bind.state` 返回 `ok:true`, `phase:"waiting"`, `url`/`qrSvg` | `run\qqbot-bind-link.txt`、`run\qqbot-bind-qr.svg`；`logs\qqbot-status-latest.txt` |
| 12 | live 配置与设计一致 | `config.get`：`provider=deepseek-account`, `model=deepseek-flash`, `preset=chat`, `access` 三 allowlist，`requireMention=true`，`cwd=D:\Work\chat\qqbot-workspace` | `logs\qqbot-live-config.json` |
| 13 | 模型 provider 可用性 | `model.options`：providers = deepseek-official / deepseek-account；presets 含 `chat`；`model.catalog`：deepseek-account 有 `deepseek-flash`、`deepseek-v4-pro`，deepseek-official 为 0 个（无 API Key） | `logs\qqbot-live-options.json`、`logs\qqbot-live-models.json` |
| 14 | DSH 登录态在 qqbot profile 可用 | stderr 出现 `[llm-deepseek-account] model listing from https://api.deepseek.com/models loaded 2 model(s), skipped 0 row(s)`；模型目录返回 2 个模型 | `logs\qqbot-server.first-boot.err.log`；模型目录 RPC |
| 15 | 绑定前访问端点状态 | `/api/dsh-qqbot/account` 在 waiting 态为 404（`bootstrapGateway` 未启动，属预期）；`config`/`bind` 正常 | 本次 RPC 测试记录 |

## 2. 未验证（需要你扫码后做）

| 未验证项 | 为什么 | 你的验收动作 |
|---|---|---|
| 手机 QQ 扫码成功 | 需要你本人扫码，助手无法代替 | `docs/DEBUGGING.md` 第 2 步；核对 `phase=bound` |
| QQ 网关连接/心跳/重连 | 需真实凭据与 QQ 平台账号 | 设置页连接状态；`qqbot-ctl.ps1 status` |
| 私聊实际收发、模型实际生成 | 需绑定后才能产生 QQ 入站消息 | 第 5.1 步 |
| 入群、群白名单/命令 owner 配对码 | 需要你的群与手机 QQ | 第 3、4 步 |
| 群聊 @ / 不 @ 行为 | 同上 | 第 5.2 步 |
| 提示词注入与工具隔离的模型层效果 | 只有真实生成才能观察 | 第 5.3 步；chat 预设的 allow 静态已核对 |
| `/model`、`/compact` 等 main 版修复的运行时效果 | 0.3.0-rc.3 上无官方 E2E 结果 | 绑定后先只做普通聊天；非必要不测试 `/model` |
| 设置页 UI 的按钮/扫码图像实际渲染 | 本次只通过 HTTP/RPC 验证，没点 UI | 用浏览器打开控制台；若 UI 异常，回传截图 |
| DeepSeek API Key 路由 | 当前无 `DEEPSEEK_API_KEY`，`deepseek-official` 目录为空属预期 | 若需要，按 `docs/DEPLOYMENT.md` 切换 |
| 图片/文件发送/视觉 | 当前 `chat` preset 不暴露这些工具，vision 关闭 | 不是本次目标 |

## 3. 关键证据摘要（可直接核对）

- 启动 URL：见 `run\qqbot-url.txt`（token 为本机控制台凭据，不在此重复）。
- 当前绑定状态：`QQBot phase: waiting`（每约 10 分钟自动刷新二维码/链接；`status` 可重新取）。
- 配置回读（安全字段）：
  ```json
  {"provider":"deepseek-account","model":"deepseek-flash","preset":"chat","requireMention":true,
   "access":{"c2cMode":"allowlist","c2cAllow":[],"groupMode":"allowlist","groupAllow":[],"commandMode":"allowlist"},
   "cwd":"D:\\Work\\chat\\qqbot-workspace"}
  ```
- 模型目录：deepseek-account: `deepseek-flash`（DeepSeek-V4.1-Flash，text+image）、`deepseek-v4-pro`（text）；deepseek-official: []（无 API Key）。
- 预置 preset：standard / chat / ptc / minimal / cordis（chat 已生效于 QQ 插件）。
- 进程：`qqbot-ctl.ps1 status` 当前显示 `Process: running (PID 32832)`。

## 4. 证据文件索引

- `logs\qqbot-install.out.txt` / `.err.txt` — 安装
- `logs\qqbot-composed-configured.txt` — 配置后的 composition（含 `im-qqbot` 覆盖）
- `logs\qqbot-live-config.json`、`logs\qqbot-live-options.json`、`logs\qqbot-live-models.json` — live RPC
- `logs\qqbot-index.html` — Web boot payload
- `logs\qqbot-server.out.log`、`logs\qqbot-server.err.log`、`logs\qqbot-server.first-boot.*.log` — 启动与模型目录日志
- `logs\profile-backup-20261222-233126` — 部署前 desktop 备份（证明未改）
- `logs\qqbot-status-latest.txt` — 最后一次 status 输出（含当前 token URL，注意保管）
- `research\dsh-qqbot\audit-evidence.json` — 审计原始数据
