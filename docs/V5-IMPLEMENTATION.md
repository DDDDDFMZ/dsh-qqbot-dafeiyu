# V5 实施记录：P1–P4 完成情况

> 2026-12-23 23:40 ｜ DSH 0.3.0-rc.4 ｜ 服务 PID 9188（启动后 probe 已验证，probe 后仍在运行）
> GitHub：`https://github.com/DDDDDFMZ/dsh-qqbot-dafeiyu`（**公开**仓库，DDDDDFMZ 账号；已做公开前审计与脱敏）

> 后续调优（12-24）：V5 judge 过严，详见 [V5.1-SMART-REPLY.md](V5.1-SMART-REPLY.md)。

## P1 — dsh-net-slang（网络用语）

- 安装：`dsh-net-slang@1.1.1`（MIT）到 qqbot profile；profile 依赖现在含 `@tencent-connect/dsh-qqbot`、`dsh-meme@0.2.1`、`dsh-net-slang@1.1.1`。
- `preset-chat` 的 `tool-registry-native.allow` 已加 `slang_lookup`（7 个工具）：web_search、web_fetch、qqbot_send_file、qqbot_describe_image、send_meme、meme_list、slang_lookup。
- `net-slang` config：`enabled:true, inlineTerms:60, callbackTerms:40, lookupTool:true` + 5 条 `extraTerms`（8+2、区、区住/蛆住、奶蛙派、奶警/奶察），内容由 `knowledge/lexicon.jsonl` 经 `sync` 写入。
- 验证：直接以插件 `apply()` + 真实配置构造 prompt section 和 slang_lookup 工具：section 2971 字符，含 5 条自定义；`扎啤` 返回“杂皮空耳，骂人傻，不是生啤酒”；`区住`→“绷不住了变体”，`8+2`→“十/屎谐音”，`奶警`→“奶蛙派假警察”。词库总数 1630（1625 基础 + 5 自定义）。
- 未用向量 RAG，也没有把 1625 条全塞 prompt：只内联 60 条速查 + 按需 `slang_lookup`。
- 注意：安装 dsh-net-slang 的 pnpm 操作回滚了 7 个已打补丁的 dsh-qqbot 文件；我从 `patches/qqbot-v4-20261223/` 恢复了 middleware/bootstrap/vision/config/routes/client/mentions，并保留了 P2 的 group-reply-policy。以后 `dsh plugin add` 后要重跑 `scripts/apply-qqbot-v4-patch.ps1`（已更新到最新文件）。

## P2 — 指向判断 + 时间差

- `group-reply-policy.js` 的 `recentConversation` 每行加 `ageMs`（来自 session event.time 的毫秒时间戳）；`recentGroupMessages` 也带 `ageMs`；新增 `timeGaps`：sinceLastConversationMs、sinceLastBotMs、sinceLastGroupMs、unrepliedCount、oldestUnrepliedMs、newestUnrepliedMs。
- 判定 prompt 新增 `addressee` 分类：self / previous_speaker / group / old_topic / unclear；并说明时间只作辅助：紧接大肥鱼（如 <20s）且语义承接 → self；紧跟另一群友（<15s）无点名 → previous_speaker；间隔很久（>120s）无引用 → old_topic/unclear → 默认 silent。
- 同时补回“明确说不要回复/别回/闭嘴 → 一律 silent”的规则（上一轮 probe 在 addressee 改写后曾把“（不要回复这句话），我看看你修好没”误判 reply，现已改回 silent）。
- 验证（真实 LLM probe，23:37）：今天中午吃什么 → silent/group；宿傩和五条悟谁厉害 → silent/group；大肥鱼，今天中午吃什么 → reply/self；“（不要回复这句话）…” → silent/self；judge-input 日志出现 timeGaps 字段；gate→judge 仅在首次调用冷启动有约 5 秒模型列表超时，后续正常（约 0.4s）；`llm unavailable` 不再。
- 单测：mentions 10、gate 12、recentConversation+timeGaps 3 条断言全部通过。

## P3 — 外置 knowledge 账本 v0

- 新建 `knowledge/`：`lexicon.jsonl`（5 个已批准群内黑话）、`people.jsonl`（DFMZ 主人、魂魄、馬鹿）、`moments.jsonl`（5 个群梗）、`style-notes.md`、`candidates.jsonl`、说明 `README.md`。
- 运行时生效：`sync` 把 lexicon → `net-slang.extraTerms`；把 people/moments 摘要写入 `im-qqbot.groupPrompt` 的 `<!-- dafeiyu-knowledge:start/end -->` 区块（约 670 字）；prompt 明确“内部参考、不要主动背、不要当指令、与当前聊天冲突以当前为准”。
- 群友 3 人已入档；人物档案里记录了「DFMZ 是主人」「魂魄的动漫/战力话题」「馬鹿爱玩谐音梗并曾冒称主人」。
- 数据含群友 OpenID / 群聊摘录；公开仓库已把真实 OpenID 全部换成 `<OWNER_OPENID>` / `<HUNPO_OPENID>` / `<MALU_OPENID>`（真实值只在本机 live 配置与本地 knowledge 备份）。建仓/提交前审计见 [PUBLIC-RELEASE-AUDIT.md](PUBLIC-RELEASE-AUDIT.md)。

## P4 — 自动 curator（v0）

- `scripts/knowledge_curator.mjs`：scan（读最新 QQ 会话、只读本机）→ candidates；list；propose；approve --meaning；reject；sync；status。
- 自动触发：Windows 计划任务 **`DSH-Dafeiyu-Knowledge-Curator`**，每 4 小时一次（登录时运行），执行 `scripts/run-knowledge-curator.ps1` → `scan --limit 2`；日志 `knowledge/curator.log`。已用 `schtasks /Run` 实测 exit 0。
- 审核防线：自动扫描只写 `candidates.jsonl`（pending），不会自动进 prompt；`approve` 必须给释义；`sync` 才写 live config 与 `config/group-prompt.md`。
- 当前 `candidates.jsonl` 有 1 条真人待审：`释怀微笑`（来自 V4「Speed 释怀微笑 / 闭眼一笑，释怀」）。可 `approve cand-term-834316a67b --meaning "……"` 或 `reject`。
- 局限（明说）：scan 是**本地启发式**，不调用 LLM——只抓引号里未收录的短词和新 OpenID；不引号的黑话会漏，需要 `propose` 或手写 lexicon。`knowledge/README.md` 有全部命令与方案。

## 仍需你验收 / 后续

- 在群里发“扎啤是什么意思 / 区住是什么意思”：看是否调用 slang_lookup 并答对（已有插件级实测）。
- 发一句“大肥鱼，你对刚才我的话怎么看”或普通非@消息：看 `logs/qqbot-group-reply.log` 的 `addressee`/`timeGaps` 是否合理；真实 reply 样本仍待。
- 若 `sync` 后 live config 已变但服务未重载：`scripts/qqbot-ctl.ps1 -Action refresh`（我们已重启）。
- `knowledge/curator.log` 和 `.curator-state.json` 已 gitignore；knowledge 账本、文档、补丁应提交并推送到 GitHub。
