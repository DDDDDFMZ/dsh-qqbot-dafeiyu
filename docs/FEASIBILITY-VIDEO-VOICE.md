# 可行性分析：看视频 + 语音聊天（附聊天记录迭代）

> 2026-12-24 晚 ｜ 基于当前 DSH 0.3.0-rc.4、qqbot profile、DeepSeek API Key、VB-Audio Virtual Cable

## 1. 看视频：可行，建议先上「工具型」插件

**现状**：到 167 轮为止，群会话里没有出现过任何视频链接（bilibili/b23/youtu/douyin/... 0 个）；目前 chat preset 也没有看视频工具。

### 候选插件

| 插件 | 适合我们的点 | 限制 |
|---|---|---|
| **dsh-video-digest**（MIT） | 注册 video_digest / video_transcript 两个 agent 工具，B站/YouTube/抖音/普通网页；支持 BILI_COOKIE、yt-dlp、独立模型配置；直接返回带 basis/confidence 的结构化摘要 | 不解码画面/音频；B站字幕要 SESSDATA；无字幕时只有简介/弹幕/热评/元信息（confidence low） |
| dsh-bili-recap（MIT） | DSH ^0.3.0-rc.2；B站；DeepSeek 字幕/转写、截图、评论与时间戳，阅读器体验好，用当前 DeepSeek 账号/Key | 仅 B站；主要是侧栏阅读器形态；只发链接默认分析整条，可能产生费用（>¥1 先询问） |
| dsh-bili-eyes（MIT） | 分镜图、台词、热评、弹幕；作者明确说适合 QQ 群分享视频场景；对“谁叫的/看简介/不看”有省 token 档位 | B站专用；有 ffmpeg/B站登录/写操作/自己逛等重功能；文档的 QQ 一键适配针对的是另一个 dsh-qq 桥接，不是我们的官方 dsh-qqbot，需要只取工具白名单并自配门卫 |
| dsh-video-insight（MIT） | 侧栏体验最完整（总结/章节/导图/分镜/RAG/本地 Whisper 与 OCR，按视频缓存） | 更像 DSH 桌面侧栏 UI 插件，不是为 QQ 群里“工具调用 → 短评”设计的；需要确认是否暴露 agent 可调用工具 |
| dsh-video2agent / openVideo / meetclip | 长视频转写、会议/直播等更重场景 | 对“群里丢个链接，回一句总结/评论”过重 |

### 实测

- 没安装进 profile，只在忽略目录跑了 dsh-video-digest 的真实 smoke（BV1GJ411x7h7）：**成功**，870ms；拿到标题/作者/时长/数据 + 弹幕/热评，confidence: low，transcript: not available（未登录 B 站，字幕接口要 SESSDATA）。
- 说明“读链接并给总结/评论”通路的网络与基础解析没有问题；真正要“看完”技术/知识类视频，必须补字幕（B站 Cookie / yt-dlp）或音频转写。

### 推荐落地（约 0.5–1 天）

1. 安装 dsh-video-digest 到 qqbot profile，把 video_digest、video_transcript 加进 preset-chat 的 allow list。
2. groupPrompt 加规则：出现视频链接时，先判断是不是在分享/问这个视频；调用 video_digest(url, detail=brief|standard)，用结果写 2–4 句群聊式总结/评论，并说明“没拿到字幕，只看了弹幕/评论/简介”的局限。
3. 控制成本/防刷屏：缓存同 URL 结果；限制 detail=brief 起；只有被叫、被 @、主人分享或明确让看时才看；群友共享链接若未点名可先只看简介。
4. 若需要真正字幕/画面：给插件配置 B站 SESSDATA（小号，存环境变量或插件配置，不入库）；要画面+ASR则评估 dsh-bili-recap（B站专用）或自建“yt-dlp/ffmpeg + DeepSeek ASR + 抽帧”的管线。

## 2. 语音聊天：语音消息可行且已验证；实时通话不可行（官方无 RTC）

### 已确认的环境与能力

- 本机已有 **VB-Audio Virtual Cable**（播放端 CABLE Input，采集端 CABLE Output），所以“虚拟声卡输出”硬件条件满足；但目前 ffmpeg / yt-dlp / whisper / edge-tts 都没有安装。GPU 是 RTX 5050 Laptop 8GB，Python 3.11 + Node 24。
- **DeepSeek 语音 API 已实测可用**（用 DSH 凭据库里的同一把 Key）：
  - ASR：POST https://api.deepseek.com/v1/tools/asr，multipart file，16-bit PCM WAV/Ogg Opus，≤8 MiB、≤120 秒，自动检测语言，不支持流式；约 ¥0.39/小时（限时 5 折，原价 ¥0.78/小时）。
  - TTS：POST https://api.deepseek.com/v1/tools/tts，JSON 字段 text / voice_id（stella 或 tide）/ format（wav）；单请求最多 1 万计费字符/64 KiB；约 ¥1.5/万字符（限时 5 折，原价 ¥3/万字符）；有内容审核。
  - 实测：TTS 生成 valid WAV（约 182 KB），再送回 ASR 得到“在吗？是我，今天也要好好聊两句。”——闭环成功。
- 官方 QQ 机器人：
  - 入站语音消息：现有 dsh-qqbot 已做 asr_refer_text 读取和 [Voice message] 注入（QQ 平台可能自带转写）；没有文本时才只有 Voice 链接。
  - 出站语音：qqbot_send_file 已支持 .mp3/.wav/.ogg/.aac/.silk/.amr，走 sendVoice。
  - **实时语音通话**：官方 API 不提供 RTC/电话、没有拨号/SDP/音频流；任何“实时通话”只能靠非官方 QQ 客户端/协议或语音消息对讲，风险与工作量都高。

### 两条可行路线

**A. QQ 语音消息/对讲（推荐）**

1. 入站：优先用 QQ 平台自带转写；不符预期再加 DeepSeek ASR 兜底（或本地 Whisper/SenseVoice 兜底）。
2. 出站：给模型加一个“说一句”工具/TTS 管线（DeepSeek TTS 生成 WAV → sendVoice），或参考 dsh-qqbot-voice 插件（提供 qqbot_say、qqbot_voice_call，支持 dashscope/http/command/qq 引擎链）。
3. 注意：dsh-qqbot-voice@0.1.0 的补丁脚本找 dist/gateway/bootstrap.js，而当前安装的 @tencent-connect/dsh-qqbot@0.5.6 用 lib/gateway/bootstrap.js，需改成对应路径并测试；它也需要在 bootstrap 里注册 qqbot-bots 服务（可能和我们的 v4 patch 文件冲突，需要合并）。更稳妥也可自定义一个很小的 TTS 工具 + patched mediaSender.sendVoice。
4. 这种路线**不需要虚拟声卡**；虚拟声卡只在你把音频喂给别的客户端时才有用。

**B. 本机/实时语音（不推荐先做）**

- 本地 ASR/TTS：可装 sherpa-onnx/Whisper（8GB 显存可跑小/中模型）+ Kokoro/VITS/GPT-SoVITS；隐私和边际成本更好，但要装依赖、调延迟。
- 虚拟声卡方向：VB-Cable 只能提供一对播放/采集端点；要让“机器人听人说、又说给人听”的实时通话，至少需要把一方的输出接到另一方的输入（通常还要第二个虚拟声卡或 VoiceMeeter），并让一个真实 QQ/语音软件账号加入通话。QQ 官方 Bot 做不到；非官方方案有封号/维护风险。
- 结论：**语音消息/对讲（1–2 天）可行；实时语音聊天（3–7 天以上、非官方、高风险）不建议作为近期目标**。

## 3. 成本与优先级

- 群会话 185 轮累计约 10.0M total tokens（9.9M cacheRead），按 flash 高峰价粗算约 ¥0.8；当前开发/调试会话约 453M tokens，按 flash 高峰价粗算约 ¥34（大部分 cacheRead）；如果平台显示快 ¥200，主要不是群聊，而是整体开发/其他会话，别为了“省”去盲换更贵模型。
- 建议顺序：**先看视频工具（低风险、按需） → 再做语音消息（中风险、可先不做实时） → 实时语音最后/不做**。
- 所有 API Key/ B站 Cookie/ AppSecret 都只在本地凭据/环境/配置，不入库；新工具加进 preset-chat 白名单。
