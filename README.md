# 知令 ZhiTerm 1.0.5

给中文初学者的 macOS 终端。每个标签都连接独立的本地 zsh。终端使用真实 PTY 输出，助手仅提供建议。当前构建面向 Apple Silicon。

## 快速开始

从下方「从源码构建」启动应用。首次使用默认离线，无需模型或密钥即可使用终端、SSH、常用中文指令、拼写建议、手册和练习。

### 可选的本地 AI

应用和仓库均不包含模型权重，也不会自动下载模型。安装并启动 [Ollama](https://ollama.com/download/mac)，按需选择支持对话的本地模型。已有模型可跳过下载。

```sh
# 示例，可替换为自己选择的模型
ollama pull qwen3.5:9b
ollama list
```

打开「模型设置 → 本地 → 检测本地模型」，在列表选择模型并保存，再点击「测试已保存的连接」。选择仅保存在当前设备。切回离线模式不会卸载模型。请按设备内存选择量化版本，模型的许可和使用条款由各提供方指定。

可选的本机预设文件 `~/.config/zhiterm/local-model` 只填一行已安装的 Ollama 模型名。首次读取或名称改变时应用一次，之后仍可在设置中自由切换。该文件不参与打包。

## 试用示例

1. 左边输入「查看内存」，按 Tab 填入，再按回车执行。用鼠标选中 PhysMem 那行，右键放入提问框，检查内容后发送。
2. 输入 `gti status`，按 Tab 接受修正。输入 `ls -lah`，观察右边的逐项讲解。Ctrl+C 可以取消当前输入。
3. 配好本地模型后，输入「打印今天是星期几」并按回车，等待本地模型给出建议。生成结果可能出错，核对后再填入。模型不会自行执行。
4. 右侧有问答、手册、练习和历史。手册和练习中的示例可以点按填入。练习进度仅在本机保存。
5. 右上角服务器按钮可填入 `ssh 用户名@主机` 或已有 SSH 别名。自定义端口使用 `ssh -p 端口 用户名@主机`。首次登录先核实主机指纹。智能标签会识别直接执行的 ssh 命令，在退出前以 Ubuntu Linux 为默认问答环境。在支持括号粘贴的常见 Bash 提示符下，底栏显示「SSH · 中文描述需求」。此时在空行输入中文会进入本地智能输入，也可按 ⌘ J。试试「帮我看看现在这个文件夹有什么东西」，按 Tab 填入 ls -lah，核对后按回车执行。英文命令直接输入，看到纠错建议（例如 gti status）可按 Tab 替换。Esc 取消中文输入。切换标签会保留各自的智能输入草稿。SSH 中的命令讲解、手册和练习使用 Linux 示例，本地历史暂停填入。退出 SSH 时，远端问答记录清空，恢复本地对话。SSH 下拉框只列出 ~/.ssh/config 中显式的 Host 别名。

| 快捷键 | 用途 |
|---|---|
| ⌘ T / ⌘ ⇧ T | 新建智能 / 原生终端 |
| ⌘ D | 右侧新建一个分屏，或退出分屏并保留标签 |
| ⌘ B / ⌘ , | 收起或展开助手 / 模型设置 |
| ⌘ J | 智能输入，可补充中文意图或纠错 |
| ⌘ F / ⌘ K | 搜索输出 / 清屏 |
| ⌘ 1 至 9 / Ctrl Tab | 选中标签 / 循环切换 |
| ⌘ + / ⌘ - / ⌘ 0 | 放大、缩小、恢复字号 |
| Ctrl R / Ctrl C | 搜索 zsh 历史 / 中断前台程序 |

## 运行方式与隐私

- 本地模式通过回环地址 127.0.0.1:11434 访问 Ollama。按需启动 Homebrew 版服务，未设置开机启动。关闭窗口会停止应用自己启动的服务。已有的外部服务继续运行。
- 离线模式使用 49 条中文命令手册和本地规则，不调用模型。原生标签不加载 zsh 辅助脚本，可用于自定义键位或特殊输入。
- 在线模式提供 Gemini 3.1 Flash-Lite 和 DeepSeek Flash 预设，也支持自定义 OpenAI 兼容接口。密钥按服务地址独立保存。测试在线连接会产生一次真实请求。填写 HTTPS 根地址（例如服务商提供的 /v1 地址）、模型和 API Key，保存后测试。程序会追加 /chat/completions。密钥按根地址存入 macOS 钥匙串。本机兼容服务可填写回环 HTTP 地址。
- 在线生成仅在主动请求时发送需求。问答会附带最近三轮对话以及匹配的手册条目。选中的输出最多引用 4000 个字符，发送前请自行脱敏。清空或停止回答不会撤回已发出的请求。切换模型并保存会重置对话。
- 标签内的对话及最近 50 条命令仅驻留内存。zsh 自身仍受用户历史设置影响。主题、字号、侧栏、进度、接口和模型名保存在本机。临时 zsh 配置按会话隔离，不改写用户启动文件。
- 本地智能输入针对 zsh 主提示符。常见删除、提权、权限变更等操作会提示再次确认。这些规则不能覆盖所有脚本、别名及多行命令。原生模式、交互程序和远端命令不会经过同样的检查。SSH 依赖回显识别，延迟时请等建议出现再按 Tab。自定义提示符、跨行、光标不在行尾或全屏程序可能暂停识别。需要输入中文开头的文件名时可加 ./ 前缀。关闭前先保存文件，强制退出可能绕过关闭提示。

## 从源码构建

需要 Xcode 命令行工具、Rust stable、Node.js 24 与 npm。若新终端未找到 Cargo，先加载环境。

```sh
. "$HOME/.cargo/env"
npm ci
npm test
npm run tauri dev
```

执行 `npm run tauri build -- --bundles app` 生成 src-tauri/target/release/bundle/macos/ZhiTerm.app。单独启动 Vite 没有桌面 PTY 通道。


## 实现与参考

实际依赖包括 [Tauri](https://github.com/tauri-apps/tauri)、[xterm.js](https://github.com/xtermjs/xterm.js)、[portable-pty](https://github.com/wezterm/wezterm/tree/main/pty) 和 [Ollama](https://github.com/ollama/ollama)。终端会话和 zsh 集成参考了 [tauri-plugin-pty](https://github.com/Tnze/tauri-plugin-pty) 与 [VS Code 的 shell integration](https://github.com/microsoft/vscode/tree/main/src/vs/workbench/contrib/terminal/common/scripts)。中文手册、练习、纠错规则和 zsh 控件由本项目实现。
