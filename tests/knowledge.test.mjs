import test from "node:test";
import assert from "node:assert/strict";
import {
  correct,
  chinese,
  risk,
  sensitive,
  translate,
  explain,
  offline,
  book,
} from "../src/knowledge.ts";
test("中文和 Shell 字面量分开处理", () => {
  assert.equal(chinese("echo '中文'"), false);
  assert.equal(chinese("查看磁盘"), true);
  assert.equal(translate("查询磁盘剩余空间"), "df -h /");
  assert.match(translate("查看内存"), /PhysMem/);
  assert.equal(translate("删除当前目录"), "");
  assert.match(translate("列出最大的10个文件"), /^find /);
  assert.equal(translate("创建一个名为资料的目录"), "mkdir -p './资料'");
});
test("拼写建议保留原参数", () => {
  assert.equal(correct("gti status"), "git status");
  assert.equal(correct("mkidr '中文 1'"), "mkdir '中文 1'");
  assert.equal(correct("git status"), "");
  assert.equal(correct("free -h"), "vm_stat");
  assert.equal(correct("git upload origin main"), "git push origin main");
});
test("常见敏感字段和风险提示", () => {
  for (const s of [
    "rm -rf demo",
    "echo hi > file",
    "sudo ls",
    "git reset --hard",
  ])
    assert.ok(risk(s));
  assert.equal(risk("ls -a"), false);
  assert.ok(sensitive("export API_KEY=test"));
});
test("命令手册与离线解释", () => {
  assert.equal(new Set(book.map((x) => x[0])).size, book.length);
  assert.match(explain("ls -lah"), /-h 易读大小/);
  assert.match(offline("chmod 755 是什么意思？"), /所有者 读、写、执行/);
  assert.match(offline("pwd"), /工作目录/);
});
test("SSH 离线提示区分 Linux 与 Mac", () => {
  assert.match(offline("查看内存", true), /free -h/);
  assert.match(offline("查看系统版本", true), /os-release/);
  assert.match(translate("列出最大的10个文件", true), /-printf/);
  assert.equal(translate("打开当前目录", true), "");
  assert.match(offline("查看内存"), /PhysMem/);
});
test("查找文件、纠错和完整路径的风险提示", () => {
  assert.equal(
    translate("查找当前目录下的所有 txt 文件"),
    "find . -type f -name '*.txt'",
  );
  assert.equal(translate("查找 txt 文件并删除"), "");
  assert.equal(correct("free -h | tail"), "");
  assert.ok(risk("/bin/rm foo"));
  assert.ok(risk("/usr/bin/sudo ls"));
});
test("SSH 优先解释错误并使用远端示例", () => {
  assert.match(offline("当前目录权限不足", true), /whoami/);
  assert.doesNotMatch(offline("sysctl", true), /hw.memsize/);
});
import { promptLine, singleInput } from "../src/remote.ts";
test("SSH 中文需求、拼写修正与 Linux 原生命令", () => {
  assert.equal(translate("帮我看看现在这个文件夹有什么东西", true), "ls -lah");
  assert.equal(correct("gti status", true), "git status");
  assert.equal(correct("free -h", true), "");
  assert.equal(correct("ls-la", true), "ls -la");
  assert.equal(chinese("echo 你好"), false);
});
test("SSH 只识别单行提示符和单行粘贴", () => {
  assert.equal(promptLine("root@host:~# ", ""), "");
  assert.equal(promptLine("user@host:/tmp$ gti status", ""), "gti status");
  assert.equal(promptLine("Password: ", ""), null);
  assert.equal(promptLine("root@host:~# ls", " -la"), null);
  assert.equal(singleInput("\x1b[200~查看内存\x1b[201~"), "查看内存");
  assert.equal(singleInput("中文\r下一行"), null);
});
import { commandBook, exercises } from "../src/knowledge.ts";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("目录查询区分数量、大小、文件列表和 Git 状态", () => {
  for (const ssh of [false, true]) {
    assert.equal(translate("查看当前目录的大小", ssh), "du -sh .");
    assert.equal(translate("查看当前文件夹里的文件", ssh), "ls -lah");
    assert.equal(translate("查看当前目录下的git状态", ssh), "git status");
    assert.match(
      translate("查找当前目录里最大的10个文件", ssh),
      ssh ? /-printf/ : /stat -f/,
    );
    assert.equal(translate("查找当前目录里最大的10个文件并删除", ssh), "");
  }
  const cwd = mkdtempSync(join(tmpdir(), "zt-count-"));
  try {
    mkdirSync(join(cwd, "子目录"));
    for (const file of [".hidden", "两 个", "换\n行", "子目录/跳过"])
      writeFileSync(join(cwd, file), "");
    const cmd = translate("查看当前目录有多少个文件");
    assert.match(cmd, /^find /);
    assert.equal(
      execFileSync("/bin/sh", ["-c", cmd], { cwd, encoding: "utf8" }).trim(),
      "3",
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
test("SSH 手册、练习和实时讲解与 Mac 分离", () => {
  const commands = commandBook(true).map(([word]) => word);
  assert.equal(new Set(commands).size, commands.length);
  assert.ok(commands.includes("free"));
  assert.doesNotMatch(
    JSON.stringify([commandBook(true), exercises(true)]),
    /brew |pbcopy|sw_vers|vm_stat|访达|Mac 上/,
  );
  assert.match(explain("top -b", true), /批处理/);
  assert.match(explain("top"), /Mac/);
  assert.match(explain("free -h", true), /available/);
  assert.equal(exercises(false).length, exercises(true).length);
});
test("保留纠错前的空格且拒绝不可见换行与方向控制符", () => {
  assert.equal(correct("  gti status", true), "  git status");
  assert.equal(singleInput("echo abc\u202e"), null);
  assert.equal(singleInput("pwd\u2028ls"), null);
});
