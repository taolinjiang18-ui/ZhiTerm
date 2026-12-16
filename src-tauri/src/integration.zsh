# Keep ordinary editing and completion in zle. Don't watch arbitrary PTY keystrokes.
autoload -Uz add-zle-hook-widget add-zsh-hook
typeset -g _zt_last='' _zt_confirm=''
_zt_emit() {
  if [[ "$2" == *[[:cntrl:]]* || ${#2} -gt 1500 ]]; then
    _zt_emit busy ''
    return 0
  fi
  builtin print -rn -- $'\e]777;'"${_zt_id};$1;$2"$'\a' > /dev/tty
}
_zt_init() {
  [[ $CONTEXT == start && -z $PREBUFFER ]] || { _zt_emit busy ''; return 0; }
  _zt_confirm=''

  _zt_last=''
  _zt_emit edit "$BUFFER"
}
_zt_update() {
  [[ $CONTEXT == start && -z $PREBUFFER ]] || { _zt_emit busy ''; return 0; }
  if [[ "$_zt_last" != "$BUFFER" ]]; then
    _zt_last="$BUFFER"
    _zt_confirm=''

    _zt_emit edit "$BUFFER"
  fi
}
_zt_finish() { _zt_emit busy '' }
_zt_replace() {
  [[ $CONTEXT == start && -z $PREBUFFER ]] || { _zt_emit busy ''; return 0; }
  local next
  if [[ -s "$_zt_dir/next" ]] && IFS= read -r next < "$_zt_dir/next"; then
    : >| "$_zt_dir/next"
    BUFFER="$next"
    CURSOR=${#BUFFER}
  fi
}
_zt_accept() {
  [[ $CONTEXT == start && -z $PREBUFFER ]] || { zle .accept-line; return; }
  if [[ "$BUFFER" != "$_zt_confirm" ]]; then
    if [[ "$BUFFER" =~ '(^|[;&|()[:space:]])(/(usr/)?s?bin/)?(sudo|rm|rmdir|dd|mkfs|shutdown|reboot|diskutil|chmod|chown|killall|truncate|eval)([[:space:]]|$)|git[[:space:]]+(clean|reset|push)|(^|[^>])>[^>]|[|][[:space:]]*(ba|z)?sh([[:space:]]|$)' ]]; then
      _zt_confirm="$BUFFER"
      _zt_emit risk "$BUFFER"
      zle -M '请核对目标及影响，再按回车执行，Ctrl+C 取消'
      return
    fi
    if [[ "$BUFFER" =~ '^[[:space:]]*[一-鿿]' && "$BUFFER" != *[[:cntrl:]]* && ${#BUFFER} -le 1500 ]]; then
      _zt_emit ask "$BUFFER"
      return
    fi
    if [[ "$BUFFER" =~ '^[[:space:]]*(gti|git[[:space:]]+(statsu|upload|comit)|sl|lss|ls-la|ls-l|cd\.\.|mkidr|pyhton|doker|grepp|bre[w]w|cta|pwwd)([[:space:]]|$)' ]]; then
      _zt_confirm="$BUFFER"
      _zt_emit fix "$BUFFER"
      zle -M '可能有拼写错误，选择下方建议或再按回车执行原命令'
      return
    fi
  fi
  zle .accept-line
}
_zt_done() { local result=$?; _zt_emit done "$result" }
_zt_preexec() { _zt_emit ran "$1" }
add-zsh-hook preexec _zt_preexec
add-zsh-hook precmd _zt_done
add-zle-hook-widget line-init _zt_init
add-zle-hook-widget line-pre-redraw _zt_update
add-zle-hook-widget line-finish _zt_finish
zle -N _zt_replace
zle -N _zt_accept
for _zt_map in emacs viins; do
  bindkey -M "$_zt_map" '^X^G' _zt_replace
  bindkey -M "$_zt_map" '^M' _zt_accept
  bindkey -M "$_zt_map" '^J' _zt_accept
done
unset _zt_map
