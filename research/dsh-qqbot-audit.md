# @tencent-connect/dsh-qqbot 0.5.6 × DSH 0.3.0-rc.3 兼容性与接入审计

- **审计日期**：2026-12-22（Asia/Shanghai）
- **任务**：共享任务 `task-3`（qq-plugin-audit）
- **审计对象**：`@tencent-connect/dsh-qqbot@0.5.6`（npm latest，2026-12-07 发布；本地副本 `research/dsh-qqbot/package/`）
- **宿主**：DeepSeek Harness `0.3.0-rc.3`（本机 Desktop；由 `D:/DSH/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh/package.json` 验证 `version: 0.3.0-rc.3`）
- **审计方式**：下载 npm tarball 与依赖 → 只读检查 README / CHANGELOG / package.json / cordis 配置 / lib 源码与声明 → 在本机 0.3.0-rc.3 包上执行只读探测与 DSH 自带的兼容性 evaluator → 比对 DSH 0.3.0-rc.3 的源码与 GitHub PR 记录。
- **边界**：**未把插件安装到任何 DSH profile，未修改 DSH 配置，未启动扫码，未调用 QQ 开放平台 API。** 下载与证据只写入 `research/dsh-qqbot/`。

> 标记约定：**【实测】**＝在本机 0.3.0-rc.3 上实际执行的只读检查；**【一手】**＝npm / GitHub / DSH 已安装源码原文；**【三方】**＝社区页面；**【判断】**＝审计推断，不是原文事实。所有 URL 的访问日期均为 2026-12-22。

---

## 0. 结论速览（给决策用）

| # | 问题 | 结论 | 关键依据 |
|---|---|---|---|
| 1 | 0.5.6 会被 DSH 0.3.0-rc.3 拒绝安装吗？ | **不会。安装门槛通过。** 无 `engines.dsh`；4 个 `@deepseek-ai/dsh-*` peer 的 `>=0.2.0-rc.2` 按 DSH 的 `includePrerelease` 语义全部满足；DSH 自带 `evaluatePluginCompatibility()` 返回 `undefined`（无未满足项）。 | 【实测】`_audit/compat_check.mjs`；`dsh-app-boot/src/plugin-compatibility.ts:51-73` |
| 2 | 0.5.6 在 0.3.0-rc.3 上可以当成品用吗？ | **不建议。** 0.5.6 发布（12-07）早于 DSH 0.3.0 适配；main 在 0.5.6 之后合入 #153/#159 等修复，但**截至 12-22 没有发新版**。 | 【一手】PR #153（12-14 合并）、#159（12-16 合并）、main `0f84f1f5` |
| 3 | npm 0.5.6 与 main `0f84f1f5` 选谁？ | **若必须现在在 rc.3 上试，main `0f84f1f5` 更合适**（含 #153/#159 等）；但它未发版、版本号仍 0.5.6、作者只声明 0.3.0-rc.1 运行时验证，**rc.3 未验证**。 | 【一手】main package.json；PR #153 正文；【三方】dsh.so 矩阵 rc.3 未测 |
| 4 | 0.5.6 在 0.3.0 上的具体硬伤 | `/model` 切换不能 fork（`@deepseek-ai/dsh-session/fork` 已移除）→ 回退 dispose（PR 作者描述会丢上下文；本审计未实测）；`qqbot_send_file`/`qqbot_describe_image` 可能整轮不注册；`/compact` 依赖的 `agentPresets.serviceFor` 若晚注册则不可用；fork 子会话未挂工作区。 | 【一手】PR #153/#159 的 diff；【实测】解析探针 |
| 5 | 官方兼容声明 | 0.5.6 的 `dsh.compatibility.dshReleases` 仅 `0.2.0-rc.2`、`0.2.2-rc.1`；main 才加 `0.3.0-rc.1`。DSH 0.3.0 的安装门槛**不读** `dsh.compatibility` 字段，只读 `engines.dsh` 或 DSH peer。 | 【一手】`package.json:54-75`；`plugin-compatibility.ts` |
| 6 | 扫码绑定需要公网吗？ | **不需要公网入站。** 出站 HTTPS 到 `q.qq.com` 完成绑定（建任务→二维码→轮询）；绑定后 `transport: 'websocket'` 连 `api.bot.qq.com` 的 `/gateway` 与返回的 WSS。不需要公网 IP、域名或 webhook 回调。 | 【一手】`@tencent-connect/qqbot-connector` 1.2.0；`lib/gateway/bootstrap.js:62-70` |
| 7 | DeepSeek 是用 DSH 已登录账号还是 API key？ | **由 DSH 的模型路由决定，插件不读 API key。** 本机 `desktop` profile 的 `agent-default-model` 是 `deepseek-account` / `deepseek-flash`，所以继承后是 **DSH 已登录账号**。要 API key 必须把路由改成 `deepseek-official`（或给插件显式 `provider`/`model`）。 | 【一手】`lib/model/model-resolver.js:107-118`；profile 的 `cordis.patch.yml` |
| 8 | 默认权限安全吗？ | **不默认安全。** 0.5.6 代码里 `access.c2cMode/groupMode/commandMode` 默认全是 `open`（与 CHANGELOG 0.5.4「默认收紧」的说法不一致）；扫码只把 `c2c` 改成 allowlist（扫码者），`group` 仍 open。且本机默认 preset 是 `ptc`（含 pwsh/fs 等工具）。 | 【一手】`lib/config.js:8-12`；`lib/setup/persist.js:244-253`；profile patch；issue #111 |
| 9 | 许可 | 本包与 qqbot-nodejs 为 MIT；**`@tencent-connect/qqbot-connector@1.2.0` 为 `UNLICENSED`**（tarball 无 LICENSE 文件）。 | 【一手】package.json |
| 10 | 漏洞库 | OSV 查询这 3 个包无返回（2026-12-22）；不构成完整安全审计。 | 【实测】OSV API |

**给 lead 的一句话**：安装门禁不拦 0.5.6，但 0.5.6 不是 0.3.0 适配版；在 0.3.0-rc.3 上优先考虑 main `0f84f1f5`（未发版、rc.3 未验证）或等下一版；无论哪版，都要独立 profile + 显式收紧 access + 采用 `chat` 等低权限 preset。

---

## 1. 审计对象与产物（可核验）

### 1.1 npm 身份

| 字段 | 值（来源：npm registry / `npm view @tencent-connect/dsh-qqbot@0.5.6 --json`） |
|---|---|
| 包名 / 版本 | `@tencent-connect/dsh-qqbot@0.5.6`（npm dist-tag `latest` 也是 0.5.6） |
| 发布时间 | 0.5.6 = `2026-12-07T10:59:36.607Z`；最近修改 `2026-12-07T10:59:36.837Z` |
| 版本史（近期） | 0.5.3 → 10-27；0.5.4 → 10-30；0.5.5 → 10-30；0.5.6 → 12-07 |
| tarball | https://registry.npmjs.org/@tencent-connect/dsh-qqbot/-/dsh-qqbot-0.5.6.tgz |
| dist shasum / integrity | `fb7b97cb74634dd9a05f21c872e106cf204a771f` / `sha512-fIPFKr79rZTAa0jum2uGAHZxP/k7FFLrWMYXmHwd8lB0I7tPa5f8DNuO5BZsTyz6/JMJ/JGL6AGkAcynvX78Fw==` |
| 文件数 / 解包大小 | 392 / 1,359,109 bytes |
| 本地 tarball SHA-256 | `BAED1E637AAF9B7B47E911C18D2F633AFF23798F1E48B94173EE1D7924345552` |
| License | MIT（本包） |
| 仓库 | https://github.com/tencent-connect/dsh-qqbot （Org: tencent-connect；描述「让 QQ Bot 接入 DeepSeek Harness（dsh）的官方插件」） |
| 仓库状态（12-22） | 692 stars、90 forks、32 open issues（含 PR）、created 2026-08-14、pushed 2026-12-18；默认分支 main |
| npm 元数据存档 | `research/dsh-qqbot/npm-view-0.5.6.json` |

**判断（来源可信度）**：npm scope `@tencent-connect` 与 GitHub Org `tencent-connect`、仓库自述「官方插件」相互印证，可视为腾讯 QQ 官方团队维护的实现；但其「官方兼容声明」不等于对 DSH 0.3.0 的免检背书（见 §2）。

### 1.2 本地审计产物

| 路径 | 内容 |
|---|---|
| `research/dsh-qqbot/package/` | 0.5.6 解包后的 392 个文件（README、CHANGELOG、package.json、cordis.patch.yml、lib/、locale/ 等；npm 包**不带 src/**，只有编译后的 lib） |
| `research/dsh-qqbot/tencent-connect-dsh-qqbot-0.5.6.tgz` | 原 tarball |
| `research/dsh-qqbot/npm-view-0.5.6.json` | `npm view` 的完整 JSON |
| `research/dsh-qqbot/deps/connector/package/` | `@tencent-connect/qqbot-connector@1.2.0`（扫码与二维码实现） |
| `research/dsh-qqbot/deps/nodejs/package/` | `@tencent-connect/qqbot-nodejs@1.1.0`（QQ 协议 SDK / 中间件） |
| `research/dsh-qqbot/_audit/` | 只读探针：`compat_check.mjs`（DSH 自带 evaluator）、`resolve_probe.mjs`、`session_exports_probe.mjs`、`probe-results.txt`；另有 0.5.5 对照包 |
| `research/dsh-qqbot/audit-evidence.json` | 上述数字的结构化存档 |

其余独立 tarball SHA-256：connector `F3CCA8F961051697D0FFC00E784755DFEF637D89164725CB441EAF9E616B2BD9`；qqbot-nodejs `1D6EF247E99BA4F1C5331BB9F839292C7A75368460F2E2A56E438AD34EA23F64`。

### 1.3 依赖与许可

- 运行依赖（`package.json`）：`@tencent-connect/qqbot-connector` 1.2.0（精确）、`@tencent-connect/qqbot-nodejs` ^1.1.0（当前解析 1.1.0）、`js-yaml` ^4.1.0、`qrcode` ^1.5.4、`yaml` 2.8.1。
- peer：`@deepseek-ai/cordis >=4.0.1`、`dsh-agent >=0.2.0-rc.2`、`dsh-llm >=0.2.0-rc.2`、`dsh-session >=0.2.0-rc.2`、`dsh-user-approval >=0.2.0-rc.2`（optional）、`@deepseek-ai/schemastery >=3.18.1`、`@tencent-connect/qqbot-connector 1.2.0`。**没有 `engines.dsh`。**
- Dev 依赖仍是 **React 18**（`react ^18.2.0`、`@types/react ~18.3.1`，`package.json:118`），而 DSH 0.3.0 的 Web 运行时通过 `dsh-client-ui-react` 提供 **React 19.3.1**（包内写明 `react ^19.3.1`，实测 host 的 `dsh-client-ui-react/package.json`）；#153 后才把 devDeps 改到 React 19。
- **许可注意**：`dsh-qqbot` MIT；`qqbot-nodejs` MIT；**`qqbot-connector@1.2.0` 的 package.json 是 `"license": "UNLICENSED"`，tarball 内没有 LICENSE 文件**。二维码绑定依赖它；如需对外分发/商用，先让法务确认该依赖使用许可。本审计不是法律意见。

---

## 2. DSH 0.3.0-rc.3 兼容性审计

### 2.1 安装门槛：通过（实测）

DSH 的兼容性规则（`dsh-app-boot/src/plugin-compatibility.ts:55-73`）：有 `engines.dsh` 时只看它；否则看 `peerDependencies` 中所有 `@deepseek-ai/dsh` 或 `@deepseek-ai/dsh-*` 的范围，用 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })` 判定。

我直接用 DSH 0.3.0-rc.3 的 `dsh-app-boot/lib/index.js` 导出的 `evaluatePluginCompatibility(manifest, {}, '0.3.0-rc.3')` 跑了 0.5.6 的清单：

- 返回 `undefined` → **没有未满足的 requirement，安装门槛通过**。
- 逐条：`@deepseek-ai/dsh-agent`、`dsh-llm`、`dsh-session`、`dsh-user-approval` 的 `>=0.2.0-rc.2` 在 `includePrerelease: true` 下均为 `true`。`@deepseek-ai/cordis`（4.2.1）、`schemastery`（3.20.1）等也满足对应范围。
- 复现：`research/dsh-qqbot/_audit/compat_check.mjs` → 输出见 `_audit/probe-results.txt`。

**判断**：0.3.0-rc.3 **不会以「incompatible-version」为由拒绝 0.5.6 的安装**。但这只说明「清单门槛通过」，不说明运行期没有 bug；下面的问题是运行期的。

**另一个维护风险**：这些 dsh peer 用的是下界为 `>=`、**无上界**的范围（且无 `engines.dsh`），所以未来 DSH 大版本也会通过这一门槛。对当前 0.3.0 不是问题，但说明它不能代替真正的兼容性验收。

### 2.2 0.5.6 之后才修的 0.3.0 问题（核心证据）

0.5.6 的 npm 发布是 12-07；DSH 0.3.0-rc.1 发布 12-12。此后 GitHub main（12-18 的 `0f84f1f5`）先后合并了这些 PR（时间取 GitHub API）：

| PR | 合并日期（UTC） | 修了什么 / 对 0.5.6 意味着什么 |
|---|---|---|
| #153 `feat(compat): support dsh 0.3.0-rc.1 host` | 2026-12-14 | DSH 0.3.0 **把 `@deepseek-ai/dsh-session` 的 `./fork` 子路径移除**（`buildForkSeed` 只从包根导出）→ 0.5.6 的 model switch 无法取 seed，回退 dispose；**`@deepseek-ai/dsh-agent-presets` 不存在**（现名 `dsh-agent-preset-registry`），0.5.6 启动时只探测一次 `agentPresets.serviceFor`，晚注册就永久走不到 → `/compact`；fork 子会话未 attach 工作区；宿主问答超时未通知 QQ；React devDeps 19；`dsh.compatibility` 增加 `0.3.0-rc.1`。 |
| #159 `fix(tools): wait for host services before registering tools` | 2026-12-16 | 0.3.0 下 `ctx.get('tools')` 在启动时可能还拿不到服务 → 0.5.6 的 **`qqbot_send_file` 与 `qqbot_describe_image` 整轮不注册**；改为 `ctx.inject` 等待 `tools`（以及 llm/attachments）。PR 描述实测环境为 0.3.0-rc.2。 |
| #154 `fix(interaction): fix rejected question buttons and acknowledge interactions before dispatch` | 2026-12-15 | 拒绝的问答按钮/交互 ack 修复（0.5.6 仍带旧行为）。 |
| #157 `feat(model): switch models in place, support reasoning effort` | 2026-12-15 | 模型原地切换、reasoning effort（0.5.6 没有）。 |
| #158 `fix(send-file): only send files to the current conversation` | 2026-12-16 | 文件发送只发当前会话（0.5.6 未修）。 |
| #156 / `84b72042` `fix(config): stop evicting idle sessions by default` | 2026-12-15 | 默认不再回收闲置会话等行为变化（0.5.6 仍是 `sessionIdleTimeout=1800000` 默认）。 |
| 12-18 `0f84f1f5` | 2026-12-18 | 设置页 FAQ/反馈链接，不改兼容性。 |

**证据**：PR #153 正文明确写「The host's own compatibility gate (`evaluatePluginCompatibility`) already accepts the plugin on 0.3.0-rc.1, so the problems below were runtime only.」；#153 diff 改了 `lib/host/adapter.js`、`lib/session/session-manager.js`、`lib/features/question-channel.js`，并在 `package.json` 把 `dshReleases` 加 `0.3.0-rc.1`; #159 diff 改了 `lib/gateway/bootstrap.js`。  
**判断**：**0.5.6 的 package 本身没有这些修复。** 这些不是「可能会」的猜测，而是 main 上已有可对照 diff 的已知问题。main 的 `package.json` 版本号仍为 0.5.6，npm latest 仍是 0.5.6（12-22 查询）；**0.5.6 之后没有发布新版本**。main HEAD `0f84f1f5` 的提交日期是 12-18 14:45 UTC。

### 2.3 在 0.3.0-rc.3 上的只读运行时探针

| 探针 | 结果 |
|---|---|
| `@deepseek-ai/dsh-session` 的 exports | 只有 `.`、`./types`、`./src/*`、`./package.json`（**无 `./fork`**）；根导出 `buildForkSeed` 为 function |
| `require.resolve('@deepseek-ai/dsh-session/fork')` | **`ERR_PACKAGE_PATH_NOT_EXPORTED`**（包 `exports` 拒绝） |
| `require.resolve('@deepseek-ai/dsh-agent-presets')` | **`MODULE_NOT_FOUND`**（0.3.0 中该包不存在；同名目录只有 `dsh-agent-preset` 与 `dsh-agent-preset-registry`） |
| 用 DSH evaluator 对 0.5.6 清单的判定 | `undefined`（通过；见 §2.1） |

与 0.5.6 代码对照：

- `lib/host/adapter.js:175-187` 的 `buildForkSeed()` **只**尝试 `await import('@deepseek-ai/dsh-session/fork')`；解析失败 → 返回 `undefined`。
- `lib/session/session-manager.js:316-324`：seed 为 undefined → 打印 `fork seed unavailable (old host), fallback to dispose` → 删除内存会话记录并 dispose。作者在 #153 正文的表述是「`/model` on an active session fall back to disposing the session, which lost the conversation.」而 `lib/commands/model.js:56` 在 0.5.6 仍回复「✅ 模型已切换…对话上下文保留」→ **文案与 0.3.0 实际行为不符**。*补充【判断】*：静态看，回退 dispose 后下一条消息仍可能按 `model-prefs.json` 的 sessionId 走 resume（带新 route）；最终是否表现为「上下文丢失」取决于 resume 是否成功。本审计**未实际执行 `/model`**，保守记作「已知降级：fork 不可用；作者描述会丢上下文」。
- `lib/host/adapter.js:74-82, 91-110` 只在创建 adapter 时取一次 `ctx.get('agentPresets').serviceFor`；若当时没有，之后走动态 import `@deepseek-ai/dsh-agent-presets`（rc.3 上 `MODULE_NOT_FOUND`）。#153 的说明是：`agentPresets` 可能晚于插件注册，「`/compact` 依赖它」。0.5.6 的 `session-manager.js:820-821` 在拿不到 preset 内 compaction 时还会回退 `globalService('compaction')`——该全局服务是否总在，取决于宿主组合；本审计未实测 `/compact`。
- `lib/gateway/bootstrap.js:92` 在启动时 `ctx.get('tools')`；`lib/media/send-file-tool.js:42`、`lib/media/vision-tool.js:226-232` 是启动时一次性获取；0.3.0-rc.2 上 #159 作者实测为工具未注册（见 §2.2）。

**判断**：在 **0.3.0-rc.3**（与 rc.1 同属 0.3.0 系列、已移除 `./fork`、且包清单中无 `dsh-agent-presets`），0.5.6 的 `/model` 走不到 fork 的路径是**确定成立的**；工具注册失败是否必然发生取决于加载时序，但 #159 证明该问题在 0.3.0-rc.2 上已实际出现，rc.3 并未包含修复。**0.5.6 + 0.3.0-rc.3 的组合应视为「可装但带已知降级」。**

### 2.4 仍然对得上的 0.3.0-rc.3 接口（静态核对）

这些是让 0.5.6 仍大概率能加载、基本收发的大前提（已逐项在 DSH 源码里核对）；只能说「存在、签名匹配」，**不等于端到端验证**：

| 0.5.6 依赖的接口 | 0.3.0-rc.3 的情况 |
|---|---|
| `ctx.connection.fetch.register({path, methods, requestBody, fetch})`（`lib/rpc-carrier.js`） | `dsh-client-connection/src/rpc-host.ts:109-114,170-187` 仍提供；exact route 仅 owner 可访问；客户端 `connection.rpc.call(channel, endpoint, payload, signal)` 形态一致（`src/client/rpc.ts:34-67`） |
| `ctx.on('session/event', (session,event), {global:true})` | 事件与签名仍在（`dsh-session/src/index.ts`）；`Session.header.id`、`session.snapshotEvents()` 仍存在 |
| `ctx.on('agent/assistant-stream', payload)`；`payload = {agent, frame}` | 事件仍在（`dsh-agent/src/runtime-types.ts:400`），`parseStreamFrame` 按 `{agent, frame}` 解析，匹配 |
| `approval/request`、`user-questions/request` waterfall；`{global:true, prepend:true}` | 仍在（`dsh-user-approval/src/types.ts:78-92`；`dsh-user-questions/src/types.ts:170-184`）；Cordis 4.2.1 的 `EventOptions` 仍有 `prepend`/`global`；outcome 枚举仍为 `allowed-once/rejected/cancelled/unavailable`；答案仍是 `{answers:[{id,selected,custom?}]}` |
| `agents.create({sessionId, meta:{cwd,isSeeded,parentSession,agentPreset}, inheritedEventCount, seed, agentOptions, setup})` / `agents.resume({resumeSessionId, agentOptions, setup})` | `dsh-agent/src/index.ts:67-156` 的这些字段仍在（另新增 `parentSource` 等可选字段）；`AgentSetup(agentCtx, agent)` 和 `setup` 仍存在 |
| `agentPresets.list()/resolve(id)/mount(ctx,id)/serviceFor(agent,name)`；`presets.select(agent,id)` | `dsh-agent-preset-registry/src/index.ts` 仍有：`list` 219、`resolve` 247、`mount` 324、`serviceFor` 376、`select` 404；默认 preset = `selectedDefault ?? default`（L97-108） |
| `sessionPersistence.stat()`、`workspaceRegistry.create()/attachSession()`、`agentDefaultModel.currentSelection()` | 0.3.0-rc.3 中均有（`dsh-session-persistence`、`dsh-workspace`、`dsh-agent-default-model`） |
| `@deepseek-ai/dsh-llm` 的 `createUserMessage`、`BlockAssembler`；`llm.stream({provider,model,messages,maxTokens,signal})`；`attachments.saveImage(...)`；`tools.register(def)` | 均仍在（`dsh-llm/src/index.ts:53-56`、`assembler.ts`、`dsh-attachment/src/index.ts:186`、`dsh-tools/src/index.ts:168`）；`BlockAssembler.finish` 仍含 `{kind:'error' 或 'aborted', failure}`（`types.ts:167-168`） |
| 客户端插槽：`settings.section`、`settings.section.icon`、`sidebar.right.pane.tab`、`main`、`plugins.detail.actions`、`sidebar.panellist`；`sidebarRightTabs`；`@deepseek-ai/dsh-client-ui-primitives` 的 `Button`；`dsh.client.platform: "web"` | 这些名称在 0.3.0-rc.3 的 client UI 包中仍可见；`dsh-client-modules` 仍解析 `dsh.client.platform`；`Button` 仍在 `dsh-client-ui-primitives`（`variant: outline`、`size: sm` 仍在） |

**未能确认的接口细节**：`plugins.detail.actions` 的 `subject` 形状（`subject.kind` / `pkg.name` / `row.moduleName`）0.5.6 客户端按旧形状判断；0.3.0 源码中该 slot 仍存在，但是否每个字段一致未深入验证。React 18→19 的客户端兼容仅在 #153 被调整过 devDeps（类型），0.5.6 实际 bundle 没做该调整。

### 2.5 第三方验证矩阵（仅作旁证）

- 【三方】dsh.so 的社区注册表页：https://www.dsh.so/zh/artifact/dsh-qqbot （访问 2026-12-22）显示：0.5.6 在 **0.3.0-rc.4 → L5 运行验证通过**、**0.3.0-rc.2 → L5 失败**、**0.3.0-rc.1 → L5 通过**；**0.3.0-rc.3 没在矩阵里**；页面的证据区为空，未给出失败原因。
- 【一手】DSH 发布记录：0.3.0-rc.1 12-12、rc.3 12-16、**rc.4 12-17 已发布**（rc.4 的 release note 只有「Bash 工具支持省略 description」这一项）；当前机器是 rc.3。**截至 12-22，DSH 最新是 0.3.0-rc.4**。
- 【判断】dsh.so 的「通过/失败」是非官方自动化/L5 冒烟结果，且 rc.2 失败、rc.1 通过、rc.4 通过并不单调；只能说明「简单启动链路或许能过」，不能推翻 §2.2/§2.3 的代码级缺陷。**rc.3 不存在任何一方的一手或三方验证结论。**

### 2.6 版本选择（判断）

1. **不要**把 npm `0.5.6` 当作在 DSH 0.3.0-rc.3 上的「已完成验收」版本。
2. **若现在就要在 rc.3 上试**：用 main 的 `0f84f1f5`（含 #153/#159）在**独立测试 profile** 里验证；它的 0.3.0 声明只到 rc.1、未在 rc.3 上验过，别把它当成已验证。
3. **若必须使用正式 npm 版本**：目前没有「正式发布 + 官方声明 0.3.0 兼容 + rc.3 无已知硬伤」三者同时满足的版本；等上游发下一版（届时确认包含 #153/#159）更稳。
4. 若只是演示「QQ inbound → deepseek 账号 → QQ 回复」：0.5.6 可能能跑；但不要演示 `/model` 热切、文件发送、图片理解这些会被上述缺陷打中的能力。
5. 你机器上的 DSH 是 rc.3（不是最新 rc.4）；如果只为一个 QQ 插件去升 DSH，先评估其他插件与 profile 的兼容（不在本任务范围）。

---

## 3. 配置项全表（以 0.5.6 的 ConfigSchema 为准）

`lib/config.js` 的默认值（不是 README 的表格）。**注**：README 写 `provider` 默认 `deepseek-official`、`model` 默认 `deepseek-chat`；但 `ConfigSchema` 对两者没有 default，且 bundle patch 的注释写明「provider/model 留空：从宿主默认模型路由继承」——**以代码为准**。

### 3.1 凭据与模型 / 工作目录

| 配置 | 默认 | 说明 |
|---|---|---|
| `appId` / `appSecret` | `''` | 也可用环境变量 `QQBOT_APPID` / `QQBOT_SECRET`。`resolveEnv` 的规则：配置值若为空、`__FROM_ENV__` 或以 `process.env` 开头，就读环境变量（`lib/shared/utils.js:162-167`）。**只填一个时不算完整凭据。** |
| `provider` / `model` | 无 default（未设） | 两者都显式设置才作为该插件的默认 route（创建与恢复）；只设一个时对默认路由无效。留空 → 继承 host 默认链（见 §4）。 |
| `preset` | 无 default | 指定 agent preset id；留空时 `presets.resolve(undefined)` 用 `selectedDefault ?? default`（本机 profile 的 `selectedDefault` 是 `ptc`，见 §6）。 |
| `cwd` | `~/.dsh-qqbot/workspace`（`resolveAgentCwd`） | Agent 工作目录；支持 `~` / `~/` 展开；不能在设置页用相对路径代替 `~` 语义。 |

### 3.2 会话 / 消息行为

| 配置 | 默认 | 说明 |
|---|---|---|
| `requireMention` | `true` | 群聊必须 @bot 才触发。关闭后每条群消息（在 access 允许时）都会触发。 |
| `groupPrompt` / `directPrompt` | 无 | 群/私聊附加 system prompt（0.5.6 起按会话场景保存，恢复会话后仍生效）。 |
| `textChunkLimit` | `4500` | 单条回复切分上限（QQ 消息约 5000 字符限制）。 |
| `streaming` | `true` | 流式输出；**群聊始终不启用**；且只有 c2c 被动回复且有 msgId 时会流式（`lib/transport/outbound.js:134-140`）。 |
| `messageHandlingMode` | `queue` | `queue`（排队）/`interrupt`（插话，任务中消息 `steer` 到当前任务）；切换需保存并重载插件，会中断进行中的任务。 |
| `maxQueue` | `20` | queue 模式忙时缓冲合并上限。 |
| `processingTimeoutMs` | `1800000` | 处理超时（30 分钟）；`<=0` 不超时。 |
| `sessionIdleTimeout` | `1800000` | 会话闲置回收（30 分钟）；`<=0` 不回收。**main 上 #156 已改为默认不回收，0.5.6 还是 30 分钟。** |
| `askTimeoutMs` | `300000` | 插件自己等待 `ask_user_question` 回答的超时（5 分钟）；与宿主 120s 的计时不是一回事（#153 才加宿主超时通知）。 |
| `historyLimit` | `10` | 群聊历史缓冲条数。**在 @ 门控之前记录，记未 @ 的消息（recordOnSkip）**，所以被 @ 时模型能看到前文；处理后清空。 |
| `showToolResults` | `false` | 是否展示工具成功结果；错误始终展示。 |
| `debug` | `false` | 调试日志（debug 会打印收到的消息 JSON 片段）。 |

### 3.3 访问控制（0.5.6 **实际代码**）

| 配置 | 默认 | 说明 |
|---|---|---|
| `access.c2cMode` | **`open`** | `open` / `allowlist` / `disabled`；私聊按 **sender OpenID** 判定。 |
| `access.c2cAllow` | `[]` | 私聊白名单（user openid）。allowlist 且空名单 = 拒绝所有人。 |
| `access.groupMode` | **`open`** | 群聊按 **group openid** 判定。 |
| `access.groupAllow` | `[]` | 群白名单（group openid）。 |
| `access.commandMode` | **`open`** | 斜杠命令模式；按发送者 openid 独立校验（命令白名单存在 member store 的 owners 里，与 c2c/group 名单分开）。 |

- **与 CHANGELOG 0.5.4 的冲突**：CHANGELOG 5.4 写「访问控制默认收紧：私聊默认白名单且留空拒绝所有人」，但 0.5.5 与 0.5.6 的 `lib/config.js` 都写 `.default('open')`（我下载 0.5.5 对照过），README 5.6 的表格也写默认 `open`。**请以 0.5.6 代码与 README 为准：默认开放。** 【判断】这可能是 CHANGELOG 未随实现更新；无论如何**不能依赖「默认已收紧」**。
- **扫码绑定会改 c2c**：`lib/setup/persist.js:244-253, 282-294` → 若扫码结果带 `userOpenid`，写入 `access.c2cMode: allowlist` 且 `c2cAllow: [userOpenid]`（重绑会换人）；`groupMode/groupAllow` **不动**，扫码后 group 仍是默认 open。**手工填凭据或 env 配 credentials 不会改 access** → c2c/group 仍都是 open。
- 三类名单的添加方式（README）：配对码、手动按 OpenID、导出/复制；**OpenID 不是 QQ 号或群号**。配对码 10 分钟 TTL、6 位、可连续加多人；群码须在对应群 @bot 发送、私聊码须私聊发送；若该 scope 的 access 为 `disabled` 则不能认领；撤销后旧码不能把人加回。群配对码同样要过 mention 门控（`lib/gateway/middleware-setup.js:16-38`）。
- `access` 更新走 `config.accessRevision`（GET 返回 revision，PUT 带 revision 防覆盖）——设置页会处理，手工编辑不涉及。
- 名单/模式变更的接口：`/api/dsh-qqbot/account` 等，宿主认证后访问（0.5.6 起走 Connection 共享通道，不再裸 HTTP）。
- **命令默认放开**：`commandMode` 默认 `open` 意味着所有获准接入的发送者都可以 `/model`、`/preset`、`/new`、`/compact`。如果开放了群，建议把 `commandMode` 设为 `allowlist` 并配置 owners（`owner` 名单是单独的），或 `disabled`。

### 3.4 富媒体、视觉、附件、主动推送

| 配置 | 默认 | 说明 |
|---|---|---|
| `media.enabled` | `true` | 图片/视频/文件下载 + 工具分析 |
| `media.maxMB` | `200` | 下载大小上限 |
| `media.ttlHours` | `24` | 媒体存活；0 永不过期（media cleaner 会清） |
| `vision.enabled` | `false` | 启用 `qqbot_describe_image` 工具（sidecar 调用宿主 llm+attachments，不是把图片 block 注入主对话） |
| `vision.provider` / `vision.model` | `''` | 视觉模型，需与 DSH 注册的 provider/model 一致（示例中是 `llm-pi-ai` 的 `hunyuan`）。 |
| `vision.defaultPrompt` | `Describe this image in detail.` | 未显式传 prompt 时使用 |
| `vision.maxBytes` / `maxTokens` / `timeoutMs` | `10MB` / `1024` / `120000` | |
| `sendFile.restrictPaths` | `true` | 仅允许 media + cwd + extraRoots（按 realpath 判定）；关掉 = 任意路径 |
| `sendFile.extraRoots` | `[]` | 额外允许发送的根目录（`~` 展开） |
| `sendFile.sendPresentedFiles` | `true` | 把 `present` 声明的交付文件在轮末发到当前 QQ 会话 |
| `sendFile.maxFiles` | `4` | 单轮最多投递文件数 |
| `proactiveDelivery.externalTurns` | `c2c` | 非 QQ 输入（桌面续聊 QQ 会话等）的回合推不推回 QQ：`off`/`c2c`/`all`；**定时任务等服务回合始终主动推送**。需要 QQ 开放平台开启主动消息，否则发送失败。 |

### 3.5 环境变量（README 未全写，来自源码）

| 变量 | 作用 |
|---|---|
| `QQBOT_APPID` / `QQBOT_SECRET` | 凭证（bundle patch 的 `__FROM_ENV__` 会走它们） |
| `QQBOT_DATA_DIR` | 插件数据根；**必须是绝对路径**（否则 import 时抛错）；默认 `~/.dsh-qqbot`。可隔离多个实例。 |
| `QQBOT_BIND_OPEN_BROWSER=1` | 非桌面环境额外拉起系统浏览器扫码页（降级通道） |
| `QQBOT_BASE_URL` / `QQBOT_TOKEN_BASE_URL` | 覆盖 QQ API 基址（默认都是 `https://api.bot.qq.com`；`bootstrap.js:66-67`） |
| `DSH_HOME` | 部分路径（symlink 定位 profile、settings.yaml 读取）读取它；默认 `~/.dsh`（`utils.js:75`、`vision-tool.js:123-128`） |

### 3.6 bundle 自带 patch 的默认 config（`cordis.patch.yml`）

安装后自动插入 `id: im-qqbot`，config 只设置：`appId: __FROM_ENV__`、`appSecret: __FROM_ENV__`、`requireMention: true`、`textChunkLimit: 4500`、`sessionIdleTimeout: 1800000`、`maxQueue: 20`、`processingTimeoutMs: 1800000`、`historyLimit: 10`、`debug: false`。**没有设置 access、provider、model、preset、cwd** → 这些走默认（access 全 open、继承 host 默认模型、默认 preset）。

---

## 4. 模型与认证：到底用 DSH 已登录账号，还是 API key？

### 4.1 规则（0.5.6 源码）

`lib/model/model-resolver.js`：

1. 每 peer 的 `/model` 覆盖（`model-prefs.json`）优先。
2. 然后 `config.provider && config.model` 显式值。
3. 然后 **`~/.dsh/settings.yaml`** 的 `agent-default-model.provider/model`（只读；注意它是 `homedir()/.dsh/settings.yaml`，不是 `$DSH_HOME` 变量）。
4. 然后 `ctx.get('agentDefaultModel').currentSelection()`（DSH 0.3.0 的 `dsh-agent-default-model` 服务，`currentSelection()` 存在）。
5. 最后硬编码兜底：`deepseek-official` / **`deepseek-v4-flash`**（`model-resolver.js:117`）。

**该兜底 model id 在 DSH 0.3.0-rc.3 的内置目录里不存在**：`dsh-llm-deepseek/src/models.ts` 只有 `deepseek-flash`（DeepSeek-V4.1-Flash）与 `deepseek-v4-pro`（DeepSeek-V4-Pro）。如果前 4 层都取不到，会落到这个旧 id。**判断：该兜底可能失败（或按 adapter 行为）且它是旧值；不要依赖它。**

### 4.2 本机 profile 的实际情况

- `$DSH_HOME/profiles/desktop/cordis.patch.yml` 的 `agent-default-model` 项（只读查看）：`provider: deepseek-account`、`model: deepseek-flash`、`reasoningEffort: max`。
- 该 `agent-default-model` 项存在，故 `ctx.agentDefaultModel.currentSelection()` 会返回上述 route。`~/.dsh/settings.yaml` **不存在**（已检查），所以 settings.yaml 这一层为空。
- **因此：如果按 bundle 默认（provider/model 留空）在此 profile 运行插件，它继承 `deepseek-account/deepseek-flash` → 使用 DSH 已登录的 DeepSeek 账号，而不是 API key。**
- DSH 的两种 DeepSeek 路由（`dsh-llm-deepseek-account` / `dsh-llm-deepseek-api-key` README）：`deepseek-account` 只用账号登录凭证（`x-dsh-auth-token`），**永远不会回退到 API key**；`deepseek-official` 是 API key 路线（`x-api-key`，默认 env `DEEPSEEK_API_KEY`）。不要把两者混为一谈。
- **插件本身从不读取 `DEEPSEEK_API_KEY`、`apiKey`、`ctx.deepseekAuth`**（grep 0.5.6 lib 仅命中注释/硬编码的 provider 名）。它只通过 `ctx.agents` / `ctx.llm` 让 DSH 自己发请求。**判断：想改用 API key，正确做法是改 DSH 的模型路由（Models 设置/默认模型），或给插件显式 `provider: deepseek-official` + `model: deepseek-flash`；不需要也不应该把 API key 填进插件配置。**
- 注意 README 的示例 `cordis.yml` 用 `provider: deepseek`、`model: deepseek-chat` + `DEEPSEEK_API_KEY`，这是旧示例/独立组合，**与 0.3.0 当前路由 id（`deepseek-official` / `deepseek-account`）和当前模型目录（`deepseek-flash` / `deepseek-v4-pro`）不匹配**，不要照抄。
- `/model` 与 `/preset`：命令默认 open；`/model` 切模型在 0.5.6+0.3.0 有 §2.3 的 fork 问题。若等 #153/#157 的新版，会「原地切换 + reasoning effort」。本机当前 profile 的 `agent-default-model` 有 `reasoningEffort: max`，0.5.6 没有 reasoning effort 支持（#157 后才加）。

---

## 5. 扫码绑定流程与网络要求

### 5.1 流程（0.5.6 → connector 1.2.0）

1. 插件启动时 `appId/appSecret` 为空（或 `__FROM_ENV__` 且 env 为空）→ `apply()` 里调用 `ensureCredentials()`。**它不 await 扫码结果**（避免阻塞 Host ready），同步阶段注册绑定 RPC 与呈现。此时插件是「未绑定」状态。
2. `@tencent-connect/qqbot-connector@1.2.0` 的 `startQrConnect()`：POST `https://q.qq.com/lite/create_bind_task`（随机 32 字节 key）→ 拿到 taskId；二维码 URL 为  
   `https://q.qq.com/qqbot/openclaw/connect.html?task_id=<taskId>&source=dsh-qqbot&_wv=2`；  
   每 2 秒 POST `https://q.qq.com/lite/poll_bind_result`；二维码过期自动刷新；用户用手机 QQ 扫码；成功后得到 `appId`、`appSecret`（用 create_bind_task 返回的 key 做 AES-256-GCM 解密）、`userOpenid`。
3. 呈现：**Desktop** 无可见终端，不打印终端二维码，走端内页面（设置 →「QQ 机器人」/ Start 页「QQ 机器人绑定」/ 侧栏绑定页）；**非 Desktop**（CLI / web）会打印终端二维码并输出可点击链接；`QQBOT_BIND_OPEN_BROWSER=1` 时额外打开浏览器扫码页。0.5.6 起「不再自动弹出绑定页」，未打开页面时不轮询状态。设置页与绑定页要求已登录（本机部署不受影响）。
4. 成功后：`persistCredentialsToProfile()` 把 `appId`、`appSecret` 写入该 profile 的 `cordis.patch.yml`；若带 `userOpenid`，同时写 `access: {c2cMode: allowlist, c2cAllow: [userOpenid]}`（**group 不动**）。随后写文件触发 HMR 重载，新 fiber 以新凭据启动网关。
5. 失败/无法定位 profile：给出环境变量/手填 YAML 指引，不自动落盘。
6. 手动路径：桌面设置页可手动填 AppID/AppSecret；或环境变量 `QQBOT_APPID`/`QQBOT_SECRET`（不走扫码，不写 access）。

### 5.2 网络

- **没有公网入站依赖**：`bootstrap.js:62-70` `new QQBot({transport:'websocket', baseUrl: 'https://api.bot.qq.com', tokenBaseUrl: 'https://api.bot.qq.com', ...})`；由 SDK 取 `/gateway` 并连接返回的 WSS。没有 HTTPS 回调、没有 webhook server、没有监听端口。
- 需要能**出站**访问：`q.qq.com`（HTTPS，绑定）、`api.bot.qq.com`（HTTPS 取 token / gateway URL / 发消息 / 上传媒体）、以及 `/gateway` 返回的 WebSocket 地址（通常是 wss）。`QQBOT_BASE_URL`/`QQBOT_TOKEN_BASE_URL` 可覆盖两个 base。
- **判断**：只需要安装 DSH 的这台机器能出网（及可能配置的代理），不需要公网 IP、域名、备案、内网穿透。若企业网络限制，需先测 `curl https://q.qq.com` 与 `https://api.bot.qq.com`，以及 WSS 连通性。
- QQ 开放平台对「个人/企业主体、创建机器人、加群、沙箱、审核、收费/额度」等平台门槛**不在本包源码里**，另见平台调研（task-1）与平台官方页面；本审计不对此背书。
- 文档中「需要 QQ 平台开启主动消息」：`proactiveDelivery` 与定时任务的服务回合会主动发；未在 QQ 平台开启主动消息时发送会失败（README 0.5.6「需在 QQ 开放平台打开主动消息」）。
- 扫码用的 `source` 是 `dsh-qqbot`；connector README 还说默认扫码页显示「第三方机器人」，可通过商务合作邮件定制展示名；本审计未验证实际显示文案。

---

## 6. 访问控制、权限与提示词注入风险

1. **入口访问控制不等于工具权限**：`access` 只决定「谁能和 bot 说话」。被允许进入的群成员一旦让 agent 开始跑，agent 就可使用它 preset 里的工具。issue #111（open，11-03）已明确列出这个风险：`groupMode: allowlist` 下，白名单群成员说一句「看看你上级目录有什么」即可让 agent 读本机文件并贴到群里；**白名单并不限制 bot 能读什么**。
2. **本机默认 preset = `ptc`，不是 chat**：0.3.0 的 `agent-preset-registry` 默认值来自 `selectedDefault ?? default`；本机 profile 的 `agent-preset-registry` 配置是 `default: standard`、`selectedDefault: ptc`。插件不设 `preset` 时，QQ 会话就落在这个 `ptc` 上。`dsh-web-app/presets/ptc.patch.yml` 包含：`tool-pwsh`（Windows）/ `tool-bash`、`tool-fs`、`tool-fs-search`、`tool-jobs`、`tool-schedule`、`tool-skill`、`tool-goal`、`planning`、`compaction`、`delegation`（subagent）、`tool-ask-user`、`tool-todo` 等（≈完整编码 agent 能力）。**判断：默认配置下，群友能驱动一个能读写本机文件、执行 PowerShell 的 agent；风险高于一般聊天机器人。**
3. **缓解**：给插件设置 `preset: chat`（0.3.0 的 `chat.patch.yml` 只允许 `web_search`/`web_fetch` 工具，不含 bash/fs）或 `minimal`（自评：需要验证你的 DSH 里存在该 preset）。同时设 `groupMode: allowlist`、`groupAllow` 仅可信群；`commandMode: allowlist` 或 `disabled`；把 `cwd` 指到专门的 `~/.dsh-qqbot/workspace`（默认如此）；保持 `sendFile.restrictPaths: true`；不要随意加 `extraRoots`。
4. **审批（approval）**：插件通过 `approval/request` waterfall 把宿主审批变成 QQ 的「允许/拒绝」按钮。它不改变宿主的 permission preset/sandbox；实际是否弹审批、工具是否被拦取决于 DSH 本身。`lib/features/approval-channel.js:117-121` 的点击者校验只判断 `c2cMode === 'allowlist'` 且 `c2cAllow` 包含点击者——**并未按 `groupAllow` 或当前 `access` 动态判断**；群聊场景下这个按钮授权语义请单独验收（0.5.6 代码事实，不是推断）。
5. **issue #59（open）**：README 的示例 `cordis.yml` 在 Windows 把 approval policy 写死 `never`、且没有挂 sandbox，四档权限形同虚设；默认还启用 `tool-bash`/`tool-fs`/`tool-web`。**不要照抄示例配置**；以你当前 DSH 的 permission preset + sandbox 配置为准。
6. **历史缓冲**：`historyBuffer` 在 mention 门控之前 `recordOnSkip: true`，群里未 @bot 的消息也会进缓冲（`historyLimit`，默认 10）；当有人 @bot 时这些前文会进 prompt。若群内容敏感，需知晓；history 会在处理后清空。
7. **prompt injection**：任何群成员的文本都会成为 agent 指令；没有面向群成员的隔离。结合默认 ptc 工具集，属于显著风险（#111）。用 chat preset + 群白名单 + 不让 bot 进入不可信群。
8. **主动消息**：`proactiveDelivery.externalTurns` 默认 `c2c`（桌面续聊会推到 QQ 私聊）；定时任务等永远推送，可能把非 QQ 发起的内容发到群里（若 `externalTurns: all`）。不希望在群里出现时设为 `off` 或 `c2c`。
9. **数据/日志**：`lib/transport/inbound.js:42` 的 `logger.info` 会记录用户正文的前 200 字符（`Processing: ... body="..."`）；`debug` 下还会记录收到的消息 JSON 前 500 字符。日志可能被 DSH 采集，群聊内容可能留在日志里。须知悉隐私影响。

---

## 7. 数据目录与落盘

`lib/shared/dirs.js`：`PLUGIN_HOME = QQBOT_DATA_DIR（绝对路径）?? homedir()/.dsh-qqbot`（模块加载时确定）。

| 路径 | 内容 |
|---|---|
| `~/.dsh-qqbot/workspace` | 默认 Agent cwd（`cwd` 可覆盖）；插件 `mkdir -p`；sendFile 白名单的根之一 |
| `~/.dsh-qqbot/media` | 下载的图片/视频/文件；按 `media.ttlHours` 清理（默认 24h） |
| `~/.dsh-qqbot/model-prefs.json` | per-peer 模型 / preset 偏好 + sessionKey→sessionId 映射（会话跨重启恢复）；多实例共享、原子写 |
| `~/.dsh-qqbot/members-<sha256(appId)>.json` | 命令 owners、成员昵称/场景缓存 |
| `~/.dsh-qqbot/pairing-<sha256(appId)>.json` | 配对码状态（10 分钟 TTL） |
| `<profile>/cordis.patch.yml` | `im-qqbot` 条目：appId、appSecret（扫码/手动保存）、access（扫码时 c2c allowlist）、其它设置。**AppSecret 明文**；`persist.js` 用 open(...,0600)+fchmod 0600 尝试限制权限（Windows 上文件 ACL 语义不同）；DSH 的 profile 目录本身也是用户目录。 |
| DSH 会话存储 | QQ 每个 peer 一个独立 session，通过 `ctx.agents.create/resume` 写 DSH 的 session persistence（`$DSH_HOME/sessions` 目录由 DSH 管；不在插件数据目录）。 |
| 模型/设置 | 只读 `~/.dsh/settings.yaml`；`ensureVisionInputModal` 在启用 vision 且能读到时**原地补写** `settings.yaml` 的 `llm-pi-ai` 模型 `input`（保留注释/原子写，0.5.5 修过）——这是一个写宿主设置文件的行为（只在 vision 启用时）。 |
| QQ 配置页 RPC | `/api/dsh-qqbot/bind`、`/api/dsh-qqbot/config`、`/api/dsh-qqbot/account`（POST；走宿主 Connection 认证与来源围栏；返回值不回传 appSecret） |

**判断**：默认数据目录与 DSH 主工作区隔离（好）；但 AppSecret 在 profile patch 明文是资产面；若多 profile/多 bot 共用机器，用 `QQBOT_DATA_DIR` 隔离数据根，但 profile patch 仍各存各的 secret。开启 vision 会写 `$DSH_HOME/settings.yaml`（本机当前无此文件 → 0.3.0 的 settings 可能在别的结构里，**未验证**；如要 vision，设置页的「视觉理解」在 0.3.0 是否可用需要实测）。

---

## 8. GitHub 已知问题（截至 2026-12-22，open）

| # | 标题（截断）/ 日期 | 影响 / 备注 |
|---|---|---|
| [#149](https://github.com/tencent-connect/dsh-qqbot/issues/149) | v0.5.6 在 HARNESS 中偶尔会出现会话丢失 | 12-09；open；用户报「用着用着对话没了 / 输入框禁用，QQ 发条消息又出现」；0.5.6 相关，未修（截至 12-22） |
| [#142](https://github.com/tencent-connect/dsh-qqbot/issues/142) | 同一轮 assistant 文本可能被发两次（缺轮内去重） | 12-02；open；0.5.5 c2c 流式下出现；对应修复 PR #155 仍 open |
| [#111](https://github.com/tencent-connect/dsh-qqbot/issues/111) | access allowlist 只控「谁能说话」，控不住 bot 能读什么 | 11-03；open；prompt injection / 本机文件外泄风险（见 §6） |
| [#59](https://github.com/tencent-connect/dsh-qqbot/issues/59) | 示例配置在 Windows 关闭审批且未挂 sandbox，四档权限形同虚设 | 10-24；open；不要照抄 cordis.yml |
| [#90](https://github.com/tencent-connect/dsh-qqbot/issues/90) | TIM 客户端显示「暂不支持该消息类型」 | 10-29；open；出站统一 markdown，TIM 无解 |
| [#140](https://github.com/tencent-connect/dsh-qqbot/issues/140) | 转发 13 条群聊消息到私聊 → 会话显示 26 条重复 | 11-24；open |
| [#136](https://github.com/tencent-connect/dsh-qqbot/issues/136) | 设置面板无法配置工作目录；补充提示词在 section 白名单型 preset 下失效 | 11-20；open（0.5.6 前报告；#143 改过 cwd，是否已修未逐条验证） |
| [#82](https://github.com/tencent-connect/dsh-qqbot/issues/82) | 消息正文与群历史丢弃发送时间戳 | 10-29；open |
| [#70](https://github.com/tencent-connect/dsh-qqbot/issues/70) | 支持把 QQ 图片作为 image block 注入主对话 | 10-28；open；现状是文本路径 + sidecar `qqbot_describe_image` |
| [#24](https://github.com/tencent-connect/dsh-qqbot/issues/24) | 希望暴露 inbound middleware / hook | 08-23；open |

（GitHub Search 按 `is:issue is:open` 查询为 12 条，本表未列 #106 / #91 等；open PR 有 #155 / #160 / #161 / #152 / #145 等。以上不代表全部。）

其他来自 CHANGELOG 0.5.6 的行为提示：`commandMode` 默认放开（见 §3.3）；「不再自动弹出绑定页」；「宿主 0.2.0-rc.2 是下限」；「主动消息需在平台开启」。

---

## 9. 安装前检查清单（若仍决定在 0.3.0-rc.3 上试）

**先决条件与版本**
- [ ] 先决定：是否愿意用**未发版的 main `0f84f1f5`** 在隔离 profile 中试；若必须用 npm 发布物，明确接受 0.5.6 的 §2.2 缺陷（不要对外宣称完全可用）。
- [ ] 备份 `$DSH_HOME/profiles/<profile>/cordis.patch.yml`；使用**单独的 qqbot profile**（不要动 desktop profile；本机现有 desktop 的配置、会话、明文凭据都别混用）。
- [ ] 安装前确认 DSH 版本（当前 0.3.0-rc.3；上游 0.3.0-rc.4 已发 12-17，仅 Bash 参数变更）。确认 Node ≥20.3（本机 node v24.16.0；qqbot-nodejs 要求 Node ≥20）。
- [ ] **不要**执行 README 的示例 `cordis.yml` / `--patch` 配置（`provider: deepseek` / `model: deepseek-chat` 已过时；Windows 审批 policy 写死 `never`）。
- [ ] 确认安装后 patch 只多出 `im-qqbot` 条目；不要覆盖其他 profile 条目。

**安全默认（装好后立即做）**
- [ ] 显式设置 `preset: chat`（或你验证过的低权限 preset）——默认会继承 `selectedDefault=ptc`，包含 pwsh/fs 等。
- [ ] 显式设 `access.groupMode: allowlist` + `groupAllow`（群 OpenID）；`access.c2cMode: allowlist` + `c2cAllow`；`access.commandMode: allowlist`（并配置 owners）或 `disabled`。
- [ ] 用配对码/OpenID 添加白名单（勿把 QQ 号当 OpenID）；核对「扫码绑定只把 c2c 切 allowlist，group 仍 open」。
- [ ] 保持 `cwd` 默认的 `~/.dsh-qqbot/workspace`；`sendFile.restrictPaths: true`；不要加不必要 `extraRoots`；不启用 `vision` 除非真的需要并已验证。
- [ ] 想清楚 `proactiveDelivery.externalTurns`（默认 `c2c`）与「定时任务始终主动推送」；确认 QQ 平台的主动消息能力。
- [ ] 如果使用 approval：确认 DSH 的 permission preset / sandbox 已生效，不要依赖示例里的 `never` policy；测试群内审批按钮的授权（0.5.6 只看 c2c 白名单）。

**模型与网络**
- [ ] 明确用账号还是 API key：本机默认 `deepseek-account/deepseek-flash`（已登录账号）。要 API key：在 DSH 模型设置/默认模型改为 `deepseek-official` + `deepseek-flash`（或在该插件配置 `provider: deepseek-official`、`model: deepseek-flash`），不要填 `deepseek-chat` 等旧 id，不要把 API key 填进插件。
- [ ] 不必开公网；但要能出站访问 `q.qq.com`、`api.bot.qq.com` 与 WebSocket；如公司网络有代理，先测通。
- [ ] 准备手机 QQ；Desktop 从设置页/Start 页扫码；纯 CLI 用终端二维码（可 `QQBOT_BIND_OPEN_BROWSER=1`）。扫码页会显示为 dsh-qqbot 来源（connector 的 source 参数）。
- [ ] 检查 `~/.dsh-qqbot` 与 profile patch 的权限/备份；确认 AppSecret 存于 profile patch 明文的接受度；了解 connector 的 UNLICENSED 许可。

**验收（按默认先验核心）**
- [ ] 绑定前：插件无凭据时能正常启动（不阻塞 Host），设置页能打开绑定。
- [ ] 绑定：扫码成功 → `cordis.patch.yml` 出现 `im-qqbot` 的 appId/appSecret → HMR 重载后连接状态在线（0.5.6 设置页状态点）。
- [ ] 私聊：发一条消息 → 收到回复；`/bot-version`、`/bot-status`、`/bot-help`。
- [ ] 群聊：@bot 触发；验证非 @ 不触发；验证白名单外被拒；验证 history 是否携带未 @ 内容。
- [ ] 不要用 `/model` 判断可用性（0.5.6 可能丢上下文）；若要测，先确认会话可丢弃。`/compact`、文件发送、图片理解按 §2.2 预期可能失败。
- [ ] 卸载/回退：保留备份；移除 profile 依赖/条目后重启；确认 HMR 不会残留旧凭据。

---

## 10. 证据索引（全部 2026-12-22 访问）

**一手（npm / GitHub / DSH 源码与发布）**

- npm：https://www.npmjs.com/package/@tencent-connect/dsh-qqbot/v/0.5.6 ；registry https://registry.npmjs.org/@tencent-connect/dsh-qqbot
- 仓库：https://github.com/tencent-connect/dsh-qqbot ；release https://github.com/tencent-connect/dsh-qqbot/releases/tag/0.5.6
- PR #153：https://github.com/tencent-connect/dsh-qqbot/pull/153 （DSH 0.3.0 适配，12-14 合并）
- PR #159：https://github.com/tencent-connect/dsh-qqbot/pull/159 （工具注册等待，12-16 合并）
- PR #154 / #157 / #158 / #156：https://github.com/tencent-connect/dsh-qqbot/pull/154 等；commit 列表 https://github.com/tencent-connect/dsh-qqbot/commits/main
- Issues：#111 / #149 / #142 / #59 / #90 / #140 / #136；见 §8 链接
- DSH releases：https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.1 、…/dsh-v0.3.0-rc.3 、…/dsh-v0.3.0-rc.4
- npm：https://www.npmjs.com/package/@tencent-connect/qqbot-connector/v/1.2.0 ；https://www.npmjs.com/package/@tencent-connect/qqbot-nodejs/v/1.1.0
- 本机 DSH 0.3.0-rc.3 源码（只读）：`D:/DSH/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-app-boot/src/plugin-compatibility.ts`、`dsh-session/package.json`、`dsh-client-connection/src/rpc-host.ts`、`dsh-agent-preset-registry/src/index.ts`、`dsh-web-app/presets/{ptc,chat,standard}.patch.yml`、`dsh-llm-deepseek/src/models.ts`。
- 本机 profile（只读）：`C:/Users/ASUS/.dsh/profiles/desktop/cordis.patch.yml`（`agent-default-model` → `deepseek-account/deepseek-flash`；`agent-preset-registry` → `default: standard`、`selectedDefault: ptc`）。

**三方（只作旁证）**

- dsh.so 社区注册表：https://www.dsh.so/zh/artifact/dsh-qqbot （0.5.6 × rc.4 / rc.2 / rc.1 的 L5 矩阵；**独立社区，不代表官方**）
- dshfind 列表：https://dshfind.com/zh/plugins/tencent-connect/dsh-qqbot （安装命令/README 摘要）

**只读探测**

- `research/dsh-qqbot/_audit/compat_check.mjs` → evaluator = undefined；
- `research/dsh-qqbot/_audit/resolve_probe.mjs` → `./fork` ERR_PACKAGE_PATH_NOT_EXPORTED；`dsh-agent-presets` MODULE_NOT_FOUND；包根 `buildForkSeed` = function；
- `research/dsh-qqbot/_audit/session_exports_probe.mjs`；
- `research/dsh-qqbot/_audit/probe-results.txt`；`research/dsh-qqbot/audit-evidence.json`。
- OSV：POST https://api.osv.dev/v1/query 查询三个包 → 无返回（2026-12-22）。**不是完整安全审计**。

---

## 11. 未验证 / 不确定（诚实边界）

1. **没有安装、没有启动、没有扫码、没有发 QQ 消息**——受任务「不得安装到 profile」约束。所有端到端行为均为静态核对 + 反射探针 + 上游 PR 证据，**不是端到端验证**。
2. **没有在 0.3.0-rc.3 上跑 main `0f84f1f5`**；main 的 0.3.0 运行时验证只到 rc.1。rc.3 是否有新回归未知。
3. 第三方 `dsh.so` 报告 0.5.6 × 0.3.0-rc.2 失败、× rc.1 / rc.4 通过；**失败原因未知**，可能与 #159 工具注册或其它时序问题有关。**rc.3 无任何测试数据**。
4. `/compact` 是否真的失败取决于本机加载顺序（`agentPresets` 是否在 adapter 构造时已存在）。本机 desktop profile 的 dsh-base 确实提供 `agentPresetRegistry`，理论上较早；但 #153 已证明有时会晚。**未实测**。
5. 0.5.6 客户端在 React 19 宿主上是否能正常渲染所有 UI（#153 已把 devDeps 换成 React 19；但 0.5.6 bundle 本身没重新按 19 编译）。**未实测**。
6. 0.3.0-rc.3 的 `plugins.detail.actions` subject 形状、`settings.section` 注册选项细节未做完整逐字段验证；只确认 slot 名仍存在。
7. 视觉配置在 0.3.0 的 settings.yaml 结构（本机无 `~/.dsh/settings.yaml`），`ensureVisionInputModal` 是否还能找到并在 0.3.0 里生效，**未验证**。
8. 「没有 OSV 漏洞」不代表无漏洞；未做代码级恶意行为审计（只读了与功能/兼容相关的源码）。本审计未对 QQ 平台官方规则（主体资质/审核/收费）作结论，归 task-1。
9. DSH 0.3.0-rc.3 不是最新（rc.4 已发 12-17）；本报告按要求针对 rc.3 评估，未做升级建议的其它插件影响分析。

---

*报告结束。证据文件与探针见 `research/dsh-qqbot/`；主报告路径 `research/dsh-qqbot-audit.md`。*
