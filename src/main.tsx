import { confirmAction } from "./confirm";
import { useLayoutEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  X,
  Sun,
  Moon,
  Search,
  ChevronUp,
  ChevronDown,
  Terminal,
  Monitor,
  Settings2,
  Minus,
  Eraser,
  SquareTerminal,
  Columns2,
  PanelRight,
  Server,
  Shield,
} from "lucide-react";
import { Shell, themes, shortcut, mac, type Info, type Mode } from "./terminal";
import "./style.css";
import { sessions } from "./terminal";
import { Assist, Side, useConfig, initial, type Tab } from "./assistant";
import { sensitive, chinese } from "./knowledge";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

const mod = mac ? "⌘" : "Ctrl ⇧ ";
let serial = 1;
const newTab = (smart = true): Tab => ({
  smart,
  ssh: false,
  line: "",
  event: "",
  result: "",
  submitted: "",
  seq: 0,
  selection: "",
  recent: [],
  id: serial++,
  name: "本地终端",
  status: "启动中",
  dimensions: "",
});

function Pane({
  id,
  active,
  smart,
  slot,
  mode,
  size,
  update,
}: {
  id: number;
  active: boolean;
  smart: boolean;
  slot: number;
  mode: Mode;
  size: number;
  update: (info: Partial<Info>) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const shell = new Shell(id, ref.current!, mode, size, update, smart);
    sessions.set(id, shell);
    return () => {
      sessions.delete(id);
      shell.dispose();
    };
  }, []);
  useLayoutEffect(() => {
    const s = sessions.get(id)!;
    s.term.options.theme = themes[mode];
    s.term.options.fontSize = size;
    s.fit.fit();
    if (active) s.term.focus();
  }, [mode, size, active]);
  return (
    <div
      className="pane"
      style={{
        visibility: slot >= 0 ? "visible" : "hidden",
        left: slot === 2 ? "calc(50% + 12px)" : undefined,
        right: slot === 1 ? "calc(50% + 4px)" : undefined,
      }}
      onContextMenu={(e) => {
        const text = sessions.get(id)?.term.getSelection().slice(0, 4000);
        if (text) {
          e.preventDefault();
          window.dispatchEvent(
            new CustomEvent("explain-output", { detail: { id, text } }),
          );
        }
      }}
      ref={ref}
    />
  );
}
function App() {
  const [done, mark] = useState<number[]>(() =>
    JSON.parse(localStorage.progress || "[]"),
  );
  useLayoutEffect(() => {
    localStorage.progress = JSON.stringify(done);
  }, [done]);
  function toggleLesson(i: number) {
    mark((prev) =>
      prev.includes(i) ? prev.filter((n) => n !== i) : [...prev, i],
    );
  }

  const [tabs, setTabs] = useState(() => [newTab()]);
  const [id, select] = useState(1);
  const [pair, split] = useState<number[]>([]);
  const [page, open] = useState(localStorage.page ?? "问答");
  const [width, resize] = useState(Number(localStorage.width) || 350);
  const [config, save] = useConfig();
  const [panel, show] = useState("");
  const [host, remote] = useState("");
  const [aliases, setAliases] = useState<string[]>([]);
  useLayoutEffect(() => {
    if (panel === "ssh")
      void invoke<string[]>("ssh_aliases")
        .then(setAliases)
        .catch(() => setAliases([]));
  }, [panel]);
  const [mode, theme] = useState<Mode>(
    localStorage.mode === "light" ? "light" : "dark",
  );
  const [size, font] = useState(Number(localStorage.font) || 15);
  const [query, setQuery] = useState("");
  const [miss, setMiss] = useState(false);
  const current = tabs.find((t) => t.id === id)!;
  const session = () => sessions.get(id);
  const zoom = (value: number) => font(Math.max(11, Math.min(28, value)));
  const focus = () => session()?.term.focus();
  function dismiss() {
    show("");
    focus();
  }
  function switchTo(i: number) {
    show("");
    if (!pair.includes(i)) split([]);
    select(i);
    sessions.get(i)?.term.focus();
  }
  function add(smart = true, dual = false) {
    const tab = newTab(smart);
    setTabs((old) => [...old, tab]);
    switchTo(tab.id);
    if (dual) split([id, tab.id]);
  }
  const latest = useRef({ tabs, id, pair });
  latest.current = { tabs, id, pair };
  const closing = useRef(false);
  async function remove(i: number) {
    if (closing.current) return;
    closing.current = true;
    try {
      await doRemove(i);
    } finally {
      closing.current = false;
    }
  }
  async function doRemove(i: number) {
    const running = await invoke<boolean>("busy", { id: i });
    if (
      (running || latest.current.tabs.find((t) => t.id === i)?.line) &&
      !(await confirmAction(
        "会话有未提交的内容或正在运行的程序，仍要结束会话吗？",
        "结束会话",
      ))
    )
      return;
    const { tabs, id, pair } = latest.current;
    if (!tabs.some((t) => t.id === i)) return;

    if (pair.includes(i)) split([]);

    if (tabs.length === 1) {
      const t = newTab();
      setTabs([t]);
      switchTo(t.id);
      return;
    }
    const rest = tabs.filter((t) => t.id !== i);
    setTabs(rest);
    if (id === i) {
      show("");
      select(rest[Math.max(0, tabs.findIndex((t) => t.id === id) - 1)].id);
    }
  }
  function find(back = false, q = query) {
    const s = session();
    if (!s) return;
    if (!q) {
      s.term.clearSelection();
      setMiss(false);
      return;
    }
    setMiss(!(back ? s.search.findPrevious(q) : s.search.findNext(q)));
  }
  useLayoutEffect(() => {
    const unlisten = getCurrentWindow().onCloseRequested(async (e) => {
      if (
        (latest.current.tabs.some((t) => t.line) ||
          (await invoke<boolean>("busy", { id: null }))) &&
        !(await confirmAction(
          "还有未提交的内容或前台程序，确认关闭所有终端吗？",
          "全部关闭",
        ))
      )
        e.preventDefault();
    });
    return () => {
      void unlisten.then((f) => f());
    };
  }, []);
  useLayoutEffect(() => {
    localStorage.page = page;
    localStorage.width = width;
    localStorage.mode = mode;
    localStorage.font = size;
    document
      .querySelector(".selected")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    function keys(e: KeyboardEvent) {
      if (e.isComposing || document.querySelector("dialog[open]")) return;
      const k = e.key.toLowerCase();
      if (panel && k === "escape") dismiss();
      else if (e.ctrlKey && k === "tab")
        switchTo(
          tabs[
            (tabs.indexOf(current) + (e.shiftKey ? -1 : 1) + tabs.length) %
              tabs.length
          ].id,
        );
      else if (shortcut(e)) {
        if (k === "t") add(!e.shiftKey);
        else if (k === "d") pair.length ? split([]) : add(true, true);
        else if (k === "b") open(page ? "" : "问答");
        else if (k === ",") open("设置");
        else if (k === "f") show("search");
        else if (k === "k") session()?.term.clear();
        else if (k === "=" || k === "+") zoom(size + 1);
        else if (k === "-") zoom(size - 1);
        else if (k === "0") zoom(15);
        else if (/^[1-9]$/.test(k) && tabs[+k - 1]) switchTo(tabs[+k - 1].id);
        else return;
      } else return;
      e.preventDefault();
      e.stopPropagation();
    }
    window.addEventListener("keydown", keys, true);
    return () => window.removeEventListener("keydown", keys, true);
  });
  return (
    <main className={mode}>
      <header>
        <strong>
          <SquareTerminal size={21} />
          知令
        </strong>
        <nav>
          {tabs.map((t) => (
            <div
              key={t.id}
              className={"tab " + (id === t.id ? "selected" : "")}
            >
              <button onClick={() => switchTo(t.id)}>
                <Terminal size={16} />
                {t.ssh ? "SSH" : t.name} {t.id}
              </button>
              <button title="关闭会话" onClick={() => remove(t.id)}>
                <X size={14} />
              </button>
            </div>
          ))}
        </nav>
        <button title={"新建终端 " + mod + "T"} onClick={() => add()}>
          <Plus size={19} />
        </button>
        <aside>
          <button title="新建原生 zsh · ⌘⇧T" onClick={() => add(false)}>
            <Shield size={16} />
          </button>
          <button
            title="SSH 连接"
            onClick={() => show(panel === "ssh" ? "" : "ssh")}
          >
            <Server size={16} />
          </button>
          <button
            title="切换分屏 · ⌘D"
            onClick={() => (pair.length ? split([]) : add(true, true))}
          >
            <Columns2 size={17} />
          </button>
          <button
            title={"搜索 " + mod + "F"}
            onClick={() => {
              setMiss(false);
              show(panel === "search" ? "" : "search");
            }}
          >
            <Search size={17} />
          </button>
          <button
            title={"清屏 " + mod + "K"}
            onClick={() => {
              session()?.term.clear();
              dismiss();
            }}
          >
            <Eraser size={17} />
          </button>
          <button
            title="切换明暗主题"
            onClick={() => theme(mode === "dark" ? "light" : "dark")}
          >
            {mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            title="终端设置"
            onClick={() => show(panel === "settings" ? "" : "settings")}
          >
            <Settings2 size={18} />
          </button>
          <button
            title="知令助手 · ⌘B"
            className={page ? "on" : ""}
            onClick={() => open(page ? "" : "问答")}
          >
            <PanelRight size={18} />
          </button>
        </aside>
      </header>
      <div className="workspace">
        <div className="stage">
          <section
            onPointerDown={(e) => {
              show("");
              const rect = e.currentTarget.getBoundingClientRect();
              if (pair.length)
                switchTo(pair[Number(e.clientX > rect.left + rect.width / 2)]);
              else focus();
            }}
          >
            {pair.length > 0 && (
              <div
                className="divider"
                style={{
                  borderTopColor:
                    id === pair[0] ? "var(--accent)" : "var(--line)",
                }}
              />
            )}
            {tabs.map((t) => (
              <Pane
                key={t.id}
                id={t.id}
                smart={t.smart}
                slot={
                  pair.length
                    ? pair.includes(t.id)
                      ? pair.indexOf(t.id) + 1
                      : -1
                    : t.id === id
                      ? 0
                      : -1
                }
                active={t.id === id}
                mode={mode}
                size={size}
                update={(patch) =>
                  setTabs((old) =>
                    old.map((o) => {
                      if (o.id !== t.id) return o;
                      const { submitted: line, ...info } = patch;
                      const recent =
                        line &&
                        !sensitive(line) &&
                        !chinese(line) &&
                        !line.startsWith(" ")
                          ? [line, ...o.recent.filter((x) => x !== line)].slice(
                              0,
                              50,
                            )
                          : o.recent;
                      return { ...o, ...info, recent };
                    }),
                  )
                }
              />
            ))}
          </section>
          {tabs.map((t) => (
            <Assist
              active={t.id === id}
              t={t}
              key={t.id}
              c={config}
              open={open}
            />
          ))}
        </div>
        <div
          className="rail"
          style={{ width, display: page ? "flex" : "none" }}
        >
          <div
            className="handle"
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(Math.min(570, Math.max(305, innerWidth - e.clientX)));
            }}
          />
          {tabs.map((t) => (
            <div
              key={t.id}
              style={{
                display: t.id === id ? "flex" : "none",
                flex: 1,
                minWidth: 0,
              }}
            >
              <Side
                done={done}
                toggleLesson={toggleLesson}
                t={t}
                c={config}
                save={save}
                page={page}
                open={open}
              />
            </div>
          ))}
        </div>
      </div>
      {panel === "ssh" && (
        <article>
          <Server size={16} />
          <input
            autoFocus
            list="ssh-aliases"
            placeholder="用户名@主机 或 SSH 别名"
            value={host}
            onChange={(e) => remote(e.target.value)}
          />
          <datalist id="ssh-aliases">
            {aliases.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          {aliases.length > 0 && (
            <select
              aria-label="本机 SSH 配置"
              value={aliases.includes(host) ? host : ""}
              onChange={(e) => remote(e.target.value)}
            >
              <option value="">本机配置</option>
              {aliases.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          )}
          <button
            className="primary"
            disabled={
              !current.smart ||
              current.ssh ||
              current.status !== "已连接" ||
              !/^[a-z0-9_][a-z0-9@._:-]*$/i.test(host)
            }
            onClick={async () => {
              if (
                current.line &&
                !(await confirmAction("替换正在编辑的内容？"))
              )
                return;
              sessions
                .get(id)
                ?.fill("ssh " + host)
                .then(dismiss)
                .catch((e) => confirmAction(String(e)));
            }}
          >
            填入 SSH 命令
          </button>
          <button onClick={dismiss}>
            <X />
          </button>
        </article>
      )}
      {panel === "search" && (
        <article>
          <Search size={17} />
          <input
            autoFocus
            placeholder="搜索终端输出"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              find(false, e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing)
                find(e.shiftKey);
            }}
          />
          {miss && <small>无匹配</small>}
          <button title="上一项" onClick={() => find(true)}>
            <ChevronUp />
          </button>
          <button title="下一项" onClick={() => find()}>
            <ChevronDown />
          </button>
          <button title="收起" onClick={dismiss}>
            <X />
          </button>
        </article>
      )}
      {panel === "settings" && (
        <article className="settings">
          <div>
            <b>终端设置</b>
            <button onClick={dismiss}>
              <X />
            </button>
          </div>
          <div>
            字号
            <span />
            <button onClick={() => zoom(size - 1)}>
              <Minus />
            </button>
            <button onClick={() => zoom(15)} title="恢复默认">
              {size}
            </button>
            <button onClick={() => zoom(size + 1)}>
              <Plus />
            </button>
          </div>
          <button
            onClick={() => {
              open("设置");
              show("");
            }}
          >
            模型与 API 设置
          </button>
          <hr />
          <div>
            智能输入<kbd>⌘ J</kbd>
          </div>
          <div>
            切换分屏<kbd>⌘ D</kbd>
          </div>
          <div>
            收起助手<kbd>⌘ B</kbd>
          </div>
          <div>
            新建终端<kbd>{mod}T</kbd>
          </div>
          <div>
            切换标签<kbd>Ctrl Tab</kbd>
          </div>
          <div>
            搜索输出<kbd>{mod}F</kbd>
          </div>
          <div>
            清空屏幕<kbd>{mod}K</kbd>
          </div>
          <div>
            中断程序<kbd>Ctrl C</kbd>
          </div>
        </article>
      )}
      <footer>
        <i className={current.status === "已连接" ? "online" : ""} />
        {current.status}
        <em />
        <Monitor size={14} />
        {current.ssh ? "SSH 会话" : current.smart ? "智能终端" : "原生终端"}
        <em />
        {current.name}
        <span />
        {current.dimensions}
        <em />
        UTF-8
        <em />
        知令 1.0.5
      </footer>
    </main>
  );
}
async function startApp() {
  // A changed per-user preference applies once. Subsequent UI choices take priority.
  const name = await invoke<string | null>("local_model_preference").catch(
    () => null,
  );
  if (name && localStorage.importedModel !== name) {
    const current = JSON.parse(localStorage.ai || "null") || initial;
    localStorage.ai = JSON.stringify({ ...current, kind: "本地", local: name });
    localStorage.importedModel = name;
  }
  createRoot(document.getElementById("root")!).render(<App />);
}
void startApp();
