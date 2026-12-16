export const book = [
  [
    "ls",
    "列出文件",
    "ls -lah",
    "先看权限、所有者和大小，最后一列是文件名。点开头的文件通常被隐藏。",
    "l 详细列表|a 包含隐藏项|h 易读大小|t 最近修改优先|R 递归列出",
  ],
  [
    "pwd",
    "查看当前位置",
    "pwd",
    "打印当前工作目录的绝对路径。以 / 开头的路径从文件系统根目录算起。",
    "P 解析符号链接",
  ],
  [
    "cd",
    "切换目录",
    "cd ~/Downloads",
    "~ 表示主目录，.. 表示上一级，cd - 返回上次所在目录。路径含空格时请加引号。",
  ],
  [
    "mkdir",
    "创建目录",
    "mkdir -p ~/zhiterm-demo/notes",
    "已有目录不会被 -p 覆盖。",
    "p 同时创建上级目录",
  ],
  [
    "touch",
    "新建空文件",
    "touch ~/zhiterm-demo/notes/demo.txt",
    "文件已存在时会更新访问和修改时间。",
  ],
  [
    "cp",
    "复制文件",
    "cp -i a.txt b.txt",
    "先写源文件，再写目标。复制目录时用 -R。",
    "i 覆盖前询问|R 递归复制|p 保留属性",
  ],
  [
    "mv",
    "移动或重命名",
    "mv -i old.txt new.txt",
    "目标为目录时文件会移入其中。",
    "i 覆盖前询问|n 不覆盖",
  ],
  [
    "rm",
    "删除文件",
    "rm -i demo.txt",
    "通常无法从废纸篓恢复。先用 ls 核对路径，谨慎使用通配符。",
    "i 删除前询问|r 包含子目录|f 强制删除",
  ],
  [
    "open",
    "用 Mac 应用打开",
    "open .",
    "用访达打开当前目录，指定文件时使用默认应用。",
    "a 指定应用",
  ],
  [
    "cat",
    "查看文件内容",
    "cat /etc/hosts",
    "适合短文本。大文件可以用 less 分页查看。",
    "n 显示行号",
  ],
  [
    "less",
    "分页阅读",
    "less /etc/services",
    "空格翻页，/ 搜索，n 跳到下一处，q 退出。",
  ],
  [
    "head",
    "查看开头",
    "head -n 5 /etc/services",
    "默认显示前十行。",
    "n 指定行数",
  ],
  [
    "tail",
    "查看结尾",
    "tail -n 10 /etc/services",
    "跟踪日志时用 -f，按 Ctrl+C 结束。",
    "n 指定行数|f 持续跟踪",
  ],
  [
    "grep",
    "筛选匹配行",
    "grep -in localhost /etc/hosts",
    "先写搜索模式，再写文件。模式中的特殊字符可用单引号保护。",
    "i 忽略大小写|n 显示行号|v 反向匹配|r 递归搜索|F 按字面搜索",
  ],
  [
    "find",
    "按条件查找文件",
    "find . -type f -name '*.txt'",
    "从 . 开始向下查找。-type f 限定普通文件，-name 按文件名匹配。",
  ],
  [
    "wc",
    "统计文本",
    "wc -l /etc/hosts",
    "可以读取文件，也可以接收管道传来的内容。",
    "l 行数|w 单词数|c 字节数",
  ],
  [
    "sort",
    "排序",
    "printf '3\\n11\\n1\\n' | sort -n",
    "默认按字符顺序排列。",
    "n 按数值|r 逆序|u 去重|h 按容量单位",
  ],
  [
    "echo",
    "打印文本",
    "echo '你好，知令'",
    "单引号保留原文，双引号中的 $变量 会展开。",
  ],
  [
    "printf",
    "格式化输出",
    "printf '%s\\n' '你好'",
    "%s 表示一段文本，反斜杠与 n 表示换行。",
  ],
  [
    "chmod",
    "修改权限",
    "chmod u+x demo.sh",
    "u、g、o 分别代表所有者、所属组、其他用户。读、写、执行的数值为 4、2、1。",
    "R 递归修改",
  ],
  ["whoami", "查看当前用户", "whoami", "显示当前有效用户的名字。"],
  ["id", "用户与用户组", "id", "uid 是用户编号，gid 是主用户组编号。"],
  [
    "sudo",
    "以其他用户身份运行",
    "sudo -l",
    "通常以管理员身份运行，密码输入不会回显。不要在聊天框中发送密码。",
    "l 列出权限",
  ],
  [
    "df",
    "磁盘剩余空间",
    "df -h /",
    "查看文件系统的总容量和剩余容量。macOS 的 APFS 卷可能共享空间。",
    "h 易读单位",
  ],
  [
    "du",
    "目录占用",
    "du -sh .",
    "统计文件或目录实际占用的磁盘空间。",
    "s 仅汇总|h 易读单位|a 包含文件|d 限制深度",
  ],
  [
    "vm_stat",
    "内存分页统计",
    "vm_stat",
    "首行给出每页字节数。各项页数乘以页大小即为字节数，空闲页数不等于可用内存。",
  ],
  [
    "top",
    "进程与资源",
    "top -l 1 -n 10 -o cpu",
    "Mac 上 -l 1 采样一次，持续观察可用 top -o cpu，按 q 退出。",
    "l 采样次数|n 进程数量|o 排序字段",
  ],
  [
    "ps",
    "列出进程",
    "ps aux | head",
    "PID 是进程编号。%CPU 和 %MEM 分别为处理器和内存使用比例。",
  ],
  [
    "uname",
    "系统与架构",
    "uname -m",
    "Apple Silicon 通常显示 arm64。",
    "m 处理器架构|a 全部信息",
  ],
  ["sw_vers", "macOS 版本", "sw_vers", "显示系统名称、版本号与构建号。"],
  [
    "sysctl",
    "读取系统参数",
    "sysctl -n hw.memsize",
    "hw.memsize 表示物理内存字节数。",
    "n 只显示值",
  ],
  [
    "uptime",
    "开机时间与负载",
    "uptime",
    "最后三个值是最近 1、5、15 分钟的平均负载。",
  ],
  [
    "date",
    "当前时间",
    "date '+%Y-%m-%d %H:%M:%S'",
    "%Y、%m、%d 依次对应年、月、日。",
  ],
  [
    "ping",
    "测试连通性",
    "ping -c 4 example.com",
    "观察延迟和丢包率。部分网络不响应 ping，不能仅凭这一项判断网络状态。",
    "c 限制次数",
  ],
  [
    "curl",
    "请求网页",
    "curl -I https://example.com",
    "-I 用于查看响应头。避免直接把下载内容交给 Shell 执行。",
    "I 仅响应头|L 跟随重定向|o 指定输出文件",
  ],
  [
    "ssh",
    "登录远程主机",
    "ssh user@host",
    "先替换用户名和主机，首次连接前核对服务器指纹。输入 exit 返回本机。",
    "p 端口|i 指定身份文件",
  ],
  [
    "git",
    "版本管理",
    "git status",
    "status 查看修改，diff 查看差异，log 查看提交历史。先核对分支再提交。",
  ],
  [
    "brew",
    "Mac 软件包管理",
    "brew list",
    "list 列出已安装的软件，info 查询详情，install 安装软件。",
  ],
  [
    "python3",
    "运行 Python",
    "python3 --version",
    "不加参数进入交互环境，用 Ctrl+D 退出。",
  ],
  [
    "tar",
    "打包与解包",
    "tar -tf archive.tar",
    "解压前先查看内容，避免覆盖同名文件。",
    "t 列出内容|f 指定文件|x 解包|c 创建归档|z gzip 压缩",
  ],
  [
    "man",
    "系统手册",
    "man ls",
    "查看本机安装版本的参数。按 / 搜索，按 q 退出。",
  ],
  ["clear", "清理屏幕", "clear", "清理终端显示，不会删除磁盘文件。"],
  ["vim", "编辑文本", "vim", "按 i 输入，Esc 回到普通模式，:w 保存，:q 退出。"],
  ["which", "查询命令位置", "which zsh", "显示命令对应的路径或别名。"],
  [
    "history",
    "命令历史",
    "history -10",
    "显示最近的命令，Ctrl+R 可反向搜索。不要分享包含密钥的历史。",
  ],
  [
    "pbcopy",
    "复制到剪贴板",
    "pwd | pbcopy",
    "Mac 专用。把标准输入写入剪贴板，会替换当前内容。",
  ],
  [
    "lsof",
    "查看打开的文件",
    "lsof -i :8080",
    "显示占用指定端口的进程，PID 列为进程编号。",
    "i 根据网络地址筛选",
  ],
  [
    "ipconfig",
    "查看本机 IP",
    "ipconfig getifaddr en0",
    "en0 是常见的网络接口名，实际配置可能不同。",
  ],
  [
    "zsh",
    "启动 Shell",
    "zsh --version",
    "macOS 默认使用 zsh。脚本通常以 .sh 结尾。",
  ],
];
export const lessons = [
  ["定位与路径", "pwd", "找到自己的主目录。再试 cd .. 和 cd -，观察路径变化。"],
  ["认识隐藏文件", "ls -lah", "找到以点开头的一项，对比 ls 与 ls -a 的结果。"],
  [
    "创建目录",
    "mkdir -p ~/zhiterm-demo/notes",
    "在主目录建立练习区。用 open ~/zhiterm-demo 在访达中查看。",
  ],
  [
    "文本筛选",
    "grep -in localhost /etc/hosts",
    "找出包含 localhost 的行，并观察行号。",
  ],
  [
    "权限与身份",
    "ls -ld ~",
    "开头的 d 表示目录。将后面九位分成三组，观察哪一组有写权限。",
  ],
  [
    "安装与管理",
    "brew list",
    "查看已经安装的软件。可用 brew info 加软件名了解用途。",
  ],
  ["系统资源", "df -h /", "找到 Avail 列，再对比 du -sh . 的结果。"],
  [
    "网络基础",
    "ping -c 4 example.com",
    "观察最后的丢包比例和平均延迟。此练习需要联网。",
  ],
  [
    "管道和脚本",
    "printf '%s\\n' apple orange apple | sort | uniq -c",
    "从左向右读管道。先生成三行，再排序，最后统计相邻重复次数。",
  ],
];
const linuxEntries = [
  [
    "free",
    "内存和交换空间",
    "free -h",
    "available 表示还能供应用使用的内存，包含可回收缓存。",
    "h 易读单位",
  ],
  [
    "top",
    "进程与资源",
    "top",
    "按 P 按 CPU 排序，按 M 按内存排序，按 q 退出。",
    "b 批处理模式|n 采样次数|p 指定进程",
  ],
  [
    "df",
    "磁盘剩余空间",
    "df -h /",
    "查看根文件系统容量和剩余空间。",
    "h 易读单位|T 文件系统类型",
  ],
  [
    "uname",
    "系统与架构",
    "uname -m",
    "显示内核或机器架构。",
    "m 处理器架构|a 全部信息",
  ],
  ["sysctl", "读取内核参数", "sysctl kernel.ostype", "查看内核类型。"],
  ["ip", "网络地址", "ip addr", "查看网络接口及其地址。"],
  ["which", "查询命令位置", "which bash", "显示可执行文件的路径。"],
  [
    "history",
    "命令历史",
    "history 10",
    "显示最近十条 Bash 命令，Ctrl+R 反向搜索。",
  ],
  ["bash", "启动 Shell", "bash --version", "查看 Bash 版本。"],
  [
    "dpkg",
    "已安装的软件",
    "dpkg -l",
    "列出 Debian 或 Ubuntu 的软件包状态。",
    "l 列出软件包",
  ],
  ["cd", "切换目录", "cd ~", "回到主目录，cd - 返回上一个目录。"],
];
const linuxBook = [
  ...book.filter(
    ([name]) =>
      ![
        "open",
        "vm_stat",
        "sw_vers",
        "brew",
        "pbcopy",
        "ipconfig",
        "zsh",
      ].includes(name) && !linuxEntries.some(([cmd]) => cmd === name),
  ),
  ...linuxEntries,
];
export const commandBook = (ssh = false) => (ssh ? linuxBook : book);
const linuxLessons = lessons.map((lesson) => {
  if (lesson[0] === "创建目录")
    return [
      lesson[0],
      lesson[1],
      "在远端主目录建立练习区，用 ls -la ~/zhiterm-demo 查看。",
    ];
  if (lesson[0] === "安装与管理")
    return [
      lesson[0],
      "dpkg -l | head",
      "查看 Ubuntu 或 Debian 上的软件包状态。",
    ];
  return lesson;
});
export const exercises = (ssh = false) => (ssh ? linuxLessons : lessons);
const intents: [RegExp, string, string?][] = [
  [
    /最大的?\s*(10|十).*文件/,
    "find . -type f -exec stat -f '%z %N' {} + | sort -nr | head -10",
    "find . -type f -printf '%s %p\\n' | sort -nr | head -10",
  ],
  [
    /(?:文件夹|目录)(?:里|下|里面)?(?:有啥|有什么|有哪些)|(?:文件夹|目录)(?:里面|里|下)的?文件|隐藏|所有文件|文件列表|列出文件|目录下的文件/,
    "ls -lah",
  ],
  [/内存|运行内存/, "top -l 1 -n 0 | grep PhysMem", "free -h"],
  [/磁盘|硬盘|剩余空间/, "df -h /"],
  [/(?:文件夹|目录)的?(?:大小|占用)/, "du -sh ."],
  [/访达|打开当前目录/, "open .", ""],
  [/系统版本|系统信息/, "sw_vers", "cat /etc/os-release"],
  [/处理器|CPU|进程|资源使用/i, "top -o cpu", "top"],
  [/用户|我是谁/, "whoami"],
  [/时间|日期/, "date"],
  [/网络|连通/, "ping -c 4 example.com"],
  [/回到主目录|返回家目录/, "cd ~"],
  [/上一级/, "cd .."],
  [/清屏|清空屏幕/, "clear"],
  [/仓库状态|git状态/i, "git status"],
  [/当前路径|工作目录|^(?:查看|显示)?当前目录[？?。]?$|所在位置|我在哪/, "pwd"],
  [/本机ip|本地ip/i, "ipconfig getifaddr en0", "ip addr"],
];
export const chinese = (s: string) => /^\s*[\u3400-\u9fff]/u.test(s);
export function translate(s: string, ssh = false) {
  s = s.trim();
  if (
    /^(?:请|帮我)?(?:查看|统计|看看|数一下)?(?:当前|这个)?(?:目录|文件夹)(?:下|里面|里)?(?:一共|总共)?(?:有多少个?文件|的?文件数量)[？?。]?$/.test(
      s,
    )
  )
    return "find . -maxdepth 1 -type f -exec printf x \\; | wc -c";
  if (
    /^(?:查找|搜索)(?:当前目录|当前文件夹)?(?:下|里)?的?最大的?\s*(?:10|十)\s*个?文件[？?。]?$/.test(
      s,
    )
  )
    s = s.slice(2);
  const ext = s
    .trim()
    .match(
      /^(?:查找|搜索|列出)(?:当前目录下?)?的?(?:所有)?\s*\.?([a-zA-Z0-9]{1,12})\s*(?:格式的?)?文件[。？?]?$/,
    );
  if (ext) return "find . -type f -name '*." + ext[1] + "'";
  if (
    /查找|搜索|筛选|包含|最近|排序|删除|覆盖|清除|移除|格式化|上传|修改|重命名/.test(
      s,
    )
  )
    return "";
  const folder = s.match(
    /^(?:创建|新建)(?:一个)?(?:名为|叫)?\s*([\w.\-\u4e00-\u9fff]+?)\s*的?(?:文件夹|目录)$/,
  );
  if (folder && !folder[1].startsWith("-"))
    return "mkdir -p './" + folder[1] + "'";
  if (
    /(创建|新建|安装|卸载|关闭|启动|写入|复制|移动|下载|压缩|解压|切换|进入)/.test(
      s,
    )
  )
    return "";
  const match = intents.find(([test]) => test.test(s));
  return match ? (ssh ? (match[2] ?? match[1]) : match[1]) : "";
}
const fixes: Record<string, string> = {
  gti: "git",
  sl: "ls",
  lss: "ls",
  "ls-la": "ls -la",
  "ls-l": "ls -l",
  "cd..": "cd ..",
  mkidr: "mkdir",
  pyhton: "python3",
  doker: "docker",
  grepp: "grep",
  breww: "brew",
  cta: "cat",
  pwwd: "pwd",
  "git statsu": "git status",
  "git upload": "git push",
  "git comit": "git commit",
};
export function correct(line: string, ssh = false) {
  const s = line.trimStart();
  const prefix = line.slice(0, line.length - s.length);
  const entries = commandBook(ssh);
  if (!ssh && /^free(?:\s+-h)?\s*$/.test(s)) return prefix + "vm_stat";
  for (const [from, to] of Object.entries(fixes))
    if (s === from || s.startsWith(from + " "))
      return prefix + to + s.slice(from.length);
  const word = s.split(/\s/)[0];
  if (!/^[a-z]{4,}$/.test(word) || entries.some(([cmd]) => cmd === word))
    return "";
  const candidates = entries.filter(
    ([cmd]) =>
      cmd.length === word.length &&
      [...word].some(
        (_, i) =>
          i > 0 &&
          word.slice(0, i - 1) + word[i] + word[i - 1] + word.slice(i + 1) ===
            cmd,
      ),
  );
  return candidates.length === 1
    ? prefix + candidates[0][0] + s.slice(word.length)
    : "";
}
export const risk = (s: string) =>
  /(^|[\s;|&(])(?:\/(?:usr\/)?s?bin\/)?(sudo|rm|rmdir|dd|mkfs|diskutil|shutdown|reboot|chmod|chown|killall|truncate|eval)(\s|$)|git\s+(clean|reset|push)|(^|[^>])>[^>]|\|\s*(ba|z)?sh\b/.test(
    s,
  );
export const sensitive = (s: string) =>
  /password|passwd|token|secret|api[_-]?key|authorization|bearer\s|sk-[\w-]{8}|:\/\/[^/ ]+:[^/ ]+@|private key|密码|密钥/i.test(
    s,
  );
export function explain(s: string, ssh = false) {
  const [word, ...args] = s.trim().split(/\s+/);
  const item = commandBook(ssh).find((x) => x[0] === word);
  if (!item) return "";
  const flags = (item[4] || "")
    .split("|")
    .filter(
      (f) => f && args.some((a) => /^-[a-zA-Z]+$/.test(a) && a.includes(f[0])),
    )
    .map((f) => "-" + f)
    .join(" · ");
  const perms =
    word === "chmod" && /^[0-7]{3}$/.test(args[0])
      ? [...args[0]]
          .map(
            (v, i) =>
              ["所有者", "同组用户", "其他人"][i] +
              " " +
              [
                "无权限",
                "执行",
                "写",
                "写、执行",
                "读",
                "读、执行",
                "读、写",
                "读、写、执行",
              ][+v],
          )
          .join("，")
      : "";
  return [item[1], flags, perms, item[3]].filter(Boolean).join("\n");
}
export function offline(q: string, ssh = false) {
  if (/permission denied|权限不足/i.test(q))
    return "当前用户没有所需权限。先用 whoami 确认身份，再用 ls -l 检查目标的所有者和权限。";
  if (/command not found|找不到命令/i.test(q))
    return "Shell 找不到该命令。请核对拼写，用 which 加命令名检查路径，再确认软件是否已安装。";
  if (/no such file|没有那个文件/i.test(q))
    return "请用 pwd 核对当前目录，再用 ls -la 检查文件名、空格和大小写。";
  if (ssh) {
    if (/\bsysctl\b/.test(q))
      return "sysctl 用于查看或修改内核参数。用 sysctl kernel.ostype 查看系统类型。";
    if (/\bdf\b/.test(q))
      return "df -h / 以易读单位显示根文件系统的容量和剩余空间。";
    if (/\buname\b/.test(q))
      return "uname -m 显示处理器架构，uname -a 显示内核和系统信息。";
    const linux = translate(q, true);
    if (linux) return "远端 Linux 参考命令（请在远端手动输入）\n\n" + linux;
    if (/\bfree\b/.test(q))
      return "用 free -h 查看内存和交换空间，available 表示可用内存。";
    if (/\btop\b/.test(q)) return "用 top 动态查看进程和资源占用，按 q 退出。";
    if (
      /\b(open|sw_vers|pbcopy|pbpaste|diskutil|vm_stat|brew|ipconfig)\b/.test(q)
    )
      return "该命令常用于 Mac。远端 Linux 可用 man 或 --help 核对可用工具。";
  }
  const cmd = commandBook(ssh).find(([w]) =>
    new RegExp("(^|[^a-z])" + w + "([^a-z]|$)").test(q),
  );
  const example =
    q.match(/chmod\s+[0-7]{3}/)?.[0] ||
    q.match(/^(?:ls|grep|df|du|ps|head|tail)\s+-[a-zA-Z]+\b/)?.[0] ||
    cmd?.[2] ||
    translate(q, ssh);
  return example
    ? [explain(example, ssh), example].join("\n\n")
    : "离线手册暂时无法回答。可以输入命令名，或在设置中启用本地模型。";
}
