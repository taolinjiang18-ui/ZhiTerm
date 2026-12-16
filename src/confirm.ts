// WKWebView does not always install a native JS confirm panel.
export function confirmAction(message: string, label = "确认") {
  if (document.querySelector("dialog[open]")) return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    const dialog = document.createElement("dialog");
    const p = document.createElement("p");
    p.textContent = message;
    const cancel = document.createElement("button"),
      accept = document.createElement("button");
    cancel.textContent = "取消";
    accept.textContent = label;
    accept.className = "primary";
    cancel.onclick = () => dialog.close();
    accept.onclick = () => dialog.close("ok");
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "ok");
    };
    dialog.append(p, cancel, accept);
    document.body.append(dialog);
    dialog.showModal();
  });
}
