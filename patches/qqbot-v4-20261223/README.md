
> **公开版脱敏**：group-reply-policy.js 的 probe 用 OpenID 已换为 `<OWNER_OPENID>` / `<HUNPO_OPENID>` / `<MALU_OPENID>`，manifest 已按脱敏后文件重算；live 运行版不受影响。

> **v5.2（12-24 00:40）**：新增 `lib/transport/inbound.js`、`lib/features/history-store.js`；本补丁现为 10 个 dsh-qqbot 文件 + 1 个 dsh-meme 文件。含未回复历史进主 Agent、持久化 history store、语言风格/倒序选句。

> **v5.1（12-24 00:20）**：本补丁的 group-reply-policy 额外包含 V5.1 接话调优（去掉 owner 特权/20 秒硬门槛、botSpokeLast、group 问题可接、Dの鱼 别名、上下文 probe）。

> **v4.1（23:18 补）**：本补丁已更新，含 `pluginCtx` 修复（group-reply-policy/middleware-setup/bootstrap）与 session preload；之前 22:00 版由于 gate 从中间件 ctx 取 llm 失败而一直 fail-open。请以当前文件/本 manifest 为准。
# qqbot v4 累计插件补丁（2026-12-23 晚）

覆盖 v3 + v4 的全部本地修改，基线是上游 `@tencent-connect/dsh-qqbot@0.5.6`（commit 0f84f1f5）+ `dsh-meme@0.2.1`。

## 内容

### dsh-qqbot（8 个文件）
- `lib/transport/mentions.js`（新）：`GROUP_MESSAGE_CREATE` 的 `<@member_openid>` → `@昵称（ID前8位）`、`<@all>` → `@全体成员`；去 bot token；无 token 的 mentions 附 `[这条消息@了：...]`。
- `lib/gateway/middleware-setup.js`：historyBuffer 前归一化 mention；群聊过滤机器人回显；quoteRef 后挂智能接话 gate。
- `lib/features/group-reply-policy.js`（新）：`groupSmartReply` 判断器。v4 改为：最近完整对话 `recentConversation`（来自 session events）+ 更严格“默认沉默”提示词 + `reasoningEffort=off`；9 秒超时/fail-open；诊断日志 `logs/qqbot-group-reply.log`；env `QQBOT_JUDGE_PROBE=1` 时启动自检 3 个样例。
- `lib/gateway/bootstrap.js`：只在 `QQBOT_JUDGE_PROBE=1` 时触发上述启动自检（默认不调用）。
- `lib/media/vision-tool.js`：`qqbot_describe_image` 调用加 `reasoningEffort:"off"`，避免默认 high reasoning 把 1024 maxTokens 吃光后返回 “vision model returned no text”。
- `lib/config.js`：`groupSmartReply`（默认 true）、`groupReplyPrompt`。
- `lib/runtime/config-routes.js`：保存配置允许 `groupSmartReply`/`groupReplyPrompt`。
- `lib/client.js`：设置页「基础设置」新增「群聊智能接话（关闭仅@后，由模型判断是否接话）」开关。

### dsh-meme（1 个文件）
- `src/server/tools/send-meme.js`：在 Web 模式下候选行也附 `| path=<absPath>`。原因：本 profile 同时挂 DSH Web UI，dsh-meme 判定 `webMode=true`，候选只给 `[表情: ...]` 而没有 absPath；但 QQ 必须拿路径调用 `qqbot_send_file`。补丁后模型能直接看到 path；同时群规补了“候选带 path 时直接给 qqbot_send_file；没有就 meme_list”。

## 应用
```powershell
cd D:\Work\chat
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\apply-qqbot-v4-patch.ps1
# 之后: 刷新QQ助手.cmd 或 scripts\qqbot-ctl.ps1 -Action refresh
```
回滚：`logs/v4-backup-20261223-2200/`（含 dsh-meme 原件和 vision-tool）；更早的 v3 备存在 `logs/v3-backup-20261223-201313/`。


> 2026-12-24 v5.5：`bootstrap.js` 另含 dsh-qqbot-voice 需要的 `qqbot-bots` 服务注册（语音插件挂中间件/发语音）；重装 qqbot 后仍用本补丁目录恢复。
