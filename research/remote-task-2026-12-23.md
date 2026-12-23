# QQ 私聊 owner 远程任务：现有能力、推荐路径与安全边界

> 调研日期：**2026-12-23**（Asia/Shanghai）｜对象：`qqbot` profile（官方插件 main `0f84f1f5`，manifest 0.5.6）｜**只读调研，未改配置 / profile / 进程**。
> 结论：**不用开发**。官方插件 main 的 `/preset` + DSH 的 agent preset / 沙箱 / 审批已经覆盖：owner 在 c2c 私聊 `/preset standard` → `/new` 即可用 DSH 工具。
> 版本口径：任务书沿用 12-22 的 `0.3.0-rc.3`；12-23 实测 `dsh --version` 与 app.asar 内 `@deepseek-ai/dsh` 均为 **0.3.0-rc.4**（`logs/dsh-version.txt` 是 12-22 的旧记录）。下文按 rc.4 的打包代码 + 实读会话日志核对；chat 的 `complete: true` 在 rc.3 期 composed 快照里也存在（`logs/qqbot-composed-configured.txt:951-956`）。
> 12:38–12:40 已由 lead 应用 **v2 配置**：chat persona 改 `complete:false`（提示段生效）、chat 工具 allow 扩为 6 项、directPrompt 重写、`model-prefs.json` 三表清空。§1 / §4 / §5.4 已按 v2 现状更新（本轮只读，改配置的不是本调研）。

## 0. 给 lead 的短答

1. **可行，零开发**：owner 在 c2c 私聊发 `/preset standard`，再发 `/new`；下一条消息起，该 c2c 新会话带 pwsh/fs 等工具。默认值与群聊仍是 `chat`（v2 为 web_search / web_fetch + 4 个 QQ 媒体工具，仍无 fs/pwsh）。
2. **c2c 与 group 天然隔离**：`sessionKey = qqbot:<appId>:<scope>:<peerId>`，含 scope + peerId；`/preset` 的覆盖写 `~/.dsh-qqbot/model-prefs.json` → `presets[sessionKey]`，只影响该 key。c2c 内也是每个 openid 一个 key。
3. **群聊继续安全**：保持 `groupMode=allowlist`、群 preset=chat；**不要**把 `commandMode` 改 `open`；**不要**在群里认领“斜杠命令白名单”/把群成员加进 owner（`/preset` 的鉴权是 owners，不是 c2cAllow）。
4. **v2 的 prompt 已就绪（12:38）**：v1 时 chat 的 persona `complete:true` 会**抑制 qqbot 注册的 prompt 段**（旧会话日志可证：system/message 的 sections 只有 `deployment:persona-prefix`，全文无 groupPrompt/directPrompt）。v2 已改 `complete:false` 并重写 directPrompt（去掉了“只有联网搜索…”的旧句，且写明 `/preset standard` → `/new` → 任务 → `/preset reset` → `/new`）→ 提示段现在会随 chat/standard 生效。**注意 v2 directPrompt 的“权限和审批仍会按 DSH 设置弹 QQ 确认”只是概括：实际只有升权才弹（§5.3）。**
5. **安全边界**：`/preset` 只换 agent preset，**不动沙箱/审批**。实读：`permission/preset=workspace-write`、`sandbox/mode=workspace-write`、`approval/policy=ask`。workspace-write 只限**写**（Windows 是 partial：**读不受限、网络不受限**）；只有显式 `sandbox_permissions` 升 `danger-full-access` 才弹 QQ「允许一次/拒绝」卡（没有“永远允许”）；工作区内的读写/命令**不弹**。
6. **必须收尾**：`/preset reset` → `/new`。只 reset 不 `/new` 时，旧 standard 会话仍按 header 的 `agentPreset` 恢复（重启/闲置回收也一样）。
7. **社区有替代通道，但不推荐**（§8）：dsh-roost / @zaofan/dsh-qqbot / dsh-qqbot-bridge 等；官方 main 已覆盖，不必再装第二套 QQ 通道。

## 1. 现状快照（只读，12-23 12:30–12:45 +08；含 lead 12:38 的 v2）

- 进程 PID 13952（12:38:48 重启后）`--profile qqbot`；live 实读：bind `phase=bound`，`connection.state=connected`。
- `cordis.patch.yml`（v2）：`preset: chat`、`cwd: D:\Work\chat\qqbot-workspace`、三个 access 都 allowlist（owners=1、c2cAllow=1、groupAllow=1，owners 与 c2cAllow 同一人）、`requireMention=false`、`sessionIdleTimeout=3600000`、`messageHandlingMode=interrupt`、`showToolResults=false`、`sendFile.restrictPaths=true`。
- v2 改动：`preset-chat` 的 persona 改 `complete:false`（prefix 读 `config/persona-dafeiyu.md`）；chat 的 `tool-registry-native.allow` 扩为 6 项：web_search、web_fetch、qqbot_send_file、qqbot_describe_image、send_meme、meme_list；directPrompt 重写（含 /preset 指引）；sendFile.extraRoots 加 meme 目录；已装 dsh-meme。
- `~/.dsh-qqbot/model-prefs.json` 于 12:38:47 清空：`presets:{}`、`overrides:{}`、`sessionIds:{}`（备份 `logs/model-prefs-before-v2-session-reset.json`）→ 下一条消息会新建会话；旧群 session `session-116b061f-…` 文件还在（v1 的 chat 会话）。
- 旧 session 实证（v1）：header `agentPreset:"chat"`、cwd；seq 0–2 写了 `permission/preset:"workspace-write"`、`sandbox/mode:"workspace-write"`、`approval/policy:"ask"`；`request/header.tools` 只有 `web_fetch`、`web_search`；system/message 的 `sections` 只有 `deployment:persona-prefix`（→ v1 的 complete:true 压掉 qqbot prompt 段；v2 已改）。
- `D:\Work\chat\qqbot-workspace` 只有 `README.md`。standard 的 `agent-instructions` 只读 AGENTS.md / CLAUDE.md（本目录及父级都没有），不会读这个 README。
- **验证边界**：本轮未改运行时，`/preset standard` → `/new` → 工具调用这条端到端切换未实测；结论来自 main 源码 + 会话实读 + DSH 官方文档（§9）。

## 2. `/preset` 的准确语义（源码级）

| 输入 | 行为 | 回复/备注 |
|---|---|---|
| `/preset` | 列出 `agentPresets.list()` 的可用项 + 当前项（`record.agentPreset ?? getEffectivePreset`） | 可用：standard、chat、ptc、minimal、cordis（live options 实读） |
| `/preset <id>` | `presets.resolve(id)` 校验（unknown / broken 拒绝）→ `modelResolver.setPreset(sessionKey, id)` → 只写偏好，**不重建当前会话** | 「✅ preset 已切换: <id> / 新会话生效（当前会话保持原 preset，发送 /new 后生效）。」 |
| `/preset reset`（或 `default`） | `clearPreset` 删掉该 key → 回落 `config.preset`（chat） | 「✅ 已重置为默认 preset（新会话生效）」 |

- **key 的构成**：`qqbot:${appId}:${scope}:${peerId}`（c2c 的 peerId=发送者 user_openid；group 的 peerId=groupOpenid，全群共用）。见 `lib/shared/scope.js`、`lib/session/session-manager.js:523-525`。
- **何时生效**：`setPresetOverride` 只写偏好；`openSession` 先 `resolvePersistedPreset(sessionId)`（读 session header 的 `agentPreset`），取不到才用 `getEffectivePresetByKey`（= `prefs.presets[key] ?? config.preset`）→ **旧会话 started-locked**，必须 `/new` 才会按覆盖建新 session（`session-manager.js:301-331, 609-613`）。
- **存哪儿**：`~/.dsh-qqbot/model-prefs.json` 的 `presets` map（sessionKey → preset id）。原子写、写入前合并磁盘、跨重启保留；`/preset reset` 删除该 key 并加墓碑。`/preset` 不改 `cordis.patch.yml` 的 `preset: chat`。
- **鉴权**：`commandMode=allowlist` 时 `commandAccessError` 只放行 owners（`~/.dsh-qqbot/members-<sha256(appId)>.json` 的 `owners`）里的 senderId。c2c 的 senderId=user_openid；群消息的 senderId=`group_member_openid` → 当前 owners 仅含 c2c owner，**群里发 `/preset` 会被判不在白名单**。`/preset` 的 `scope:'all'` 只是展示用。
- **`/new`**（别名 `/reset`、`/clear`）：`manager.remove()` 把该 key 的 sessionId 换成新 UUID、dispose 当前 agent；旧 session 不删除（仍在 DSH 侧栏），只是不再被该 key 使用。

## 3. c2c × group 隔离（与共享部分）

```text
owner 私聊 c2c : qqbot:1906788242:c2c:<owner user_openid>   → prefs.presets[key] ?? config.preset
群聊          : qqbot:1906788242:group:<group_openid>      → 同上（群内所有成员共用这一条）
```

- 两把 key 不同 → `presets`、`sessionIds` 都独立。**c2c 切 standard 不影响群**；群现有 session 的 header 仍是 chat。
- 群里只要有人能通过 commandMode 鉴权，就能改“该群”的 preset；现在靠 `commandMode=allowlist` + owners 仅 owner 挡住。若把 commandMode 改 open，任何获准进群的成员都可 `/preset` → 必须别改。
- 反向别踩：owner 配对码 `purpose=owner` 记录的是**当次消息的 senderId**（在群里就是 group_member_openid）。想保住“owner 只在私聊”的格局：**斜杠命令白名单的配对码只在 c2c 里发**。
- **共用 cwd**：c2c 与群都用同一个 `D:\Work\chat\qqbot-workspace`。群仍 chat（没 fs）所以拿不到；但以后若有人把群 preset 调高，或加装工具，c2c 写进该目录的文件就在同一处。另：c2c 会话会在 DSH 侧栏的工作区里可见。
- c2c 内也是 per-openid：若以后 c2cAllow 加人，彼此 key 不同，不会继承 owner 的 standard 覆盖（但命令仍看 owners）。

## 4. standard / ptc（以及别把 minimal、cordis 当安全档）

| preset | 主要工具面（rc.4 preset patch） | 远程任务判断 |
|---|---|---|
| **chat**（当前默认） | v2 的 allow 6 项：`web_search`、`web_fetch` + `qqbot_send_file`、`qqbot_describe_image`、`send_meme`、`meme_list`（v1 会话实测只有 2 个联网工具）；无 fs/pwsh | 日常/群聊，保持 |
| **standard** | 原生全量：`pwsh`、fs（read/write/edit/apply_patch）、fs-search（glob/grep）、jobs、schedule（4 个提醒工具）、skill、goal、plan、compaction、subagent/workflow、todo、web、cordis_inspect（只读）、present、document、plugin-manager（`disabled: !ctx.get('profileContext')`，profile 下可能启用） | **仅 owner c2c 临时用** |
| **ptc** | 同 standard 核心（pwsh/fs/fs-search/jobs/schedule/subagent…），但模型只直接看到 `run_code`，写程序调用工具；`workflow-ptc`/`tool-workflow` 禁用、无 `tool-cordis` | **不是更安全**；链路更绕，只适合批量调用 |
| **minimal** | `persistent-pwsh`（持久 pwsh 终端）+ `tool-fs`（read/write/edit 关，readImage 开） | **仍有终端**，不是安全档 |
| **cordis** | 类 standard 全量 + `tool-cordis` / skills 等 | 不要用 |

- 结论：**只有 chat 是“无本地终端/文件读写”的档**。要远程用工具就选 `standard`（绝大多数临时任务够用）；`ptc` 只在需要批量编程式调工具时考虑，不改变根本风险。
- v2 给 chat 扩的 4 个是 **QQ 媒体工具**（发文件/识图/表情包，不是 fs/pwsh）：`qqbot_send_file` 受 `sendFile.restrictPaths` 白名单（cwd + media + extraRoots）约束。其余 preset 的 allow 未改。
- standard 还带 `schedule_*`（可留下定时/唤醒任务，`guide/schedule.md` 明说 standard/cordis/ptc 有这四个工具；chat/minimal 没有）与可能启用的 `plugin-manager`——这是比“跑个命令”更广的授权面，用完要退。
- 不建议从 QQ 切 `minimal` 去“只看文件”：minimal 既没 read 也有终端。想做“只读审查”只能改 **permission preset**（只读沙箱）→ 需在 DSH Web UI 操作，QQ 无入口。

## 5. cwd / 沙箱 / 审批（最关键的安全边界）

### 5.1 当前生效的策略

- dsh-base（rc.4）的默认：`sandbox-policy.mode = process.env.DSH_PERMISSION_MODE ?? 'workspace-write'`；`approval.policy = (env ?? 'workspace-write') === 'danger-full-access' ? 'never' : 'ask'`；permission presets 表 = read-only(+ask) / workspace-write(+ask) / danger-full-access(+never)。
- `scripts/qqbot-ctl.ps1` 没有设置 `DSH_PERMISSION_MODE`（当前 shell 也无此 env）→ 生效 **workspace-write + ask**。群 session 日志 seq 0–2 实测三值一致；c2c 新会话同样从这些部署默认初始化。
- 会话 cwd = `D:\Work\chat\qqbot-workspace`；**workspace-write 的 workspace root 取“会话所在目录”**（`sandbox-policy` 文档：会话的工作目录就是它的写边界；`process.cwd()` 只是无 session 的 fallback）。所以写边界是 `qqbot-workspace`，不是 `D:\Work\chat`。

### 5.2 workspace-write 到底限什么

- **写**：只允许 workspace 根 + 本会话私有临时目录。Windows 上 `write/edit` 的 extraRoots 才认；pwsh 等子进程不认 extraRoots（只有工作区 + 临时目录）。
- **读：不受限**（sandbox 只定义“文件效果”，read 不传策略）；**网络：不受限**；**进程可见性：不受限**。Windows ACL runner 报告 `enforcement: partial`（硬链接可绕、读取不受限、AppContainer ACL 边界）。
- 直白讲：`workspace-write` 防的是“误改工作区外文件”，**不是**“防读取 / 防外泄 / 断网”。standard 档 = 把“该 Windows 用户可读的文件 + 可联网”托付给模型；profile 的 `cordis.patch.yml`（含 appSecret、当前就在 `C:\Users\ASUS\.dsh\profiles\qqbot\`）对它是可读的。

### 5.3 审批：只对“升权”弹卡，不是每一步都确认

- 触发条件：工具调用带 `sandbox_permissions`（+ 非空 `justification`）且目标是**严格更宽**的模式 → `approveEscalation()` → `ctx.approval.request()`。从 workspace-write 出发只有 **danger-full-access** 会被问（写 `escalate sandbox to danger-full-access: <理由>`）。
- QQ 通道：`approval/request` waterfall → 发送「🔐 执行审批」卡片（工具名、可回到 command 的参数摘录 ≤500 字、理由）；两个按钮 **✅ 允许一次 / ❌ 拒绝**；nonce 绑定本次请求；`allowed-once` 只授权**该一次调用**，没有“永远允许”。
- 点按钮的鉴权：`c2cMode === 'allowlist'` 时 clicker 必须在 `c2cAllow` 内，否则拒绝（缺身份也拒绝）——当前 c2cAllow 只有 owner，所以在 c2c 只有 owner 的点击有效。**若把 c2cMode 改 open，这个校验会被跳过** → 保持 c2cMode=allowlist。
- 没有独立审批超时：依赖 turn 的 `signal`（`/stop` 取消 → `cancelled`）。`askTimeoutMs=300000` 只管 `ask_user_question`，不是审批。
- **工作区内的写文件、跑 pwsh 都不弹审批**。`showToolResults=false` → QQ 里**看不到成功的工具调用/结果**（只展示错误与审批卡）；要看全过程得去 DSH Web UI 的该会话，或临时把 `showToolResults` 打开（宿主侧设置）。

### 5.4 prompt 段与 `complete:true`（v1 的坑，v2 已修）

- **v1 的问题（实证）**：默认 chat 的 persona 带 `complete: true` + `includeRuntimeContext: false`（rc.4 `dsh-web-app/presets/chat.patch.yml`）；`complete` 会把该前缀变成**唯一**系统段，`systemPrompt.section()` 注册的 qqbot 段全被压掉。旧会话日志的 `system/message.source.sections` 只有 `deployment:persona-prefix`，全文搜不到 groupPrompt/directPrompt → **当时 prompt 文案没生效**。旧 directPrompt 还写死“当前使用聊天预设，只有联网搜索…没有本地文件或终端权限”，切 standard 后会和新工具冲突。
- **v2 已修（12:38）**：`preset-chat` 的 persona 改 `complete:false`（prefix 读 `config/persona-dafeiyu.md`）→ 按 DSH 文档，`qqbot:rules`、`qqbot:turn-meta`、`qqbot:extra`（=directPrompt）会生效（v2 后尚无新会话日志可复核）。directPrompt 已重写：去掉“只有联网搜索…”句，并写明 `/preset standard` → `/new` → 任务 → `/preset reset` → `/new`。groupPrompt 也重写（写明“群聊不执行终端/文件读写，要远程办事去私聊 /preset standard”）。
- **仍需注意**：v2 directPrompt 的“权限和审批仍会按 DSH 设置弹 QQ 确认”是概括说法——实际**只有升权才弹**，工作区内命令不弹（§5.3）。另：有人若把 persona 改回 `complete:true` 或回退旧 directPrompt，就会复现冲突/提示段失效，切换前要复查。

## 6. 推荐操作路径（owner 私聊，最短路径）

**前置（v2 已满足，只读确认即可）**：`c2cMode/groupMode/commandMode=allowlist`；`c2cAllow` 仅 owner；owners 仅 owner；群 preset 仍 chat；chat persona `complete:false` + directPrompt 已是 v2（含 /preset 指引）。`showToolResults` 建议临时开（宿主侧）或盯 Web UI。

1. 确认 v2 的 directPrompt / complete:false 已在（§5.4）；**不需要再改**。
2. 手机 QQ → 与机器人**私聊**（别在群里）：发 `/preset` → 确认 `当前: chat`，列表有 standard/ptc。
3. 发 `/preset standard` → 回「新会话生效（当前会话保持原 preset，发送 /new 后生效）」。
4. 发 `/new` → 回「已开启新会话 ✓」。
5. 发任务（例：“在 qqbot-workspace 里建 hello.md，写完把文件发我”）。若出现「🔐 执行审批」卡片：核对工具/命令/理由（尤其 `danger-full-access`）再点「允许一次」；不对就点拒绝或发 `/stop`。
6. 取回产出：`present` 的交付物或 `qqbot_send_file` 会发回当前私聊（路径白名单 = cwd + media；`sendPresentedFiles=true`）。
7. **收尾（必做）**：`/preset reset` → `/new` → `/preset` 确认当前 chat；可再看 `~/.dsh-qqbot/model-prefs.json` 的 `presets` 已空。

**验收（切换后可做，本次未执行）**：新建会话后让 agent 跑 `Get-Location` → 应是 `D:\Work\chat\qqbot-workspace`；再看 `~/.dsh-qqbot/model-prefs.json` 的 `presets` 是否出现 c2c key=standard；回滚后该 key 消失。若还是 chat：多半是没 `/new`（旧会话锁 preset）或 tool list 仍被 chat 的 allow 限制，去看该 session 的 header.agentPreset。

**只想查资料**：保持 chat，不要切。**任务中途不要做**：改 commandMode、给群切 preset、在群里发命令配对码、把 `DSH_PERMISSION_MODE` 设为 `danger-full-access`（那样 approval 变 never，审批就没了）。

**出事回滚**：`/stop` → `/preset reset` → `/new`；必要时在 QQ 设置把 c2cMode 改 disabled（或机器人在 q.qq.com 重置 AppSecret 后重绑）。

## 7. 风险清单

1. **沙箱不是防泄漏墙**：读不受限 + 联网不受限 + Windows partial 强制。standard 下被网页/文件里的提示注入带跑，可能把 profile 里的 appSecret / 本机文件外发。→ 只做可信任务，少给 URL；发现异常立刻退标准并考虑轮换 AppSecret。
2. **工具面比“终端”大**：standard 还有 `schedule_*`（留定时任务）、`subagent`/`workflow`、`skill`、`present`、可能启用的 `plugin-manager`。远程一次授权可能留下持久动作/改 profile。→ 办完就退，必要时检查自动化任务/插件。
3. **preset 覆盖是持久的**：写在 `model-prefs.json`，重启不丢；`/preset reset` 改的只是新会话默认。**不 `/new` 就还是 standard**。闲置 1h 回收后也是 resume 回同一 standard 会话。
4. **群聊边界靠两个开关**：`groupMode=allowlist` 挡外人进群会话；`commandMode=allowlist`+owners 挡 `/preset`。改 open 或在群里认领 owner 配对码 = 破功。
5. **审批只对升权**：工作区内写/执行不确认；`showToolResults=false` 时你也只看到最终文字。想看得见：临时开 showToolResults 或用 Web UI 会话页。
6. **共享 cwd**：c2c 与群同一 `qqbot-workspace`；c2c 产出留在群里未来（若群换档）也摸得到。敏感产出别放这里。
7. **prompt 回退风险**：v1 的 `complete:true` 会压掉全部 qqbot prompt，旧 directPrompt 会与 standard 冲突（v2 已修，见 5.4）；别再改回。另 v2 directPrompt 的“审批”措辞不等于每步确认。
8. **社区替代品**：多一个依赖/供应链/兼容性风险；见 §8，不推荐。历史 issue #111 已指出“access allowlist 只控谁能说话，控不住 bot 能读什么”。

## 8. 社区方案（有，但不推荐）

检索口径：dshmarket `plugins.json`（updated 2026-12-21，16,913 条中 201 条 QQ 相关）+ npm latest（2026-12-23 复核）。详见 `research/dsh-market.md`（2026-12-22）。

| 社区方案 | 版本/许可/日期 | 与“owner 私聊远程任务”的关系 | 不推荐理由 |
|---|---|---|---|
| **dsh-roost** | 1.4.13；AGPL-3.0-only；engines.dsh ≥0.2.0 | 独立 QQ 通道（需 Roost 外接框架）；自称“按说话人分档收放本地工具”“只有主人拿得到完整本地工具” | 换整套通道 + 外部进程/端口；0.3.0-rc.4 未验证；AGPL；功能面过大 |
| **@zaofan/dsh-qqbot** | 1.15.10；AFL-3.0；2026-12-22 仍活跃 | 官方插件 fork；带“QQ 远程审批/提问卡”、主人限定命令、热切 preset 等 | fork 不是官方；与官方同 Cordis id 不能同装；跟进与安全自担 |
| **dsh-qqbot-bridge**（Jiangsubei） | 0.1.5；MIT | 最贴近：“QQ 单聊远程控制 DSH 工作区/已有会话”，带 `/权限` 切 permission preset、审批卡、文件收发 | **已归档**：README 明说 DSH 0.3.0 起官方已上线 IM 连接器、停止维护；最后只验证 0.2.2-rc.5（peer ^0.2.2-rc.5）；市场记录“未做按用户门禁” |
| **dsh-adapter-qq**（jixishi） | 0.3.1；MIT；engines ^0.3.0-rc.1 | 仅官方 C2C 单聊适配器，带交互操作板/工作区会话管理 | 另一条单聊通道，不是增量；未实测；与已装官方插件重复 |
| dsh-qq-instruction（Quisperc）/ dsh-qq（h-D-ACE） | 社区 | 受限 preset / 按说话人收工具（另一套 QQ 桥） | 与官方 `/preset` 能力重叠；另装一套桥 + 工具守卫，不值 |
| dsh-qqbot-expands | 0.4.2 | 群聊频控、问候、表情包/语音/绘图等增强 | 与远程任务无关（media-audit 另评） |

**判断**：社区没有比官方 `/preset` + DSH 沙箱/审批更省事且更可信的现成方案；不需要开发，也不建议为此换通道。`dsh-qqbot-bridge` README 本身就把官方 0.3.0 的 IM 连接器当作替代。

## 9. 来源（URL + 访问日期）

- 官方插件（commit `0f84f1f5610cfae8a24ea3c9ac2a280ac8e762a7`，访问 2026-12-23）：
  - README <https://github.com/tencent-connect/dsh-qqbot/blob/0f84f1f5610cfae8a24ea3c9ac2a280ac8e762a7/README.md>（内置命令、会话路由、access）
  - `src/commands/preset.ts`、`src/session/session-manager.ts`、`src/model/prefs-store.ts`、`src/model/model-resolver.ts`、`src/shared/scope.ts`、`src/config.ts`、`src/commands/index.ts`、`src/commands/auth.ts`、`src/runtime/account-service.ts`、`src/features/approval-channel.ts`、`src/features/approval-renderer.ts`（同 commit 的 `blob/…` 路径）
  - issue #111 <https://github.com/tencent-connect/dsh-qqbot/issues/111>（access allowlist 只控“谁能说话”，不控 bot 能读什么；open，2026-11-03，转引 12-22 审计）
- DSH 官方文档（访问 2026-12-23）：
  - 权限预设 <https://deepseek-harness.github.io/deepseek-harness/reference/subsystems/permission-presets.md>
  - 沙箱 <https://deepseek-harness.github.io/deepseek-harness/reference/subsystems/sandbox.md>
  - 审批 <https://deepseek-harness.github.io/deepseek-harness/reference/subsystems/approval.md>
  - 提醒（standard/cordis/ptc 有 schedule 工具；minimal/chat 没有）<https://deepseek-harness.github.io/deepseek-harness/guide/schedule.md>
  - 聊天模式 vs 标准模式 <https://deepseek-harness.github.io/deepseek-harness/guide/deepseek-chat-import.md>
- 社区（访问 2026-12-23）：
  - dsh-roost <https://github.com/tdcq9594/dsh-roost>（npm `dsh-roost` 1.4.13 元数据）
  - @zaofan/dsh-qqbot <https://github.com/zaofan-make/dsh-qqbot>（npm 1.15.10）
  - dsh-qqbot-bridge <https://github.com/Jiangsubei/dsh-qqbot-bridge>（归档通知、`/权限`、0.2.2-rc.5）
  - dsh-adapter-qq <https://github.com/jixishi/dsh-adapter-qq>
  - dshmarket 索引 <https://awesome-dsh-plugin.com/plugins.json>（updated 2026-12-21）
- 本地证据（本次只读）：
  - `C:\Users\ASUS\.dsh\profiles\qqbot\cordis.patch.yml`（preset/cwd/access/directPrompt，appSecret 略）
  - `C:\Users\ASUS\.dsh-qqbot\model-prefs.json`（presets/sessionIds/overrides 形状）
  - `C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-116b061f-…\session.v4.jsonl.zstd`（seq 0–2 权限、request/header tools、system/message sections）
  - `D:\Work\chat\logs\qqbot-composed-configured.txt`（rc.3 期 composed：chat persona complete、sandbox/approval 默认、permission presets）
  - `D:\Work\chat\logs\qqbot-v2-live-config-utf8.json`、`D:\Work\chat\logs\model-prefs-before-v2-session-reset.json`（12-38 v2 状态）
  - `D:\Work\chat\logs\dsh-version.txt`（12-22 记 rc.3，已过时）
  - 同目录 `research/dsh-qqbot-audit.md`（12-22，插件兼容与默认风险）、`research/dsh-market.md`（12-22，社区检索）
