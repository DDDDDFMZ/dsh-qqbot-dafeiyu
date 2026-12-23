# QQ Bot workspace

这是 QQ 群聊/私聊助手（qqbot profile）的会话工作目录（cwd）。

- 群聊默认 `chat` 预设只开放：web_search、web_fetch、send_meme、meme_list、qqbot_describe_image、qqbot_send_file；没有通用文件读写、终端或子 agent。
- `outbox/` 是给群友放的待发送文件目录：把文件放进来，再让机器人在 QQ 里发给它（告诉它文件名）。机器人只能发送允许目录内、真实存在的文件。
- 远程任务 / 本地终端 / 文件读写只走「主人私聊 `/preset standard` → `/new`」的工作模式；不要在群里这么切。
- 不要把密钥、AppSecret、密码或个人敏感资料放进这个目录。
