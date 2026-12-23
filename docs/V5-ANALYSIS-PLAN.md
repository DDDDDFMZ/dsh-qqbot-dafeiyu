# V5 分析：V4 聊天复盘、智能接话根因（已修）与 7 项路线

> 进度：**P1–P4 已实施**，见 [V5-IMPLEMENTATION.md](V5-IMPLEMENTATION.md)。

> 2026-12-23 23:18 ｜ DSH `0.3.0-rc.4` ｜ 服务 PID 3404，`bound` / `connected`。
> 结论先说：**「每句都回」的根因已经找到并修好**——不是 prompt，也不是 Qwen；是 v4 的智能接话 gate 取错 ctx，读不到 `llm`，每次都 fail-open。

## 0. V4 聊天记录：我读到的事实

- 新会话 `session-b4547335…`：**100 轮**、22:13–23:14；`assistant/message` 124 次（含多步工具），工具调用 17 次。
- `logs/qqbot-group-reply.log` 改前统计：**`gate` 97 次 → `error: llm unavailable` 97 次**；另有 12 次 `skip: wasMentioned`；**`decision` 0 次**。也就是说 97 条未 @ 的群消息全都没经过判定，全部被 fail-open 送进主 Agent；主 Agent 只能逐条回复。
- 你点名的「思维链」在 turn 9：主人说「（不要回复这句话），我看看你修好没」；推理写：「我应该不回复……但系统要求回复……作为AI必须输出内容。可以只回一个极短，比如“嗯”。」于是回了 “嗯”；turn 10 回 “……”。**根因不是它不懂，是 gate 没拦住 + 主 Agent 的回合没有“空白回复”出口**。
- 其他表现：turn 1「扎啤吧你们三个」→ 当啤酒回；turn 86–88「区住 / 蚌埠住了 / 蛆住」→ 只认出“绷不住”，没认出群内变体；turn 83–84「比起马鹿，更逆天的人来了」→ 没意识到刚说话的 @魂魄（“这都没分析出来是魂魄吗”）；turn 45–46 把 @馬鹿 的图先当成主人。共同点是**上下文/对象没进判断**，不是单个词没背熟。

## 1. 智能接话：v4 为什么仍失败（我的 bug）与 v4.1 修复

### 1.1 根因

- `group-reply-policy.js` 里 `createGroupReplyGate` 的 `ctx` 是 **qqbot SDK 的中间件 ctx**，不是 Cordis 插件 ctx；它没有 `.get("llm")`。这行在 try/catch 里，抛错后 `llm = undefined` → 记 `llm unavailable` → 走 fail-open `return next()` → 每条都进 Agent。
- 为什么之前 probe 说“正常”？因为我给 probe 的假 ctx 自己补了 `get`，它绕过了真实中间件 ctx；**自检本身是错的**。这次已让 probe 用与生产相同的 pluginCtx 路径，并在测试里删掉了中间件 ctx 的 `get`，防止再被假象骗过。
- 同时发现：宿主重启后 `manager.sessions` 是空的，`getSessionRecord` undefined → `recentConversation` 会是 0，直到某条消息被接受。会在重启后前几条判断失明——已加 **session preload**。

### 1.2 已改（v4.1 hotfix）

- `middleware-setup.js` 的 `setupMiddlewares(...)` 收 `pluginCtx`，传给 `createGroupReplyGate`；gate 改用 `pluginCtx.get("llm")`；bootstrap 传根 `ctx`。
- 新增 session preload：若 `modelResolver.getSessionId(key)` 有持久化会话、但 `manager.getSessionRecord` 未加载，则先 `await manager.getOrCreate(...)` 恢复会话（不发消息），再读 `recentConversation`。
- 日志新增 `preload-session` 与 `judge-input.conversation` 字段；`llm unavailable` 错误里带 `hasPluginCtx/hasGet`。
- 测试：`test-group-reply-v3` 12 断言 + `test-group-reply-v4` 3 断言通过；两条测试现在都**不提供中间件 ctx.get**，必须走 pluginCtx。

### 1.3 已验证（真实 QQ）

- 23:16:25 重启（probe）后：probe 4 条 → `silent` `silent` `reply` `silent`（“大肥鱼…”为 reply，“（不要回复这句话）…”为 silent），`effort=off`，不再有 `llm unavailable`。
- 23:16:38 起真实群消息：`扎啤`、`这是我的鱼？`、`不是D的鱼吗`、`你的鱼一定没接API吧`、…（预载前 5 条，conversation=0，全 silent；证明 gate 真的在跑了）。
- 23:17:42 第一条预载后消息：`preload-session ok` → `judge-input conversation=10` → decision=silent；23:18:35 的下一条同样 conversation=10 → silent。**上下文恢复成功**。
- `llm unavailable` 从 97 次变为 0；probe 的 reply 预期正常。

### 1.4 还差什么

- 真实 QQ 尚未出现一条修复后的 `decision=reply`（这一轮真实消息共 7 条，全 silent；probe 的 reply 正常）；让它回一句“大肥鱼，你觉得谁厉害”即可验证 reply 路径。
- 目前 7 条真实消息全 silent 也说明「默认沉默」也许偏紧；可以在有上下文后再调。先看日志决定要不要放宽，不要凭感觉又放回每条都回。
- 主 Agent 回合本身没有“空回复”出口：即使 gate 以后判断“不要回”，若消息是显式 @ 机器人且内容说“不要回复这句话”，仍会进 Agent 被逼出“嗯/……”。真正的空白出口建议下一步加 `[NO_REPLY]` 约定 + outbound 抑制（还要处理 streaming）；本轮先靠 gate 拦未 @ 的情况，已覆盖你贴的那两条。

### 1.5 诊断日志怎么看

`logs\qqbot-group-reply.log` 每行一个 JSON：`gate` → `judge-input`（conversation/unreplied/last）→ `judge-start`（effort）→ `decision`（reply/silent）或 `error`。重启后前几条如果 `conversation:0`，就看有没有 `preload-session ok`；在群里问“大肥鱼，今天吃什么”应看到 `decision:reply`。

## 2. 网络用语：全部写提示词，还是 RAG？——建议用社区插件 dsh-net-slang

**两个都不选。** 选「小词库 + 按需查词工具」最合适：

- **不全写提示词**：1625 条 + 出处/用法/警告至少是十万级字符，会让每轮 system prompt 膨胀、还无法更新；只塞几十条热词又覆盖不了。
- **不用向量 RAG**：查的是“这个词什么意思”，不需要语义检索；精确 term/alias 命中 + 本地字典更准更快，也不会被相似词带偏。
- 已找到社区插件 **`GuiGe101/dsh-net-slang@1.1.1`**（MIT，2026-12-23 还在更新，1625 条，2019–2026，1549 个别名，每条带出处）：
  - 平时不发声音；system prompt 里只内联 60 条速查（约 2 千字符）；
  - 给 agent 一个 `slang_lookup` 工具，按 term 查（也可 scan 整句），返回 meaning / 用法 / **warn（容易误解成什么）** / 来源；
  - 词库写明了「扎啤」：西南方言“杂皮”的空耳，骂人傻，**warn：不是夸人，更不是生啤酒**；「区（蛆）」也在 ACG 词条；
  - 支持 `extraTerms`（群内黑话专口）：`扎啤乐子=…` 这种直接配置，且一定进速查表；
  - 项目还很新（2 star），非官方；装前我会看一遍 `index.mjs`/权限；词库是死的、不会自动跟新梗，要靠 extraTerms/后续维护。

**建议步骤（未安装，等确认）**：安装 dsh-net-slang → 在 preset 的 `tool-registry-native.allow` 加 `slang_lookup` → 把群内词 `8+2`、`奶蛙派`、`奶警/奶察`、`区住/蛆住`（需主人确认释义）放进 `extraTerms` → 新会话验证「扎啤」「区」和一句不认识的词。

## 3. 怎么判断这句话是对着「自己 / 上一句 / 过去的话 / 大家」说的？——可以，但时间差只能是输入之一

- 现在判定输入只有文字顺序（`recentConversation`），**没有时间、没有“上一句是谁说的/在回谁”**；加上 v4 的 gate bug，所有消息都进主 Agent，它自然默认每条都在跟它说。
- 建议在 judge 输入里加入结构化字段：`agoMs`（距上一条）、`sinceBotMs`（距大肥鱼上一条）、`sender`、`lastSpeakerRole`、`lastSpeakerName`、`isQuoteOfBot`、`mentionsMe`、`botWasAddressedByPrevious`、`historyCount`。
- 可给出引导性规则（不是硬切）：**同一人 ≤20 秒内接在机器人回复后** → 偏 self；**紧接别人 ≤15 秒、没有叫名字** → 偏上一句/别人；**>2 分钟没有联系、没有引用/点名** → 偏向新话题或环境闲聊 → 默认 silent；有 `quote`/`@` 永远优先。阈值先用经验值，再看日志调。
- 分类器可以复用现在的 gate，prompt 里要求它输出 `addressee: self | previous_speaker | group_topic | past_topic | unclear`，`reply/silent` 由 addressee + 是否值得插话共同决定；先只写日志观察 20–30 条，再让它影响决策。
- 需要解决的技术点：live session events 里时间字段（`time`）与 history 的 `timestamp` 要取一致；`quote` 也有 sender 信息可用。先做低风险：只加字段+日志，不动 gate 行为；确认分布后再收紧。
- 这个比“只按时间”更可靠：**时间差是旁证，不是事实**（人可能长时间停顿后仍接着上句；也可能秒回但换了话题）。

## 4. 本地小模型 Qwen 替代？——现在不建议当主模型；可先做辅助/评测

- 本机：i7-14650HX，16GB RAM，**RTX 5050 Laptop 8GB VRAM**；没装 Ollama/LM Studio；当前主模型是 `deepseek-account/deepseek-flash`（contextWindow 1,048,576）。
- 2026-12 的 Qwen3.5 系列有 0.8B/2B/4B/9B/27B/35B/122B；8GB 显存能较稳跑 4B Q4，9B Q4 已需 6–8GB、加系统占用偏紧；27B+ 不现实。
- **“不低于现在”不能保证**：DeepSeek Flash 在工具调用、长上下文、中文网络梗、指代/反讽判断上，大概率强于 8GB 能跑的 Qwen；且 1M 上下文本地装不下（会降到几万 token），会直接影响我们刚做的 recentConversation + 百轮会话。
- 建议：**主模型保留 deepseek-flash**；Qwen3.5-4B/9B 先只候选做 `groupSmartReply` 的 judge（要测 JSON 正确率/延迟/拒答倾向）或本地离线摘要；用 30–50 条本群真实消息做 A/B（回复是否自然、是否误接、工具调用、延迟），胜出才考虑主模型。
- 难度：高（要装 Ollama/模型、provider 配置、评测）；时间约半天–1 天。放最后。

## 5. 让对话自己迭代：外置记忆账本 + 主人审核

- 不建议让模型“直接改提示词/无限自我改写”——会把一次误解写成永久规则，还会把 prompt injection 变长期记忆。
- 建议外置文件（都在 `D:\Work\chat\knowledge\`，可检索、可回滚）：
  - `lexicon.jsonl`：新词/群内黑话（term、meaning、source_msg、date、confidence、status）；先供 dsh-net-slang 的 `extraTerms` 或 judge 查询。
  - `people.jsonl`：人物卡（openid/昵称/群内称呼/关系/口头禅/雷点；目前至少 DFMZ、魂魄、馬鹿）。
  - `moments.jsonl`：值得记的群梗/事件（例如「扎啤」「8+2」「奶蛙派」「区住」的来源）。
  - `style-notes.md`：收到过的风格反馈（八股鱼/认/背锅……），总结为“不要做什么”。
- 迭代环：每轮/每天由**离线 curator** 从 session 里抽 `candidate`（带出处+原文+置信度）→ 主人审核（说“记一下”或批文件）→ 合并进 knowledge → 更新 `extraTerms`（需要 refresh）→ 下一代会话读到。所有自动写入先进 candidates，不直接进 system prompt。
- 先做“手动 v0”：把这次聊到的 5–10 个词、3 个人写进 knowledge；等 slang 和 directedness 稳定后再加自动 curator。
- 难度：中–高（主要不是代码，是审核/防污染/避免记错人）。

## 6. 对前几条的选法（建议定案）

| 条目 | 选定方法 | 为什么 | 状态 |
|---|---|---|---|
| 1 每句回复 | 修 gate 取 llm 的 ctx bug + session preload；候选回复默认沉默；后续加 [NO_REPLY] 空白出口 | 97 次 llm unavailable 证明不是 prompt；先让它真正跑 | **v4.1 已修**，待真实 reply 样本 |
| 2 网络用语 | dsh-net-slang：60 条内联 + slang_lookup 工具 + extraTerms | 不全塞 prompt，不用向量 RAG；有出处与「误解警告」 | 未装，下一步 |
| 3 辨认对象 | 给 judge 加时间差/上一句/引用/是否被叫等结构化特征 + addressee 分类；时间差仅旁证 | 仅时间不够；先观察再影响决策 | 待做（中） |
| 4 本地 Qwen | 不换主模型；只做 judge/摘要候选，30–50 条 A/B 过关再说 | 8GB 显存/16GB 内存 + 1M 上下文，保证不了现有水平 | 待评估（高） |
| 5 对话自迭代 | knowledge 外置账本 + candidates→主人审核→extraTerms | 防止一次误解永久化/被注入；可回滚 | 先手动 v0（中） |
| 新提议 | `[NO_REPLY]` 静默输出（outbound 抑制，防 streaming 泄漏） | 解决“被 @ 且说不要回”时仍要输出字 | 需要改 outbound，排后面 |

## 7. 顺序 / 难度安排（建议）

| 顺序 | 任务 | 难度 | 建议时机 | 依赖/备注 |
|---|---|---|---|---|
| P0 ✅ | 修 gate llm ctx + session preload + 回归测试 | 低 | 已做（23:17） | 没有它后面都白搭 |
| P1 | 装 dsh-net-slang，加 slang_lookup 白名单与 extraTerms，验证「扎啤」「区住」 | 低（20–30 分） | 下一步 | 要新会话才生效；review 插件权限 |
| P2 | directedness：时间差、上一句发送者、引用/叫名字特征先只记录；再影响 gate | 中（1–2h） | P1 后 | 需要取 event.time/history.timestamp；先日志观察 |
| P3 | knowledge v0：lexicon/people/moments/style 文件 + 主人审核；先手填 | 中（2–3h） | P2 后 | 与 P1 的 extraTerms 打通 |
| P4 | 自动 curator：会后生成候选、主人批准、更新 extraTerms | 中高（3–5h） | P3 稳定后 | 防注入、防记错人；不能直接写 prompt |
| P5 | 本地 Qwen 评测（4B/9B 作 judge 或摘要），看延迟/JSON/质量；通过才做主模型候选 | 高（半天+） | 最后 | 8GB 显存；先装 Ollama；不要影响现网 |
| P6 | [NO_REPLY] 真静默 + 审计 | 中（1–2h） | 视需要 | 涉及 outbound streaming，独立测试 |

**按难度从易到难**：P1（低）→ P2（中）→ P3（中）→ P6（中）→ P4（中高）→ P5（高）。  
**按收益优先**：P1 最划算；P2 解决“误会不断”；P5 最后。

## 8. 参考

- V4 会话：`session-b4547335-66bd-445c-9a25-2552ca71b41f`；解析副本 `logs/v5-session-turns.txt`、`logs/v5-session-chat.txt`。
- 改前 gate 错误：`logs/v5-judge-llm-unavailable.log`（97 gate→error）；改后真实静默/预载：`logs/qqbot-group-reply.log`。
- 工具/prompt 变更见 `docs/V4-UPDATE.md`；旧 v3 记录见 `docs/V3-UPDATE.md`。
- dsh-net-slang：https://github.com/GuiGe101/dsh-net-slang（MIT，1.1.1；1625 条）。
- Qwen3.5 Ollama 模型系列（0.8b–122b）：https://registry.ollama.com/library/qwen3.5
