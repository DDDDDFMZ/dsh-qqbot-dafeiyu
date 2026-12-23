# 部署与运维 Runbook

> **v2 更新（2026-12-23）**：本文件为 v1（2026-12-22）历史记录。当前状态、根因修复、大肥鱼设定卡、表情包/文件/远程任务和一键脚本以 [README](../README.md) 和最新更新为准：v2 → [V2-UPDATE.md](V2-UPDATE.md)，v3 → [V3-UPDATE.md](V3-UPDATE.md)，v4（最新）→ [V4-UPDATE.md](V4-UPDATE.md)。


> 状态时间：2026-12-22 23:45（Asia/Shanghai）。实际部署已在 `qqbot` profile 完成并启动；**尚未扫码绑定**，因此当前 `bind.state = waiting`。

## 1. 一分钟速览

| 项目 | 位置 / 值 |
|---|---|
| 独立 profile | `C:\Users\ASUS\.dsh\profiles\qqbot`（原 `desktop` 未改动） |
| 插件 | `@tencent-connect/dsh-qqbot` @ `github:tencent-connect/dsh-qqbot#0f84f1f5610cfae8a24ea3c9ac2a280ac8e762a7` |
| 生效配置 | `C:\Users\ASUS\.dsh\profiles\qqbot\cordis.patch.yml` |
| 配置基线副本 | `D:\Work\chat\config\qqbot.cordis.patch.yml` |
| 控制台地址 | `http://127.0.0.1:61683/`（仅本机回环）；带 token 的当前 URL 在 `run\qqbot-url.txt` |
| 进程 | 后台 DSH Web host；PID 在 `run\qqbot.pid`；当前约 PID 32832（以文件为准） |
| 扫码绑定 | `run\qqbot-bind-link.txt` / `run\qqbot-bind-qr.svg`（运行 status 会刷新）；当前 state 为 `waiting` |
| 模型 | `deepseek-account` / `deepseek-flash`（当前不消耗 API Key；复用 DSH 已登录账号） |
| 预设 / 权限 | `preset: chat`；三类访问名单均为 `allowlist`；群聊需要 `@机器人` |
| 服务日志 | `logs\qqbot-server.out.log`、`logs\qqbot-server.err.log` |

**安全提醒**：`run\qqbot-url.txt` 里的 URL 自带本机 Web 控制台登录 token，等价于控制台密码；不要发到公开群/仓库。只在本机浏览器打开。

## 2. 日常操作

在 PowerShell 中：

```powershell
cd D:\Work\chat

# 查看状态：进程、QQ 绑定阶段、当前模型/权限；等待态会刷新绑定链接与 QR 文件
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qqbot-ctl.ps1 status

# 启动（幂等；默认端口 61683；不自动弹浏览器）
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qqbot-ctl.ps1 start

# 停止
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qqbot-ctl.ps1 stop
```

- 启动脚本把 stdout/stderr 写到 `logs\qqbot-server.*.log`，把 DSH 打印的带 token URL 写到 `run\qqbot-url.txt`。
- 该 profile 与 Desktop 共用 `$DSH_HOME`，所以控制台侧栏会看到既有的 `chat`、`DataStructure` 等工作区（同一份 workspace 注册表）；**QQ 会话只使用自己的 `cwd`（`D:\Work\chat\qqbot-workspace`）**，两边会话不混用。
- 重启后 token 会变；旧链接失效时，重新运行 `start` 或读 `run\qqbot-url.txt`。
- 重启机器后服务不会自己起来（本次未创建系统计划任务）；需要时运行一次 `start` 即可。

## 3. 本次实际执行记录（可复现）

DSH 的 CLI 在 Desktop 安装包内（asar），本机系统 `pnpm` 不在 PATH。为此仓库提供两个薄包装：

- `scripts\dsh-cli.ps1`：用 Electron 内置 Node（24.22.3）调 `@deepseek-ai/dsh/lib/bin.js`；
- `scripts\bin\pnpm.cmd`：指向 DSH 自带 pnpm 11.28.5。

执行过的关键命令如下（顺序执行；**只在从零重做时用**。若 `qqbot` profile 已存在，跳过第 1 步，绝不能用 `--from-default-profile`，它会重建并清掉已有凭据；执行第 4 步也会用不含凭据的基线覆盖，需重新扫码）：

```powershell
cd D:\Work\chat

# 1) 新建 qqbot profile（从 shipped web 模板：dsh-base + dsh-web-app）
$env:DSH_CLI_ARGS_JSON = '["--profile","qqbot","--from-default-profile","web","--dump-config"]'
& .\scripts\dsh-cli.ps1 | Out-Null      # 只需初始化 + 校验；输出可忽略

# 2) 让 DSH CLI 找到自带 pnpm
$env:PATH = "D:\Work\chat\scripts\bin;$env:PATH"

# 3) 安装固定到 main commit 的腾讯官方插件（关键：不是 npm 0.5.6）
$env:DSH_CLI_ARGS_JSON = ConvertTo-Json @('plugin','--profile','qqbot','add','github:tencent-connect/dsh-qqbot#0f84f1f5610cfae8a24ea3c9ac2a280ac8e762a7') -Compress
& .\scripts\dsh-cli.ps1

# 4) 应用加固后的 profile 覆盖层（见 config/qqbot.cordis.patch.yml）
Copy-Item .\config\qqbot.cordis.patch.yml "$env:USERPROFILE\.dsh\profiles\qqbot\cordis.patch.yml" -Force

# 5) 启动并检查
& .\scripts\qqbot-ctl.ps1 start
& .\scripts\qqbot-ctl.ps1 status
```

说明：`dsh plugin ... add` 会重写 profile 的 `package.json`/lockfile，并把 bundle 追加到 `dsh.profile.bundles`；它不会改写已有的 `cordis.patch.yml`。

安装输出：37 个包，约 20.9 秒，`+ @tencent-connect/dsh-qqbot 0.5.6`，exit 0。日志见 `logs\qqbot-install.out.txt`。pnpm 的 peer 警告属 DSH profile 的预期（`autoInstallPeers false`）；DSH 兼容门禁通过。

## 4. 当前生效配置（重点）

来源：2026-12-22 通过 qqbot 本机 RPC `dsh-qqbot/config/config.get` 回读，存档 `logs\qqbot-live-config.json`。

| 字段 | 值 | 作用 |
|---|---|---|
| `provider` / `model` | `deepseek-account` / `deepseek-flash` | 本次模型路由；复用 DSH 登录态 |
| `preset` | `chat` | 只暴露 `web_search`、`web_fetch`；无本地文件/终端工具 |
| `cwd` | `D:\Work\chat\qqbot-workspace` | 独立 QQ 会话工作目录 |
| `requireMention` | `true` | 群聊仅 @ 触发 |
| `access.c2cMode` | `allowlist` | 私聊仅白名单；扫码后自动加入扫码者 |
| `access.groupMode` | `allowlist` | 群聊仅白名单；**初始为空，需配对码** |
| `access.commandMode` | `allowlist` | 斜杠命令仅命令白名单 owner；初始为空，需配对码 |
| `historyLimit` | `10` | 群历史缓冲（未 @ 的消息也会记录后交给模型作背景） |
| `streaming` | `true` | 私聊可流式；群聊由插件固定为不流式 |
| `textChunkLimit` | `4500` | 长回复分条 |
| `processingTimeoutMs` | `1800000` | 单轮上限 30 分钟 |
| `media.enabled` | `true` | 下载图片/视频到 `~/.dsh-qqbot/media`（默认 24h 清理） |
| `vision.enabled` | `false` | 未启用视觉；chat 预设也没有图片工具 |
| `sendFile.restrictPaths` | `true` | 发送文件路径白名单 |
| `proactiveDelivery.externalTurns` | `c2c` | 非 QQ 发起的回合仅在私聊时主动推回 QQ；群聊不发 |

### 修改配置

1. **优先用控制台**：`http://127.0.0.1:61683/` → 设置 → QQ 机器人。保存会写入 profile 的 `cordis.patch.yml` 并 HMR 重载。
2. 若 UI 没暴露的字段（如 `proactiveDelivery`），直接编辑 `C:\Users\ASUS\.dsh\profiles\qqbot\cordis.patch.yml`，保存后 HMR 自动重载；也可 `qqbot-ctl.ps1 stop` 后改再 start。
3. **警告**：`config/qqbot.cordis.patch.yml` 是初始基线快照，不含扫码后写入的 `appId`/`appSecret`。**绑定后不要用这个基线文件整份覆盖 profile 的文件**，否则需要重新扫码。Loader 对 `config` 是整块替换（不深合并）；手工修改时必须保留其他字段。

### 切到 DeepSeek API Key 路由（可选）

当前运行的是 `deepseek-account`（DSH 已登录的 DeepSeek 账号）。如果你要用独立 DeepSeek API Key：

1. 打开 qqbot 控制台 → 设置 → 模型 → **DeepSeek API** → 填入 API Key（保存到 `$DSH_HOME/.credentials.yaml` 的 `DEEPSEEK_API_KEY` 引用，不以明文进插件配置）。
2. 设置 → QQ 机器人 → 模型 改为 `deepseek-official/deepseek-flash`（或 `deepseek-official/deepseek-v4-pro`），保存并等 HMR 重载；或让 owner 在 QQ 里执行 `/model deepseek-official/deepseek-flash`。
3. 用 `qqbot-ctl.ps1 status` 或 RPC 的 `model.catalog` 确认 `deepseek-official` 下显示模型。当前未配 Key 时该 provider 的模型列表为空，这是正常的。

> 不要用旧 README 里的 `deepseek-chat`；这台 DSH 0.3.0-rc.3 的目录里是 `deepseek-flash` 和 `deepseek-v4-pro`。也不要把 Key 填进插件配置。

## 5. 绑定后的自动变化（了解即可）

- 扫码成功后，插件自动写 `appId`/`appSecret` 到 `qqbot` profile 的 `im-qqbot.config`，把 `c2cMode` 设为 `allowlist` 且 `c2cAllow=[扫码者 openid]`，然后 HMR 重载并连接 QQ 网关。
- 群白名单/命令白名单**不会自动加**；需要你在设置页生成配对码认领（见 `docs/DEBUGGING.md`）。
- 绑定后的凭据只存在 `qqbot` profile；停用 `desktop` 不影响。

## 6. 回退 / 清理

部署前没有 `qqbot` profile，`desktop` 三个核心配置与部署前备份哈希一致（`cordis.patch.yml`、`package.json`、`cordis.yml`）；所以最干净的退路是删除新建的 profile：

```powershell
cd D:\Work\chat
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qqbot-ctl.ps1 stop
# 先确认路径无误，再只删新建的 profile（不要删 desktop）
Remove-Item -LiteralPath "$env:USERPROFILE\.dsh\profiles\qqbot" -Recurse -Force
# 可选：移除本部署的运行时/数据
# Remove-Item -LiteralPath "$env:USERPROFILE\.dsh-qqbot" -Recurse -Force
```

- 若只想临时停用：跑 `qqbot-ctl.ps1 stop` 即可，不需要删除 profile。
- 想保留 QQ 配置但移回插件发布版：`dsh plugin --profile qqbot add @tencent-connect/dsh-qqbot@0.5.6`（需先停服/接受上文风险）；**不建议**在 0.3.0-rc.3 上用。
- 已绑定后的解绑：QQ 机器人设置页 → 解绑（会清除 `appId`/`appSecret` 并重载；保留会话与其他配置）。

## 7. 日志与验证证据

| 文件 | 用途 |
|---|---|
| `logs\qqbot-install.out.txt` | 安装过程（GitHub commit 拉取、37 包、完成） |
| `logs\qqbot-composed-configured.txt` | 配置生效后的完整 composition dump（53KB） |
| `logs\qqbot-live-config.json` | 当前 live `config.get` 回读 |
| `logs\qqbot-live-options.json` / `qqbot-live-models.json` | 当前 provider / preset / 模型目录（账号路由 2 个模型；API key 路由为空） |
| `logs\qqbot-server.out.log` | 当前 qqbot host 启动输出（含带 token URL） |
| `logs\qqbot-server.first-boot.err.log`（同 `.err.log.prev`） | 首次启动 stderr：`[llm-deepseek-account] ... loaded 2 model(s)`；当前 `.err.log` 为空表示重载后没有新报错 |
| `logs\qqbot-index.html` | Web boot 页面（含 `@tencent-connect/dsh-qqbot` 客户端模块注册） |
| `logs\qqbot-profile-before-config-20261222-234048` | qqbot profile 写加固配置前的 `cordis.patch.yml` / `package.json` / lockfile 备份 |
| `docs\VERIFICATION.md` | 验证结果、边界、未验证项 |

## 8. 运行注意

- 这是本机后台进程，不是 Windows 服务；退出/重启机器后要重新 `start`。要保持 QQ 机器人在线，机器需开机且 DSH host 在运行。
- 只监听 `127.0.0.1:61683`；不要把端口映射到公网或改 `--host 0.0.0.0`（Web 控制台可改配置/解绑）。
- QQ 机器人平台保持事件订阅方式为 **WebSocket**；如你改成 Webhook，本机部署的网关不一定能按预期工作。
- 若外部环境变化（升级 DSH、升级插件、换 QQ Bot 凭据）后，请重新走一遍 `docs/DEBUGGING.md` 的验收。
