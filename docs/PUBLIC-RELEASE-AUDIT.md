# Public-release audit — 公开前检查与脱敏记录

> 2026-12-24 00:55 ｜ 仓库 `DDDDDFMZ/dsh-qqbot-dafeiyu`
> 结论：**未发现凭据泄漏**；对真实 OpenID 与提交邮箱做了脱敏后，已把仓库从 private 改为 public。

## 1. 检查范围

- 所有 tracked 文件（90 个）+ 全部 git 历史（7 个 commit，`git log --all -p` 约 0.8 MB）
- `logs/`、`run/`、`node_modules/`、`.dsh/.credentials.yaml`、`.env` 均未进入 git（`.gitignore` + `git ls-files` 核对）
- 检查真实值的原文（不是只靠正则）：当前 live AppSecret 全文、新 `DEEPSEEK_API_KEY` 全文

## 2. 凭据扫描结果

| 检查项 | 结果 |
|---|---|
| 真实 AppSecret（来自 live qqbot profile） | 0 命中（历史/工作树均为 0；只有 `appSecret: __FROM_ENV__` 占位） |
| 新 `DEEPSEEK_API_KEY` 明文 | 0 命中（历史/工作树均为 0；仓库只出现变量名，不出现值） |
| `sk-…` 高熵 key 模式 | 0 |
| GitHub PAT (`ghp_…`)、Bearer、URL `?token=`、`*_SECRET/TOKEN/PASSWORD=…`、PEM 私钥 | 0 |
| `.credentials.yaml` / `.env` / 真 token 的 `run/` 文件 | 未跟踪 |
| `appSecret` 字样 | 仅代码字段名、占位符与安全文档，不是实际值 |

说明：`appId`（QQ 开放平台 Bot AppID）**保留**，它不是密钥；如想也去掉可再说。

## 3. 已做的脱敏

- 3 个真实群友 OpenID（owner + 两位 member）在**当前树和整个 git 历史**中统一替换为：
  `<OWNER_OPENID>` / `<HUNPO_OPENID>` / `<MALU_OPENID>`。
  受影响文件：`config/group-prompt.md`、`config/qqbot.cordis.patch.yml`、`docs/V2-UPDATE.md`、`knowledge/language-styles.jsonl`、`knowledge/people.jsonl`、`patches/qqbot-v4-20261223/files/dsh-qqbot/lib/features/group-reply-policy.js`；补丁 manifest 已按脱敏后的文件重算。
- 已重写的 commit 的 author/committer email 从私人邮箱改为 GitHub noreply：`140322447+DDDDDFMZ@users.noreply.github.com`。
- 本地 live 配置（`C:\Users\ASUS\.dsh\profiles\qqbot\cordis.patch.yml`）仍保留真实 owner OpenID，chat 正常运行；公开仓库里只有占位符，需要自己部署时填自己的。
- 强制推送了脱敏后的历史并清理本地 `refs/original`、reflog，旧对象本地 gc 掉。

## 4. 仍留在公开仓库的内容（非密钥）

- 群友昵称（DFMZ / 魂魄 / 馬鹿）与公开群聊摘录（来自你此前要求保留的 knowledge / 文档）
- `C:\Users\ASUS\…` 一类本机路径示例、DSH session id、`1906788242` AppID
- `DEEPSEEK_API_KEY` 这个**变量名**及其用途说明（没有值）

如希望连昵称/聊天摘录/本机路径也全部删掉，再做一次脱敏即可；本轮认为这些不属于登录凭据。

## 5. 公开

- 审计+脱敏后：GitHub REST API `PATCH /repos/DDDDDFMZ/dsh-qqbot-dafeiyu` 设 `private=false` → visibility `public`。
- 公开后：匿名 GET 仓库 README 正常；GitHub 默认 secret scanning 可再核。
- 真实 AppSecret / API Key 保存在：本地 qqbot profile 与 `~/.dsh/.credentials.yaml`，均不在仓库。

## 6. 旧仓库存档 / 同名新仓库（清掉 pre-audit 缓存）

强制推送后验证发现：GitHub 仍可按旧 SHA 访问未脱敏的旧 commit（例如旧 v5.2 commit）。因此：

- 把旧仓库（id 1508854513）改名为 **`DDDDDFMZ/dsh-qqbot-dafeiyu-preaudit-archive`** 并设为 **private**；它保留公开前的完整历史，**不要开放**。
- 新建同名仓库 **`DDDDDFMZ/dsh-qqbot-dafeiyu`**（id 1508969936，private→push→public），只推入脱敏后的 6 个 commit；新仓库匿名 API 200，旧 pre-rewrite SHA 返回 422，旧仓库匿名访问 404。
- 新仓库开启 **secret scanning + push protection**；公开后 secret scanning alerts 查询 200、**0 条**。
