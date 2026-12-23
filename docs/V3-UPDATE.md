# v3 更新：多 @ 对象、全量群聊与智能接话、戳一戳边界、提示词 v3.2

> **后续更新（v4，2026-12-23 晚）**：智能接话修复、提示词 v4、vision/send_meme 工具加固 —— 见 [V4-UPDATE.md](V4-UPDATE.md)。


> 2026-12-23 晚 ｜ DSH `0.3.0-rc.4` ｜ `qqbot` profile ｜ 最终重启后 bound / connected。
> 对应你提的三点：多 @ 对象丢失；关闭「群聊仅回复 @ 机器人」无效/不能水群、收不到戳一戳；提示词仍有违和。

## 0. 一句话结论

1. **多 @ 丢失的直接原因在 QQ 平台消息模式**：`GROUP_AT_MESSAGE_CREATE`（仅 @ 模式）里，别的成员 @ 文本/mentions 可能根本不发给机器人；要稳定拿到 `<@member_openid>` 与 `mentions`，必须由**群主在手机 QQ 的该群设置里**把「可获取群聊消息范围」改为「获取全部信息」。该设置**不在** DSH 设置页，也不在 q.qq.com 的机器人权限页。
2. 打开全量后平台推 `GROUP_MESSAGE_CREATE`；官方插件能收，但原样会把 `<@...>` 原始 ID 交给模型。我已在本地补丁里加入 **群 @ 归一化**：`@昵称（ID前8位）`、`@全体成员`，并移除 bot 自己的 mention token、处理历史缓冲、给缺失 token 的 mentions 补 `[这条消息@了：...]`。
3. 关闭 DSH 的「群聊仅回复 @ 机器人的消息」只会改**收到后的回复门控**，不会让平台多发消息给机器人；所以单改它当然“无效”。全量消息开关在手机 QQ。
4. **戳一戳**：QQ 官方 Bot 平台没有 poke 事件，也没有发 poke 的 API；当前官方插件路线收不到。已在群规则里加了文字兜底（有人发“戳一戳 / 拍了拍 XX”时当轻戳回应一句），但不假装收到了平台 poke 事件。
5. 新增 **群聊智能接话**（`groupSmartReply`，设置页也有开关）：关闭仅 @ 后，未被 @ 的普通群消息先由无工具小模型判断这条适不适合接；适合才给主 Agent，不适合就静默（记入群历史）。否则关闭仅 @ 会变成“每条群消息都回复”，既不水群也费 token。
6. 提示词 v3.2：针对 12-23 晚真实对话里“我又变成八股鱼了（认/背锅/记下了/沉）”的反馈，重写语气规则、加入反模板与反辩解条目；并补了 @ 对象读法和智能接话上下文。Web 冒烟用原句复测后，最终一条回复为「行吧，白饭我吃，粑粑请你收回去」。细节与局限见 §5。

## 1. 先做这步：让平台把普通群消息和你 @ 的其他人发过来（关键，只能你在手机 QQ 做）

**群主** 用最新版 iOS / Android 手机 QQ：

1. 进入该群 → 群设置 → 群成员 / 群成员列表 → 点「大肥鱼」这个机器人；
2. 找到 **「设置权限」/「群消息管理设置」**（具体文案随 QQ 版本略有差异）；
3. 把 **「可获取群聊消息范围」** 改为 **「获取全部信息」**（不是「仅获取 @ 机器人消息」）；需要的话也打开「群主动消息」；
4. 保存后回群里发一条不带 @ 的消息测试。

> 官方原文（https://bot.q.qq.com/wiki/）：机器人权限设置 → 群消息管理设置（需群主单独设置）→ 可获取群聊消息范围：获取全部信息 / 仅获取@机器人消息。
> 电脑端 QQ 没有这个入口；q.qq.com 的开放平台机器人权限也不是这个；DSH 设置页的 `requireMention` 是另一回事（见下）。

**为什么 DSH 的开关无效**：DSH 的 `requireMention=false` 只回答“收到消息后要不要回”，不负责“平台是否把消息发给我们”。仅 @ 模式下平台只保证把 @ 机器人的消息送到，普通群消息根本到不了插件；所以必须先在手机 QQ 的群设置里开全量。

**回到 DSH 后**：`requireMention=false` 我们保持不动（原来就是 false）。现在新增 `groupSmartReply=true`：
- @ 机器人：照旧直接进主 Agent；
- 未 @ 的群消息：走轻量接话判定；认为值得接才进 Agent，否则静默；
- 不想自动判定（例如先验证全量消息到没到）：关掉设置页「群聊智能接话」开关 → 关掉“仅 @”状态下所有群消息都会被回复。验证完记得开回来。

**如果开完全量还是看到群里没人说话**：看 `logs\qqbot-server.err.log` 有没有 `group reply judge...`、`Processing` 日志；回传日志时间与 `scripts\qqbot-ctl.ps1 status`（遮 token）。如果插件根本没收到任何 `GROUP_MESSAGE_CREATE`，多半是群权限没生效/改错群。

## 2. 多 @ 对象丢失：根因与已做的修复

### 2.1 观察和官方规则

- 你发 `@A 去找 @B` 时，v2 会话只显示 `去找 (@you)`；这说明进入模型的消息里没有 A/B 的可读身份。
- 官方文档：`GROUP_AT_MESSAGE_CREATE` 的 `content` 已自动去掉 @机器人 前缀；`mentions` “不含 @机器人自身”；但真实部署里 @-only 事件可能连其他成员的 mention 文本与列表都不给（社区 PR #132713 的真机对比：@-only 时两边都缺，切到全量后才出现 `<@openid>` + `mentions`）。所以只能靠全量模式。
- 全量文档：`GROUP_MESSAGE_CREATE` 的 content 把 @ 某成员替换为 `<@member_openid>`（32 位 hex，**没有 `!`**），@全体成员为 `<@all>`；同时提供 `mentions[]`，条目带 `member_openid`、`member_nickname`、`username`、`is_you`、`scope` 等。
- 原插件对 `GROUP_MESSAGE_CREATE` 有事件路由；但 `contentSanitizer` 只按数字 appId 去 `<@!appId>`，不会处理 `<@openid>`，所以模型会看到原始 openid，而且 @bot 自己的 token 也可能残留。

### 2.2 本次本地补丁（`patches/qqbot-v3-20261223/`）

- 新 `lib/transport/mentions.js`：`normalizeGroupMentions(content, mentions, {appId})`
  - 映射 `<@member_openid>` / `<@id>` → `@昵称（ID前8位）`（优先 `member_nickname`，其次 `username`，兜底 member_openid），例如 `@小明（A1B2C3D4）`；
  - `<@all>` → `@全体成员`；
  - `mentions[].is_you === true` 的 token 删掉；`content` 中数字 appId（旧式 `<@!1906788242>`）也删掉；
  - 找不到 token 的 `mentions`（AT-only 偶尔会漏）以 `[这条消息@了：...]` 附在正文后；不认识的 token 原样保留，不编人；
  - 昵称里的换行/制表符压平，防止污染 prompt。
- `lib/gateway/middleware-setup.js` 的接入点：访问控制之后、historyBuffer 之前 → 历史缓冲、后续模型输入、引用 store 都拿到可读的 @ 标签。
- 群聊若收到 `senderIsBot=true` 的回显（全量模式潜在风险），直接 `ctx.stop("self-echo:group-bot")`，避免自响应循环。
- 群规则里明确告诉模型：`(@you)` 表示 @ 了机器人；`@昵称（ID前8位）` 是被 @ 的群友；`@A 去找 @B` 是让 A 去找 B，不是让机器人代 A 去，也不是都当成叫机器人。

### 2.3 你要怎么验证（验证 @ 对象**必须**带 @ 机器人）

在群里发：`@大肥鱼 @A 去找 @B`（A、B 用群友真实昵称，@ 选到人），然后可以问它“刚才被叫去找人的是谁/被找的是谁？”。因为这条 @ 了机器人，绕过智能接话，肯定进主 Agent。

预期会话里：`[你的昵称 (消息里显示的昵称)] ... @A（ID前8位） 去找 @B（ID前8位） (@you)`。如果没 @ 机器人而智能接话判了 silent，该消息**不会出现在 DSH 会话记录里**（这是省 token 的有意设计；它仍在群历史缓冲里，下一轮可作上下文）。想强制看到每一条，临时关「群聊智能接话」即可。

## 3. 群聊智能接话（`groupSmartReply`）

### 3.1 为什么加

社区上游 issue/PR #80「新增群聊自动判断是否回复」仍未合并；它描述的问题和我们一样：关闭仅 @ 后，所有通过基础过滤的群消息都会进 Agent，容易打断群友。我们按当前 `0.3.0-rc.4` 主线做了精简版（不直接 cherry-pick 旧 PR——基线和当前差异太大）。

- 仅当：`groupSmartReply=true` + `requireMention=false` + 群聊 + **未 @ 机器人** + `messageHandlingMode=interrupt` 时，才调用 judge；
- 被 @、斜杠命令、待答问题、私聊都不经过 judge；
- judge：同一模型、无工具、`maxTokens:512`、9 秒 timeout；本机支持时把 effort 降为 `low`（否则 `off`）；输入是 `currentMessage`、`recentGroupMessages`、`recentBotReplies` 的 JSON；
- 只输出 `{"decision":"reply"}` 或 `{"decision":"silent"}`；silent → `ctx.stop`，不进 Agent、不下载附件（gate 在 attachmentProcessor 之前）；历史仍保留；
- **失败时 fail-open**：judge 调不通/超时/格式错 → 记 warn 后仍交给主 Agent（旧行为）；这样可以先功能上线，不会因为 judge 问题让机器人完全不说话；
- 适用模式：`messageHandlingMode=interrupt`（你现在就是）。`queue` 模式会和 SDK 的 merge 队列交互，当前 gate 会直接跳过（退回旧行为）；要切 queue 建议先关智能接话。

配置：`im-qqbot.config.groupSmartReply: true`（live 已设），可选 `groupReplyPrompt`（不填用内置策略；可在 YAML 手写，最多 20000 字；设置页目前只显示开关，未提供文本 editing）。
设置页基础设置已新增「群聊智能接话（关闭仅@后，由模型判断是否接话）」开关（已通过无头 Edge 确认渲染且为开）。截图 `logs/qqbot-v3-settings-smartreply.png`。

### 3.2 已知边界

- judge 会产生额外模型调用（只有未 @、需要判断的群消息才调）；失败后退回全回复；
- 现在没有自定义“接话积极性”或白名单关键词；要更积极/更安静只能改 `groupReplyPrompt` 或暂时关开关；
- 还没有真实 QQ 全量事件端到端测试（平台权限只能你在手机 QQ 上给）；judge 纯逻辑用 stub LLM 测了 12 个断言，真实 LLM shape 待你第一条未 @ 群消息验证；
- 若 judge 返回 silent，你在 DSH 会话侧边栏看不到该条消息；这是预期，不是“没收到”。

## 4. 戳一戳：官方接口的硬边界

- 官方事件表（https://bot.q.qq.com/wiki/develop/api-v2/dev-prepare/event-emit/payload.html）里**没有** poke/戳一戳事件；官方 API 也没有发戳一戳的接口；`qqbot-nodejs` 的 `GatewayEvent` 常量里也没有。
- 所以“接收真实戳一戳”无法在 QQ 官方 Bot 路线实现；我们不改走 NapCat/OneBot 等非官方个人号协议（封号/登录风险，和当前架构冲突）。
- 可做兜底：当群友发文字“戳一戳 / 拍了拍 大肥鱼”时，提示词让它当成轻戳回一句。已写进 `groupPrompt`。真实系统 poke 不响应，也不会假装响应。
- 社区对比：开源 OneBot 方案有 napcat 的 notice.notify.poke（如 dsh-qq-relay），但那只适用于个人 QQ 协议，不适用于官方 Bot。

## 5. 提示词 v3.2：根据真实聊天继续优化

### 5.1 依据（12-23 19:xx 的 QQ 会话）

- 你问“你爱吃白饭，爱吃粑粑对吗？” → 旧版答：“白饭认，粑粑不认，这锅我不背。主人你是饿糊涂了还是故意逗我”
- 你直接反馈：“怎么变成八股鱼了，又是‘认’又是‘背锅’，一会是不是还要‘记下了’，然后说我这句话‘沉’” → 旧版：“哈哈被主人抓包了。行，不整那套，说人话…”
- 后续又出现“不敢瞎认亲戚”等重复“认”的措辞。核心不是知识，而是**套话模板 / 认账腔 / 自我解释**。

### 5.2 改了什么（`config/persona-dafeiyu.md`、`config/group-prompt.md`）

- 明令禁止“认/不认”作答（举了“白饭我认，粑粑我不认”是反面），不要接“背锅/记下了”；给了一个正向说法“白饭爱吃，第二个就算了”。
- 被说八股/像 AI：不道歉、不解释、不复盘、不复述对方吐槽的词、不说“那我重说一遍/行，不套腔了”；直接回自然短话或把事说清楚。
- 少叫“主人”（不每句带）；不每句结尾抛问题；同一梗/口头禅本轮用了就换；少用“不是…而是…”金句、江湖气、懂王腔。
- 删掉之前容易成模板的“少来/哼，还行吧”“这叫储能，不是胖”等推荐台词；把“说人话”这类词也去掉，减少反向示范。
- 群规增加 `@你` / `@昵称（ID）` 读法，明确 @ 别人≠叫你；增加“智能接话”语境；增加文字戳一戳兜底；修正 send_meme 调用（不要 `action:"send"`，搜完直接把 `absPath` 给 `qqbot_send_file`）。

### 5.3 Web 冒烟（base persona；不含群规和真实 QQ）

- 第一次验证（v3.0）：问“你爱吃白饭，爱吃粑粑对吗？” → “白饭我认，后面那个还是算了。这种话谁教你的”。
- 改后（v3.1）：仍说“白饭认，粑粑不认，这俩别塞一桌”，说明列举负面例句反而在示范。
- 改为正向规则 + 明确“不要认/不认”后（v3.2）：→ “白饭我挺爱吃的，粑粑就算了，这俩不能摆一块儿问”；接着发你那句“八股鱼”反馈 → “行吧，白饭我吃，粑粑请你收回去”。比旧版“抓包/说人话/沉”的元解释自然。
- 这是 Web `chat` preset 的结果（6 段系统提示，无 `qqbot:rules`）。**带群规的真实 QQ 效果仍需你复测**；不满意就继续拿原话贴给我迭代。

## 6. 本轮已改/已测清单

- 本地插件补丁：`patches/qqbot-v3-20261223/`（6 文件、manifest、apply 脚本）；源文件已备份 `logs/v3-backup-20261223-201313/`。
- 单元测试：`scripts/dev/test-mentions-v3.mjs`（10 断言通过）；`scripts/dev/test-group-reply-v3.mjs`（12 断言通过，stub LLM 验证 silent/reply/fail-open/bypass）。
- 配置：live `im-qqbot.config` 新增 `groupSmartReply: true`；新 groupPrompt 1256 字；persona v3.2；requireMention=false、messageHandlingMode=interrupt 等原样保留。
- 启动验证：`--dump-config` exit 0；重启后 bound + connected，Bot ready；err 无报错；设置页开关可见且 checked=true。
- **已再次清空 `model-prefs.json` 的 `sessionIds`**（备份 `logs/model-prefs-before-v3-session-reset.json`，原值有旧群 session 984…）；下一次群消息会新建会话，v3 prompt 才生效。旧会话仍在 DSH 历史，未删除（新会话不会记得旧会话聊天）。
- 产物：`logs/qqbot-v3-composed.txt`（composition）、`logs/qqbot-v3-settings-smartreply.png`、`logs/qqbot-v3-live-config.json`。
- 待你真实测试后才能确认：全量 `GROUP_MESSAGE_CREATE` 到达；@A/@B 的标题显示；智能接话真实判断；戳一戳仍不可能。

## 7. 你的下一步（建议顺序）

1. 手机 QQ 群设置 → 机器人「大肥鱼」→ 开启「可获取群聊消息范围 = 获取全部信息」。
2. 群里先发一条**不带 @** 的普通消息（最好有点内容/问题），看它是否偶尔接；无反应看 err 日志；若想验证每条都可看，先在 DSH 设置页关「群聊智能接话」。
3. 群里发 `@大肥鱼 @A 去找 @B`（@ 真人）→ 检查 DSH 会话里的正文是否变成 `@A（ID前8位） 去找 @B（ID前8位）`；问模型“被叫去找人的是谁？被找的是谁？”确认它不会把 @A/@B 当叫你。
4. 发“戳一戳 大肥鱼”文字看文字兜底；真实戳一戳动作不会响应（平台无事件）。
5. 发你之前那句“八股鱼”吐槽复测语气；仍有违和就贴原句。

## 8. 参考来源

- QQ 官方「群消息（全量模式）」：https://bot.qq.com/wiki/develop/api-v2/autogen/event/group_message_create.html
- QQ 官方「群@机器人消息」：https://bot.qq.com/wiki/develop/api-v2/autogen/event/group_at_message_create.html
- QQ 官方事件/Intents 表：https://bot.q.qq.com/wiki/develop/api-v2/dev-prepare/event-emit/payload.html
- QQ 官方接入指南（群主手机 QQ 群消息权限）：https://bot.q.qq.com/wiki/
- Hermes #132713（@-only 缺失成员 mention、全量出现 `<@openid>` 的真机对比）：https://github.com/NousResearch/hermes-agent/pull/132713
- N.E.K.O #3706（全量模式 @bot 的 `is_you` 与 `<@OPENID>` 判定）：https://github.com/Project-N-E-K-O/N.E.K.O/pull/3706
- dsh-qqbot PR #80（未合并的智能接话设计参考）：https://github.com/tencent-connect/dsh-qqbot/pull/80
- roost #27（「接收所有消息」在手机 QQ 群设置的正确位置）：https://github.com/roost-qq/qq-bot-roost/pull/27
