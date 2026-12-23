# 大肥鱼的外置知识账本（knowledge v0）

这里存「群友、群内梗、黑话」的长期记忆。**不是让模型直接改提示词**：先生成候选，主人审核，再由 `sync` 同步到运行配置。

## 文件

| 文件 | 内容 |
|---|---|
| `lexicon.jsonl` | 已批准黑话/群内词（term、aliases、meaning、usage、warn、example、source） |
| `people.jsonl` | 群友档案（openid、name、aliases、role、notes、evidence）——目前 DFMZ（主人）、魂魄、馬鹿 |
| `moments.jsonl` | 群梗/事件碎片（title、text、source） |
| `language-styles.jsonl` | 群友语言风格档案（summary、examples、status）——可人工确认/微调 |
| `style-notes.md` | 主人对语气/风格的反馈便签 |
| `topic-seeds.jsonl` | 主动起话题的候选种子（direction 3；尚未启用发送） |
| `candidates.jsonl` | 待审核候选（`status: pending/approved/rejected`） |
| `.curator-state.json` | 最近一次自动扫描记录（不提交到 git） |
| `curator.log` | 自动扫描日志（不提交到 git） |

## 审核 / 同步命令

```powershell
cd D:\Work\chat
node scripts\knowledge_curator.mjs status
node scripts\knowledge_curator.mjs scan --limit 2        # 读取最新 1–2 个 QQ 会话，写 pending 候选
node scripts\knowledge_curator.mjs list                 # 查看待审核
node scripts\knowledge_curator.mjs approve <id> --meaning "……" [--usage ...] [--warn ...] [--example ...]
node scripts\knowledge_curator.mjs reject <id>
node scripts\knowledge_curator.mjs propose --term "新词" --context "原句"   # 手动提出
node scripts\knowledge_curator.mjs propose --kind style --name "馬鹿" --style "爱玩谐音梗..." --examples "扎啤,8+2"
node scripts\knowledge_curator.mjs sync                # 已批准词条 → net-slang.extraTerms；people/moments → groupPrompt
```

- `approve` 字典候选时**必须**给 `--meaning`（自动扫描不会编释义）；`propose` 可先占位。
- `sync` 会改：`C:\Users\ASUS\.dsh\profiles\qqbot\cordis.patch.yml` 的 `net-slang.extraTerms`、`im-qqbot.groupPrompt`（`<!-- dafeiyu-knowledge:start/end -->` 区块），以及仓库里的 `config\group-prompt.md`。改完重启 qqbot 生效（`qqbot-ctl.ps1 -Action refresh`）。
- 运行时读词：dsh-net-slang 的 `slang_lookup` 工具（已加入 preset-chat 的 allow list）；词表内联速查只给 top 60。

## 语言风格（direction 1）

- `language-styles.jsonl` 三份初稿来自 V5 群聊（DFMZ/魂魄/馬鹿），经 `sync` 写进 groupPrompt 的 `speaking style` 行；当前状态 `approved`，**可直接编辑 summary / examples / 把 status 改成 draft 后 sync** 来撤下。
- 要新增：`propose --kind style --name ... --style ... --examples ...` → `approve <id>`。
- 初稿属于“自动观察 + 人工可改”，不是硬性规则；若发现不符合，改掉即可。

## 自动 curator（P4 v0）

- Windows 计划任务：**`DSH-Dafeiyu-Knowledge-Curator`**，每 4 小时跑一次（交互登录时运行），执行 `scripts\run-knowledge-curator.ps1` → `knowledge_curator.mjs scan --limit 2`。
- 查看：`schtasks /Query /TN "DSH-Dafeiyu-Knowledge-Curator" /V /FO LIST`；立刻跑一次：`schtasks /Run /TN "DSH-Dafeiyu-Knowledge-Curator"`。
- 当前扫描是 **纯本地启发式**（不调用 LLM）：
  - 从 session 的 user/message 里提取「引号里的短词」；若 dsh-net-slang 查不到 → pending 词条候选；
  - 发现 new OpenID → pending 群友候选；
  - 已存在于 `lexicon` 或 dsh-net-slang 词典的词不重复提。
- 局限：不引号出现的黑话、只用了一次的梗、长文里的词可能漏；没有 LLM 语义总结。遇到漏的用 `propose` 或直接手写 `lexicon.jsonl`（`status: approved`）再 `sync`。
- 自动候选**只写 candidates**；只有 `approve` 后才进入 lexicon，再 `sync` 才进入运行时。防一条误解被永久写进提示词。

## 种子（本次 2026-12-23 已批准）

- 词：8+2、区、区住/蛆住、奶蛙派、奶警/奶察。
- 人：DFMZ（主人）、魂魄、馬鹿。
- 事件：扎啤不是啤酒；8+2 谐音；奶蛙派；区住；秤金次 vs 里梅。
- 一条待审：`释怀微笑`（来自 V4 群聊的「Speed 释怀微笑 / 闭眼一笑，释怀」，等主人定它的准确释义后再 approve）。

## 边界与隐私

- 只读本机 DSH 的 QQ session 日志；不外传、不联网。
- `groupPrompt` 只放经过主人审核的摘要（带「内部参考，不主动背」字样）；不要把未审核候选塞进 prompt。
- 不让模型直接改 system prompt / config；`sync` 是由人运行的脚本。
- 公开仓库中群友 OpenID 已全部换成 `<OWNER_OPENID>` / `<HUNPO_OPENID>` / `<MALU_OPENID>` 占位符（真实值仅在本机 live 配置）；公开前扫描见 [docs/PUBLIC-RELEASE-AUDIT.md](../docs/PUBLIC-RELEASE-AUDIT.md)。
