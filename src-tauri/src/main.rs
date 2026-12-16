#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use std::{
    collections::HashMap,
    io::{Read, Write},
    sync::{mpsc, Mutex},
    thread,
};
use tauri::{
    ipc::{Channel, Response},
    Manager, State,
};

mod ai;
mod zsh;
use std::os::fd::{AsRawFd, FromRawFd};
struct Session {
    pid: i32,
    dir: Option<tempfile::TempDir>,
    stop: mpsc::Sender<()>,
    master: Box<dyn MasterPty + Send>,
    input: mpsc::SyncSender<Vec<u8>>,

    credit: mpsc::SyncSender<()>,
}
impl Drop for Session {
    fn drop(&mut self) {
        let _ = self.stop.send(());
    }
}
type Sessions = Mutex<HashMap<u32, Session>>;
fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
fn size(cols: u16, rows: u16) -> PtySize {
    PtySize {
        cols: cols.max(2),
        rows: rows.max(1),
        pixel_width: 0,
        pixel_height: 0,
    }
}

fn shell() -> (String, CommandBuilder) {
    let path = String::from("/bin/zsh");
    let mut cmd = CommandBuilder::new(&path);
    #[cfg(unix)]
    {
        cmd.arg("-l");
        if std::env::var_os("LANG").is_none() {
            cmd.env("LANG", "en_US.UTF-8");
        }
    }

    if let Some(home) = std::env::home_dir() {
        cmd.cwd(home);
    }
    cmd.env("TERM", "xterm-256color");
    cmd.env("COLORTERM", "truecolor");
    cmd.env("TERM_PROGRAM", "ZhiTerm");
    (
        std::path::Path::new(&path)
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .into_owned(),
        cmd,
    )
}

// Keep terminal bytes intact across UTF-8 and ANSI escape boundaries.
fn spawn(
    cmd: CommandBuilder,
    dims: PtySize,
    mut send: impl FnMut(Vec<u8>) -> bool + Send + 'static,
) -> Result<Session, String> {
    let pair = native_pty_system().openpty(dims).map_err(err)?;
    // Duplicate the Mac PTY directly. portable-pty's default writer appends
    // a newline on drop, which can submit unfinished input during teardown.
    let fd = pair.master.as_raw_fd().ok_or("无法获取终端描述符")?;
    let dup = || {
        let n = unsafe { libc::fcntl(fd, libc::F_DUPFD_CLOEXEC, 3) };
        if n < 0 {
            Err(err(std::io::Error::last_os_error()))
        } else {
            Ok(unsafe { std::fs::File::from_raw_fd(n) })
        }
    };
    let mut reader = dup()?;
    let mut writer = dup()?;
    let mut child = pair.slave.spawn_command(cmd).map_err(err)?;
    drop(pair.slave);
    let pid = child.process_id().unwrap_or(0) as i32;
    let (stop, shut) = mpsc::channel();
    let closed = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
    let closing = closed.clone();
    thread::spawn(move || {
        use std::time::Duration;
        loop {
            if !matches!(child.try_wait(), Ok(None)) {
                break;
            }
            if !matches!(
                shut.recv_timeout(Duration::from_millis(250)),
                Err(mpsc::RecvTimeoutError::Timeout)
            ) {
                closing.store(true, std::sync::atomic::Ordering::Release);
                let _ = child.kill();
                let _ = child.wait();
                break;
            }
        }
    });
    let (input, rx) = mpsc::sync_channel::<Vec<u8>>(256);
    thread::spawn(move || {
        for bytes in rx {
            if writer.write_all(&bytes).is_err() {
                break;
            }
        }
    });
    // Bound outstanding WebView writes even when a program floods stdout.
    let (credit, ready) = mpsc::sync_channel(32);
    for _ in 0..32 {
        credit.send(()).unwrap();
    }
    thread::spawn(move || {
        let mut buf = [0u8; 16384];
        while ready.recv().is_ok() {
            let n = loop {
                if closed.load(std::sync::atomic::Ordering::Acquire) {
                    return;
                }
                let mut p = libc::pollfd {
                    fd: reader.as_raw_fd(),
                    events: libc::POLLIN,
                    revents: 0,
                };
                if unsafe { libc::poll(&mut p, 1, 400) } == 0 {
                    continue;
                }
                match reader.read(&mut buf) {
                    Ok(n) => break n,
                    Err(e) if e.kind() == std::io::ErrorKind::Interrupted => continue,
                    Err(_) => break 0,
                }
            };
            if !send(buf[..n].to_vec()) || n == 0 {
                break;
            }
        }
    });
    Ok(Session {
        master: pair.master,
        input,
        pid,
        dir: None,
        stop,
        credit,
    })
}

#[tauri::command]
fn start(
    id: u32,
    cols: u16,
    rows: u16,
    output: Channel<Response>,
    state: State<Sessions>,
    smart: bool,
) -> Result<(String, String), String> {
    let (name, mut cmd) = shell();
    let dir = if smart {
        Some(zsh::setup(&mut cmd).map_err(err)?)
    } else {
        None
    };
    let token = dir
        .as_ref()
        .map(|d| d.path().file_name().unwrap().to_string_lossy().into_owned())
        .unwrap_or_default();
    let mut session = spawn(cmd, size(cols, rows), move |bytes| {
        output.send(Response::new(bytes)).is_ok()
    })?;
    session.dir = dir;
    state.lock().map_err(err)?.insert(id, session);
    Ok((name, token))
}
#[tauri::command]
async fn input(id: u32, data: Vec<u8>, state: State<'_, Sessions>) -> Result<(), String> {
    let tx = state
        .lock()
        .map_err(err)?
        .get(&id)
        .ok_or("会话已关闭")?
        .input
        .clone();
    tauri::async_runtime::spawn_blocking(move || tx.send(data).map_err(err))
        .await
        .map_err(err)?
}
#[tauri::command]
fn fill(id: u32, line: String, state: State<Sessions>) -> Result<(), String> {
    if line.is_empty()
        || line.len() > 4096
        || line.chars().any(|c| {
            c.is_control()
                || matches!(c,'\u{2028}'|'\u{2029}'|'\u{202a}'..='\u{202e}'|'\u{2066}'..='\u{2069}')
        })
    {
        return Err("请使用单行可见命令".into());
    }
    let map = state.lock().map_err(err)?;
    let s = map.get(&id).ok_or("会话已关闭")?;
    if s.master.process_group_leader() != Some(s.pid) {
        return Err("请先返回本地命令提示符".into());
    }
    let dir = s.dir.as_ref().ok_or("原生模式请自行复制")?;
    std::fs::write(dir.path().join("next"), format!("{line}\n")).map_err(err)?;
    s.input.try_send(vec![24, 7]).map_err(err)
}
#[tauri::command]
fn busy(id: Option<u32>, state: State<Sessions>) -> bool {
    state.lock().unwrap().iter().any(|(key, s)| {
        id.is_none_or(|i| i == *key) && s.master.process_group_leader() != Some(s.pid)
    })
}
#[tauri::command]
fn ack(id: u32, state: State<Sessions>) {
    if let Some(s) = state.lock().unwrap().get(&id) {
        let _ = s.credit.try_send(());
    }
}
#[tauri::command]
fn resize(id: u32, cols: u16, rows: u16, state: State<Sessions>) -> Result<(), String> {
    if let Some(s) = state.lock().map_err(err)?.get(&id) {
        s.master.resize(size(cols, rows)).map_err(err)?;
    }
    Ok(())
}
#[tauri::command]
fn close(id: u32, state: State<Sessions>) {
    state.lock().unwrap().remove(&id);
}
fn valid_alias(s: &str) -> bool {
    !s.is_empty()
        && !s.starts_with('-')
        && s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
}
fn aliases(text: &str) -> Vec<String> {
    let mut names = Vec::new();
    for line in text.lines() {
        let mut parts = line.split('#').next().unwrap_or("").split_whitespace();
        if parts.next().is_some_and(|v| v.eq_ignore_ascii_case("Host")) {
            for part in parts.filter(|v| valid_alias(v)) {
                if !names.iter().any(|v| v == part) {
                    names.push(part.to_string());
                }
            }
        }
    }
    names
}
#[tauri::command]
fn ssh_aliases() -> Vec<String> {
    std::env::home_dir()
        .and_then(|p| std::fs::read_to_string(p.join(".ssh/config")).ok())
        .map(|text| aliases(&text))
        .unwrap_or_default()
}
#[test]
fn ssh_names_only() {
    assert_eq!(
        aliases("Host example-host test *.org !skip # example\nHostName example.com\nhost -evil example-host"),
        ["example-host", "test"]
    );
}
fn main() {
    tauri::Builder::default()
        .manage(Sessions::default())
        .invoke_handler(tauri::generate_handler![
            start,
            input,
            ack,
            resize,
            close,
            busy,
            fill,
            ai::ask,
            ai::secret,
            ssh_aliases,
            ai::local_model_preference,
            ai::models
        ])
        .on_window_event(|w, event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                w.state::<Sessions>().lock().unwrap().clear();
                ai::shutdown();
            }
        })
        .run(tauri::generate_context!())
        .expect("无法启动知令");
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::time::Duration;
    fn test_shell() -> (Session, mpsc::Receiver<Vec<u8>>) {
        let (tx, rx) = mpsc::channel();
        let mut cmd = CommandBuilder::new("/bin/sh");
        cmd.env("PS1", "READY> ");
        cmd.env("ENV", "/dev/null");
        let s = spawn(cmd, size(80, 24), move |data| tx.send(data).is_ok()).unwrap();
        until(&s, &rx, "READY> ");
        (s, rx)
    }
    fn until(s: &Session, rx: &mpsc::Receiver<Vec<u8>>, target: &str) {
        let mut buf = vec![];
        while !String::from_utf8_lossy(&buf).contains(target) {
            let bytes = rx.recv_timeout(Duration::from_secs(4)).unwrap_or_else(|_| {
                panic!("waiting for {target}: {}", String::from_utf8_lossy(&buf))
            });
            assert!(!bytes.is_empty());
            buf.extend(bytes);
            s.credit.send(()).unwrap();
        }
    }
    #[test]
    fn interactive_python_vim() {
        let (s, rx) = test_shell();
        s.input.send(b"/usr/bin/python3 -I -q\r".to_vec()).unwrap();
        until(&s, &rx, ">>> ");
        s.input.send(b"print('PY-'+str(7*6))\r".to_vec()).unwrap();
        until(&s, &rx, "\r\nPY-42\r\n");
        s.input.send(vec![4]).unwrap();
        until(&s, &rx, "READY> ");
        s.input
            .send(b"TERM=xterm-256color /usr/bin/vim -Nu NONE -n -i NONE -X\r".to_vec())
            .unwrap();
        until(&s, &rx, "\x1b[?1049h");
        s.input.send(b":q!\r".to_vec()).unwrap();
        until(&s, &rx, "READY> ");
    }
    #[test]
    fn no_echo_and_bulk_output() {
        let (s, rx) = test_shell();
        s.input
            .send(b"stty -echo; printf 'HID%s>' DEN; read val; stty echo\r".to_vec())
            .unwrap();
        until(&s, &rx, "HIDDEN>");
        s.input.send(b"dummy-input\r".to_vec()).unwrap();
        let mut buf = vec![];
        while !buf.ends_with(b"READY> ") {
            let b = rx.recv_timeout(Duration::from_secs(5)).unwrap();
            assert!(!b.is_empty());
            buf.extend(b);
            s.credit.send(()).unwrap();
        }
        assert!(!String::from_utf8_lossy(&buf).contains("dummy-input"));
        s.input
            .send(b"awk 'BEGIN{for(i=1;i<=30000;i++)print i}'\r".to_vec())
            .unwrap();
        buf.clear();
        while !buf.ends_with(b"READY> ") {
            let b = rx.recv_timeout(Duration::from_secs(5)).unwrap();
            assert!(!b.is_empty());
            buf.extend(b);
            s.credit.send(()).unwrap();
        }
        let expected: String = (1..=30000).map(|i| format!("{i}\r\n")).collect();
        assert!(String::from_utf8_lossy(&buf).contains(&expected));
    }
    #[test]
    fn unicode_resize_and_eof() {
        let (s, rx) = test_shell();
        s.master.resize(size(106, 33)).unwrap();
        s.input
            .send("echo 知令; stty size\r".as_bytes().into())
            .unwrap();
        until(&s, &rx, "\r\n知令\r\n33 106");
        s.input.send(b"exit\r".to_vec()).unwrap();
        while !rx.recv_timeout(Duration::from_secs(3)).unwrap().is_empty() {}
    }
    #[test]
    fn streaming_interrupt_and_isolation() {
        let (a, ra) = test_shell();
        let (b, rb) = test_shell();
        a.input
            .send(b"export ZT_CHECK=busy; sh -c 'echo first; exec sleep 30'\r".to_vec())
            .unwrap();
        until(&a, &ra, "\r\nfirst\r\n");
        b.input.send(b"echo ${ZT_CHECK:-idle}\r".to_vec()).unwrap();
        until(&b, &rb, "\r\nidle\r\n");
        a.input.send(vec![3]).unwrap();
        until(&a, &ra, "READY> ");
    }
}

#[cfg(test)]
#[test]
fn zsh_editor() {
    let (_, mut cmd) = shell();
    let home = tempfile::tempdir().unwrap();
    cmd.env("HOME", home.path());
    let dir = zsh::setup(&mut cmd).unwrap();
    let (tx, rx) = mpsc::channel();
    let s = spawn(cmd, size(100, 30), move |b| tx.send(b).is_ok()).unwrap();
    let until = |target: &str| {
        let mut buf = vec![];
        while !String::from_utf8_lossy(&buf).contains(target) {
            let b = rx
                .recv_timeout(std::time::Duration::from_secs(3))
                .unwrap_or_else(|_| {
                    panic!("expected {target}: {:?}", String::from_utf8_lossy(&buf))
                });
            assert!(!b.is_empty());
            buf.extend(b);
            s.credit.send(()).unwrap();
        }
    };
    until(";edit;");
    s.input.send("查看内存\r".as_bytes().into()).unwrap();
    until(";ask;查看内存");
    std::fs::write(dir.path().join("next"), "echo 你好\n").unwrap();
    s.input.send(vec![24, 7]).unwrap();
    until(";edit;echo 你好");
    s.input.send(vec![13]).unwrap();
    until("\x07你好\r\n");
    s.input
        .send("echo 'hello\r中文续行'\r".as_bytes().into())
        .unwrap();
    until("hello\r\n中文续行\r\n");
    s.input.send(b"gti status\r".to_vec()).unwrap();
    until(";fix;gti status");
    s.input.send(vec![3]).unwrap();
    until(";edit;");
    s.input.send(b"/bin/rm -i no-such-file\n".to_vec()).unwrap();
    until(";risk;");
}

#[test]
#[ignore = "Uses the local SSH alias supplied in ZHITERM_TEST_HOST"]
fn ssh_roundtrip() {
    let alias = std::env::var("ZHITERM_TEST_HOST").unwrap();
    assert!(valid_alias(&alias));
    let (_, mut cmd) = shell();
    let dir = zsh::setup(&mut cmd).unwrap();
    let (tx, rx) = mpsc::channel();
    let s = spawn(cmd, size(110, 33), move |b| tx.send(b).is_ok()).unwrap();
    let wait = |target: &str| {
        let mut buf = Vec::new();
        for _ in 0..256 {
            let b = rx
                .recv_timeout(std::time::Duration::from_secs(12))
                .expect("PTY timeout");
            assert!(!b.is_empty());
            buf.extend(b);
            s.credit.send(()).unwrap();
            if String::from_utf8_lossy(&buf).contains(target) {
                return;
            }
        }
        panic!("missing marker {target}");
    };
    wait(";edit;");
    let line=format!("ssh -tt -o BatchMode=yes -o StrictHostKeyChecking=yes -o ClearAllForwardings=yes -o ConnectTimeout=8 {alias} 'test -t 0 && uname -s && stty size && echo 知令 && sleep 1 && echo DONE'");
    std::fs::write(dir.path().join("next"), format!("{line}\n")).unwrap();
    s.input.send(vec![24, 7]).unwrap();
    wait(";edit;ssh -tt");
    s.input.send(vec![13]).unwrap();
    wait("Linux\r\n33 110\r\n知令\r\n");
    assert_ne!(s.master.process_group_leader(), Some(s.pid));
    wait(";done;0");
    s.input.send(b"echo 'local-'ok\r".to_vec()).unwrap();
    wait("local-ok\r\n");
}
