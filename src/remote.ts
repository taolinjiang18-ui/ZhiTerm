// Recognize a single visible Bash prompt. Never infer input from password prompts,
// wrapped lines, cursor movement in the middle of a command, or full screen apps.
export function promptLine(before: string, after: string) {
  if (after.trim()) return null;
  return (
    before.match(
      /^(?:\([^()\r\n]+\) )?(?:[\w.-]+@[\w.-]+:[^#$\r\n]*|\[[\w.-]+@[\w.-]+ [^\]]+\]|bash-[\d.]+)[#$] (.*)$/u,
    )?.[1] ?? null
  );
}
export function singleInput(data: string) {
  const plain = data.replace(/^\x1b\[200~([\s\S]*)\x1b\[201~$/, "$1");
  return /[\x00-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069]/u.test(plain)
    ? null
    : plain;
}
