import { promptLine, singleInput } from "./remote";
import { chinese, correct, sensitive } from "./knowledge";
import { Channel, invoke } from "@tauri-apps/api/core";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { SearchAddon } from "@xterm/addon-search";
import "@xterm/xterm/css/xterm.css";

export const themes = {
  dark: {
    background: "#10141c",
    foreground: "#e1e7f0",
    cursor: "#5de1bc",
    selectionBackground: "#395468",
    black: "#424d60",
    red: "#ff848b",
    green: "#69dfae",
    yellow: "#f2c67c",
    blue: "#83baff",
    magenta: "#c4a1fa",
    cyan: "#62d5e0",
    white: "#e7edf5",
  },
  light: {
    background: "#fafbfc",
    foreground: "#192735",
    cursor: "#08775f",
    selectionBackground: "#bddfea",
    black: "#192735",
    red: "#ba283c",
    green: "#147555",
    yellow: "#925014",
    blue: "#195eb9",
    magenta: "#7538a9",
    cyan: "#086677",
    white: "#697486",
    brightWhite: "#506070",
    brightGreen: "#0c7551",
    brightYellow: "#925014",
    brightCyan: "#086677",
  },
};
export type Mode = keyof typeof themes;
export const mac = navigator.platform.includes("Mac");
export const shortcut = (e: KeyboardEvent) =>
  mac ? e.metaKey : e.ctrlKey && e.shiftKey;
export type Info = {
  name: string;
  status: string;
  dimensions: string;
  event: string;
  line: string;
  seq: number;
  selection: string;
  result: string;
  submitted: string;
  ssh: boolean;
};
export const sessions = new Map<number, Shell>();
export class Shell {
  term: Terminal;
  fit = new FitAddon();
  search = new SearchAddon();
  observer: ResizeObserver;
  disposed = false;
  live = false;
  ready: Promise<void>;
  editing = false;
  line = "";
  token = "";
  seq = 0;
  queue: Promise<void> = Promise.resolve();
  remote = false;
  private armed = false;
  private pendingInput = false;
  private visibleLine() {
    const b = this.term.buffer.active;
    if (
      !this.remote ||
      !this.armed ||
      !this.term.modes.bracketedPasteMode ||
      b.type !== "normal"
    )
      return null;
    const row = b.getLine(b.baseY + b.cursorY);
    if (!row || row.isWrapped) return null;
    return promptLine(
      row.translateToString(false, 0, b.cursorX),
      row.translateToString(true, b.cursorX),
    );
  }
  fillRemote(line: string, original: string, seq: number) {
    const job = this.queue.then(async () => {
      if (
        !this.live ||
        this.disposed ||
        this.pendingInput ||
        this.seq !== seq ||
        this.visibleLine() !== original ||
        !line.trim() ||
        singleInput(line) !== line ||
        line.length > 1500
      )
        throw Error("远端输入已改变，请回到空白 Bash 提示符重试");
      this.pendingInput = true;
      const data = (original ? "\x15" : "") + "\x1b[200~" + line + "\x1b[201~";
      await invoke("input", {
        id: this.id,
        data: Array.from(new TextEncoder().encode(data)),
      });
      this.term.focus();
    });
    this.queue = job.catch(() => {});
    return job;
  }
  fill(line: string) {
    const original = this.line;
    const job = this.queue.then(async () => {
      if (
        !this.editing ||
        !this.live ||
        this.disposed ||
        this.line !== original ||
        this.term.buffer.active.type !== "normal"
      )
        throw Error("请先返回本地 zsh 提示符");
      await invoke("fill", { id: this.id, line });
      this.term.focus();
    });
    this.queue = job.catch(() => {});
    return job;
  }
  constructor(
    public id: number,
    el: HTMLElement,
    theme: Mode,
    fontSize: number,
    update: (info: Partial<Info>) => void,
    smart: boolean,
  ) {
    const term = (this.term = new Terminal({
      theme: themes[theme],
      fontSize,
      fontFamily: 'Menlo, Consolas, "DejaVu Sans Mono", monospace',
      lineHeight: 1.28,
      cursorBlink: true,
      scrollback: 10000,
      allowTransparency: false,
      macOptionIsMeta: true,
      minimumContrastRatio: 4.5,
    }));
    term.loadAddon(this.fit);
    term.loadAddon(this.search);
    term.open(el);
    term.attachCustomKeyEventHandler(
      (e) =>
        !(
          shortcut(e) &&
          [
            "t",
            "f",
            "k",
            "=",
            "+",
            "-",
            "0",
            "1",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8",
            "9",
          ].includes(e.key.toLowerCase())
        ),
    );
    const dimensions = () => ({ cols: term.cols, rows: term.rows });
    term.onResize(() => {
      update({ dimensions: term.cols + " × " + term.rows });
      if (this.live) void invoke("resize", { id, ...dimensions() });
    });
    this.fit.fit();
    this.observer = new ResizeObserver(() => this.fit.fit());
    this.observer.observe(el);
    let ended = false;
    const pending: string[] = [];
    const event = (data: string) => {
      if (!this.token) {
        if (pending.length < 10) pending.push(data);
        return;
      }
      const [key, kind, ...pieces] = data.split(";");
      if (key !== this.token) return;
      const value = pieces.join(";");
      if (kind === "ran") {
        this.remote = /^\s*(?:\/usr\/bin\/)?ssh(?:\s|$)/.test(value);
        this.armed = false;
        update({
          submitted: value,
          ssh: this.remote,
        });
        return;
      }
      if (kind === "done") {
        this.remote = false;
        this.armed = false;
        this.editing = false;
        this.line = "";
        update({
          result: value,
          ssh: false,
          line: "",
          event: "busy",
          seq: ++this.seq,
        });
        return;
      }
      if (!["busy", "edit", "fix", "risk", "ask"].includes(kind)) return;
      this.editing = kind !== "busy";
      this.line = value;
      update({ line: value, event: kind, seq: ++this.seq });
    };
    term.parser.registerOscHandler(777, (data) => {
      event(data);
      return true;
    });
    term.onSelectionChange(() =>
      update({ selection: term.getSelection().slice(0, 4000) }),
    );

    const output = new Channel<ArrayBuffer>();
    output.onmessage = (bytes) => {
      if (this.disposed) return;
      if (!bytes.byteLength) {
        ended = true;
        this.live = false;
        term.writeln("\r\n\x1b[90m[会话已结束，点击 + 新建终端]\x1b[0m");
        update({ status: "已结束", ssh: false });
        void invoke("close", { id });
      } else
        term.write(new Uint8Array(bytes), () => {
          if (!this.disposed) void invoke("ack", { id });
        });
    };
    this.ready = invoke<[string, string]>("start", {
      id,
      ...dimensions(),
      output,
      smart,
    })
      .then(([name, key]) => {
        this.token = key;
        pending.forEach(event);
        if (this.disposed || ended) {
          void invoke("close", { id });
          return;
        }
        this.live = true;
        update({
          name,
          status: "已连接",
          dimensions: term.cols + " × " + term.rows,
        });
        void invoke("resize", { id, ...dimensions() });
      })
      .catch((e) => {
        if (!this.disposed) {
          update({ status: "启动失败" });
          term.writeln("无法启动本地终端：" + String(e));
        }
      });
    this.queue = this.ready;
    const send = (data: Uint8Array) => {
      this.queue = this.queue
        .then(async () => {
          for (
            let offset = 0;
            offset < data.length && this.live;
            offset += 8192
          ) {
            await invoke("input", {
              id,
              data: Array.from(data.subarray(offset, offset + 8192)),
            });
          }
        })
        .catch((e) => {
          if (!this.disposed) term.writeln("\r\n输入失败：" + String(e));
        });
    };
    const encoder = new TextEncoder();
    let confirmed: string | null = null;
    const syncPrompt = () => {
      if (!this.remote) return;
      const row = this.visibleLine();
      const line = row ?? "";
      if (this.editing === (row !== null) && this.line === line) return;
      this.line = line;
      this.editing = row !== null;
      confirmed = null;
      update({ event: this.editing ? "edit" : "busy", line, seq: ++this.seq });
    };
    for (const final of ["h", "l"])
      term.parser.registerCsiHandler({ prefix: "?", final }, (params) => {
        if (this.remote && params.includes(2004)) {
          this.armed = final === "h";
          this.pendingInput = false;
          if (!this.armed) syncPrompt();
        }
        return false;
      });
    term.onWriteParsed(() => {
      if (!this.remote) return;
      this.pendingInput = false;
      syncPrompt();
    });
    const startDraft = (data: string) => {
      if (!this.remote || this.pendingInput || this.visibleLine() !== "")
        return false;
      const plain = singleInput(data);
      if (!plain || !chinese(plain)) return false;
      return !window.dispatchEvent(
        new CustomEvent("ssh-draft", {
          cancelable: true,
          detail: { id, text: plain },
        }),
      );
    };
    // WebKit may apply the default paste to the newly focused draft as well.
    term.textarea?.addEventListener(
      "paste",
      (e) => {
        if (
          this.remote &&
          startDraft(e.clipboardData?.getData("text/plain") ?? "")
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
    term.onData((data) => {
      if (this.remote && this.armed) {
        if (startDraft(data)) return;
        const row = this.visibleLine();
        if (
          data === "\r" ||
          data === "\n" ||
          data === "\x03" ||
          data === "\x04"
        ) {
          if (
            !this.pendingInput &&
            row &&
            (data === "\r" || data === "\n") &&
            !sensitive(row) &&
            correct(row, true) &&
            confirmed !== row
          ) {
            confirmed = row;
            update({ event: "fix", line: row, seq: ++this.seq });
            return;
          }
          this.armed = false;
          syncPrompt();
        } else {
          this.pendingInput = true;
          confirmed = null;
        }
      }
      send(encoder.encode(data));
    });
    term.onBinary((data) =>
      send(Uint8Array.from(data, (c) => c.charCodeAt(0))),
    );
  }
  dispose() {
    this.disposed = true;
    if (this.live) void invoke("close", { id: this.id });
    this.live = false;
    this.observer.disconnect();
    this.term.dispose();
  }
}
