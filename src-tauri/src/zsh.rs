use portable_pty::CommandBuilder;
use std::fs;
use tempfile::TempDir;
pub fn setup(cmd: &mut CommandBuilder) -> std::io::Result<TempDir> {
    let dir = tempfile::Builder::new().prefix("zhiterm-").tempdir()?;
    let root = dir.path();
    cmd.env("ZDOTDIR", root);
    cmd.env(
        "ZT_ORIGINAL",
        std::env::var_os("ZDOTDIR").unwrap_or_default(),
    );
    for name in [".zshenv", ".zprofile", ".zshrc", ".zlogin"] {
        let mut script = String::new();
        if name == ".zshenv" {
            script.push_str(r#"typeset -g _zt_dir="$ZDOTDIR" _zt_id="${ZDOTDIR:t}" _zt_user="${ZT_ORIGINAL:-$HOME}"
unset ZT_ORIGINAL
"#);
        }
        script.push_str("ZDOTDIR=$_zt_user\n");
        script.push_str(&format!(
            "[[ ! -r \"$ZDOTDIR/{name}\" ]] || source \"$ZDOTDIR/{name}\"\n"
        ));
        if name == ".zlogin" {
            script.push_str(include_str!("integration.zsh"))
        } else {
            script.push_str("_zt_user=${ZDOTDIR:-$HOME}\nZDOTDIR=$_zt_dir\n");
        }
        fs::write(root.join(name), script)?;
    }
    Ok(dir)
}
