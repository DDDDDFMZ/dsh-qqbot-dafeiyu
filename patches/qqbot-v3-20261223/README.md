# qqbot v3 本地插件补丁（2026-12-23）

基线：`@tencent-connect/dsh-qqbot@0.5.6`（GitHub commit `0f84f1f5`），安装在 `C:\Users\ASUS\.dsh\profiles\qqbot\node_modules\@tencent-connect\dsh-qqbot`。

上游 main 没有以下修复，因此直接改了已安装包的 `lib` 文件（6 个文件，+319/-2 行；原文件备份在 `logs/v3-backup-20261223-201313/dsh-qqbot-lib`）。

## 改了什么

| 文件 | 作用 |
|---|---|
| `lib/transport/mentions.js`（新） | 把 `GROUP_MESSAGE_CREATE` 的 `<@member_openid>` / `<@all>` 转成 `@昵称（ID前8位）`；去掉 bot 自己的 mention；没 token 但有 mentions 时附 `[这条消息@了：...]`；未知 token 原样保留 |
| `lib/gateway/middleware-setup.js` | 在 historyBuffer 前调用 mentions 归一化；群聊过滤机器人自身的全量回显；在 quoteRef 后挂智能接话 gate |
| `lib/features/group-reply-policy.js`（新） | `requireMention=false` + `groupSmartReply=true` + `messageHandlingMode=interrupt` 时，用无工具的小模型判定未 @ 消息是否接话；9 秒超时；失败时 fail-open（退回旧的全回复行为） |
| `lib/config.js` | 新增 `groupSmartReply`（默认 true）、`groupReplyPrompt` Schema |
| `lib/runtime/config-routes.js` | 配置保存 RPC 接受 `groupSmartReply` / `groupReplyPrompt` |
| `lib/client.js` | 设置页“基础设置”新增“群聊智能接话（关闭仅@后，由模型判断是否接话）”开关；修复 nullish 优先级 |

## 如何重新应用（插件升级/被覆盖后）

```powershell
cd D:\Work\chat
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\apply-qqbot-v3-patch.ps1
# 然后双击 刷新QQ助手.cmd 或执行 scripts\qqbot-ctl.ps1 -Action refresh
```

或手工把 `files\` 下 6 个文件覆盖到 profile 的 dsh-qqbot `lib\` 对应位置（先刷新会保留正在运行的旧代码，覆盖后必须刷新）。

回滚：停服 → 把 `logs\v3-backup-20261223-201313\dsh-qqbot-lib` 的 6 个文件覆盖回去 → 启动。
