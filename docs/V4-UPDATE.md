# v4 更新：智能接话修复、提示词 v4（选边 + 读图）、工具稳定性加固

> 2026-12-23 晚 ｜ DSH `0.3.0-rc.4` ｜ 最终重启后 `bound` / `connected`。
> 对应你反馈的三点：智能接话没运行（每句都回）；第 7 轮太认真、倒数第二轮图看错对象；工具调用不稳定。
> **⚠️ v4.1 更正（23:18）**：§1 原先“已修好”的结论被实机推翻。v4 的 gate 用了**中间件 ctx** 调 `ctx.get("llm")`，抛错被吞 → fail-open → `logs/v5-judge-llm-unavailable.log` 里 97 次 `gate` 全部 `error: llm unavailable`，因此仍每句都回。v4.1 已修：把 Cordis **pluginCtx** 传入 gate，并加 session preload 恢复 `recentConversation`。最新复盘、验证与后续路线见 [V5-ANALYSIS-PLAN.md](V5-ANALYSIS-PLAN.md)。本文件 §2（提示词 v4）与 §3（vision/send_meme）仍有效。

## 0. 旧会话与本次生效方式

- 你反馈所依据的 27 轮群聊在 `session-5a498ea2-…`（20:35–21:14）。旧会话仍保留在 DSH 历史。
- 为新 prompt 生效，**已再次清空 `model-prefs.json.sessionIds`**（备份 `logs/model-prefs-before-v4-session-reset.json`）。下一次群消息会新建会话，**新会话不会记得旧会话内容**。
- 想验证「智能接话」的决策日志：`logs/qqbot-group-reply.log`（每次 `gate` / `decision` / `error` 都写一行 JSON）。

## 1. 智能接话：v4 首次为何仍失败；原诊断保留

### 1.1 现象与排查

- 5a4 会话共 27 轮（20:35–21:14）；27 条用户消息都进了 Agent 并得到回复，而且它们的正文都没有 `(@you)` —— 全是**未被 @** 的群消息，说明 `groupSmartReply` 判定门槛没有拦住多少。
- 运行环境是对的：`groupSmartReply=true`、`requireMention=false`、`messageHandlingMode=interrupt`；judge 的 LLM 调用也能成功（`QQBOT_JUDGE_PROBE=1` 启动自检成功返回 JSON，无异常）。
- 真正的两个问题是：
  1. **判定器看不到完整上下文**。旧实现只把 `ctx.state.history` 当 `recentGroupMessages`；而每次成功回复后 `clearGroupHistory()` 会清空历史缓冲，因此“每条都回”时 history 永远是空的。判定器只看见“当前一句 + 最近几条机器人回复”，很自然地把每句都当作在跟它继续聊。
  2. **旧判定提示词过宽**：写着“群里的问题，大肥鱼能补上信息 → reply”“群友征求意见 → reply”。本地 probe 复现（无历史）：`今天中午吃什么` → silent、`宿傩和五条悟谁厉害` → **reply**（应 silent）。
- 所以不是 judge 抛错，也不是开关没生效，而是**上下文缺失 + 判定倾向 reply**。

### 1.2 本次改动（`lib/features/group-reply-policy.js`）

- 新增 `recentConversation`：从当前会话的真实 `session events` 取最近 10 条 user/assistant 消息，按时间顺序（group / assistant），忽略 latest-reminder 等非用户消息；不依赖会被清空的 history buffer。
- 新判定规则：**默认沉默**；只有“直接叫大肥鱼/肥鱼”“明显追着大肥鱼上一句说”“主人明显在对它说”“引用了机器人”才 reply；群友之间聊动漫/游戏/八卦、问“谁厉害”等，即使大肥鱼知道也 silent；明确写“每个问号不一定是问你”“不要因为最近刚聊过就每条都回”。
- `effort` 优先 `off`（前次 probe 里为 `low`）；`maxTokens` 仍 512。probe 显示 `effort: "off"` 下 0.3–0.5 秒返回稳定 JSON。
- 仍有 `recentGroupMessages`（未被接的沉默消息从 history 累计），作为 `recentConversation` 的补充。
- 保留 fail-open（judge 异常时退回旧回复行为），但每次 gate/decision/error 都写 `logs/qqbot-group-reply.log`，可追溯。
- 启动自检仅 `QQBOT_JUDGE_PROBE=1` 时运行（`bootstrap.js`，默认关闭）：依次用“今天中午吃什么”“宿傩和五条悟谁厉害”“大肥鱼，今天中午吃什么”三条，走真实 `llm.stream` + 真实 gate。

### 1.3 自检结果（真实 LLM，非 stub）

- 改前（21:56 的 probe 输出，未另存）：`今天中午吃什么` → silent；`宿傩和五条悟谁厉害` → **reply**。
- 改后（21:58，证据 `logs/v4-judge-probe.log`）：`今天中午吃什么` → silent；`宿傩和五条悟谁厉害` → **silent**；`大肥鱼，今天中午吃什么` → **reply**；`effort=off`。
- 结论：judge 链路正常，且宽松提示词已被收入紧；真实 QQ 会话中的实际决策还要你发几条普通群消息验收（日志会写明 decision）。

### 1.4 限制

- 新会话刚从空上下文开始，前几条判断只能看 currentMessage 与少量 recentConversation；对话多了才会更准。
- 如 judge 仍对某条给 `reply`，日志会显示 `decision=reply`（不是故障；可把原文与前后文贴给我继续调 `groupReplyPrompt` 或默认提示词）。
- 若要“全部只看不答/完全不用 judge”，设置页可关「群聊智能接话」（之后每条未 @ 消息都会回）；要更安静可给 `groupReplyPrompt` 覆盖（profile YAML，非 UI）。

## 2. 提示词 v4：别太认真；先看上下文再解读表情包

### 2.1 你点名的两处

- **第 7 轮（秤金次 vs 里梅）**：旧答“这俩在漫画里压根没打出结果，打一半被剧情掐了，谁厉害只能靠想象”。你的反馈：不用太认真，偶尔选择或随机一个想法。
- **第 26 轮（倒数第二轮，笑图）**：旧答“这回看清了，手指都快戳我脸上了”。事实：那张图是“指人狂笑”，是在笑 @魂魄 刚【呲牙】又【流泪】的“从笑到哭”，不是笑大肥鱼。旧模型把图当成了冲自己来的。

### 2.2 写入的规则（`config/persona-dafeiyu.md` + `config/group-prompt.md`）

- persona 新增：**“水群不用当百科全书或裁判”**——被问“谁厉害/哪个好”这种二选一，不用每次摆证据或说“作者没定论”；可以随口押一个、凭私心选一个，甚至随机瞎选（“我押…/我觉得…”），别冒充客观事实；不是每句都要正确、全面。
- groupPrompt 新增：主观二选一可以随口押一个，不当打分裁判。
- groupPrompt 新增 **表情包/图的指向**：先看最近一两条是谁在说话、谁刚出糗。**示例就是 @魂魄 刚【呲牙】又【流泪】，紧接着的“指人狂笑”图是在笑他“从笑到哭”，不是在笑你**；别默认自己是主角，也别回“手指戳我脸上来了”。
- 同时要求调用 `qqbot_describe_image` 时**只让工具描述画面和文字**，不要把它文本里泛指的“笑你/指你”当结论；指谁要结合群聊上下文。
- 这一轮还按 v3 反馈延续：不认/不背锅、不抓包、不每句叫主人、被说八股不解释不复盘——保持不变。

### 2.3 验证说明

- 本轮没有重新跑“第 7 轮/笑图”这两句的 Web 冒烟（该会话上下文很长；真实 QQ 才带群规）；规则已写进 v4 系统提示，需你在新建 QQ 会话中实测。
- 若仍觉“太认真”或“指错人”，请把那一轮前后各 2–3 句一起贴回（是哪位、谁说了什么、图在哪条之后）。

## 3. 工具调用不稳定：目前查到的原因与已做的加固

### 3.1 `send_meme` 候选没有给模型 absPath（已修）

- 5a4 第 8 轮：模型调用 `send_meme` 搜到 3 张 happy 候选；结果文本只有 `[表情: ...]` 描述和一大段提示，**没有可用的 absPath**；随后用户说“算了”，流程中断（没有完成 `qqbot_send_file`）。
- 原因：本 qqbot profile 同时挂了 DSH Web UI，dsh-meme 把 `webMode=true`；它给模型的 `message` 中候选行只生成 `[表情: ...]`，而包含 `absPath` 的 `hits` 只在结构化结果里；QQ 官方插件读取的模型内容只有 `message` 文本。只有之前偶然调用过 `meme_list` 时，模型才能在路径列表里看到 path（旧 v3 会话就是靠这个成功的）。
- 已修：`dsh-meme/src/server/tools/send-meme.js` 的 Web 模式候选行尾部加 `| path=<absPath>`；群规改为“每行末尾 `| path=...` 就是实际绝对路径，把它原样给 `qqbot_send_file(file_path)`；若候选没 path，再用 `meme_list` 按 tag/q 找，不要猜路径”。
- 已验证（Web 冒烟）：让 chat 调 `send_meme` 只列前三个 path，回复给出了 3 条完整可用的 `…\dafeiyu-001\memes\...jpg` 路径；工具结果里也有这些 path。

### 3.2 `qqbot_describe_image` 偶发 “vision model returned no text”（已加固，待更多样本）

- 5a4：`qqbot_describe_image` 共 5 次，3 次返回 `Error: qqbot_describe_image: vision model returned no text`（20:51、20:53、20:52 两次；出现于两张有效 JPG，248 KB 与 6 KB，屏幕可正常看），2 次成功（GIF、1.6 MB PNG）。
- 高概率原因：vision 调用 `llm.stream` 没传 `reasoningEffort`，host 默认 `high`；`vision.maxTokens=1024` 可能被 reasoning 吃光，最终 text 为空（或 finish=max-tokens）。同模型做 judge 时设 `off` 后一直正常返回，支持这个判断。
- 已改：`lib/media/vision-tool.js` 的 `callVision` 加 `reasoningEffort:"off"`；profile `vision.maxTokens` 1024 → 2048。
- 已验证（Web 冒烟）：用之前失败过的 248KB JPG 再调 `qqbot_describe_image`，成功返回「天才就是 1% 的灵感 加 99% 的 token」，署名 xqc 等文字。其它失败图/未来图片还要更多样本来确认是否彻底。

### 3.3 其他观察（暂未改）

- 旧 984 会话第 7 轮：模型曾调用 `send_meme action:"send"` 传 path（结果落成“要么换个更常见的词…”）；它本应搜完直接用 `qqbot_send_file`。v3 prompt 已禁止 `action:"send"`，v4 会话未见再犯。
- 5a4 第 8 轮 `send_meme` 后用户打断（“算了”），没有收到图；在修好 path 显示后，理论上下一步会给 `qqbot_send_file`。该“打断后任务没继续”是插话模式的正常现象，不是工具报错。
- 这些修复主要覆盖“工具返回给模型的信息不完整/截断”这一类；如果后续仍遇到工具失败，先看会话里的 `tool/result` 是否 `isError` 与错误文本，再发给我。

## 4. 当前状态 / 已改文件 / 怎么回退

- 服务最终重启：`bound` / `connected`；`requireMention=False`、`groupSmartReply=True`、`messageHandlingMode=interrupt`、`vision.maxTokens=2048`；prefs 三个表空（下一次群消息新建会话）。
- 实时配置 / 群规：`groupPrompt` 1538 字（含选边、读图、表情包 path 规则）；persona 标题 v4；`groupSmartReply` 设置在 UI 显示 checked。
- v4 本地补丁：`patches/qqbot-v4-20261223/`（9 文件：dsh-qqbot 8 + dsh-meme 1；`manifest.sha256`、apply 脚本 `scripts/apply-qqbot-v4-patch.ps1`）。旧 v3 补丁仍留档但已被 v4 包含。
- 备份：`logs/v4-backup-20261223-2200/`（dsh-meme send-meme.js、vision-tool.js、cordis.patch.yml 等）；v3 备份 `logs/v3-backup-20261223-201313/`、会话指针备份 `logs/model-prefs-before-v4-session-reset.json`。
- 诊断：`logs/qqbot-group-reply.log`（新，实时追加；字段 ts/event/preview/decision/error）；`logs/v4-judge-probe.log`（改后 3 条样例）。**此日志含最多 160 字的消息预览，只在本机，不要外发。**
- 已验证：mentions 单测 10 断言；group gate 单测 12 断言；真实 LLM probe（改前/改后）；Web 冒烟（vision 失败图成功、send_meme 三条 path）；服务启动/连接。
- 还没真实验证：新 QQ 会话的智能接话分布（需你发普通群消息）；QQ 内 `send_meme→qqbot_send_file` 端到端；`qqbot_describe_image` 更多图片/更多次的稳定性。

## 5. 建议你现在这样测

1. 在群里（不 @）发 3–5 句普通闲聊/问句，例如“宿傩和五条悟谁厉害”“今天好累”“大肥鱼你怎么看”。看是否**有的不接**；打开 `logs\qqbot-group-reply.log`，应能看到每条 `gate`→`judge-input`→`decision`。
2. 发一句带“大肥鱼”的，确认 `decision=reply` 并正常回。
3. 让 @魂魄 先发【呲牙】再【流泪】，然后你发那张指人狂笑图：看它是否理解成“在笑魂魄从笑到哭”，而不是“笑我”。
4. 再问“秤金次和里梅谁厉害”：看它是否随口押一个，而不是“作者没定论”。
5. 说“发张开心表情包”；看它这次是否从 `send_meme` 候选拿到 `path=`，并调用 `qqbot_send_file` 真发出图。
6. 再发之前失败过的图片让它看文字，确认 `qqbot_describe_image` 不再返回空。

如仍“每句都回”：把 `logs\qqbot-group-reply.log` 最后 20–30 行（可遮 token/人名）和对应消息时间发我；如果 `decision=reply` 说明判断器倾向仍要收紧，如果 `error` 会写明原因。

## 6. 本轮实现位置速查

- 智能接话：`lib/features/group-reply-policy.js`（`recentConversation`、严格 prompt、effort off、诊断日志、probe）；`lib/gateway/middleware-setup.js` 挂载。
- 提示词：`config/persona-dafeiyu.md`（v4）、`config/group-prompt.md`（1538 字）；live 配置已同步。
- 工具：`lib/media/vision-tool.js`（`reasoningEffort:"off"`）；`dsh-meme/src/server/tools/send-meme.js`（webMode 候选附 path）。
- 配置：`config/qqbot.cordis.patch.yml` 脱敏基线已更新（含 v4 prompt、vision.maxTokens 2048、groupSmartReply true）。
