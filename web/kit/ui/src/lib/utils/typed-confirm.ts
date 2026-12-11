/**
 * What a type-to-confirm field holds after a keystroke. The field only ever
 * holds a prefix of the answer, so a wrong key changes nothing (`null`). A
 * phone keyboard does not type what a desk keyboard does: it capitalises the
 * first letter and turns `'` and `"` into curly quotes, so the match ignores
 * case and reads curly quotes as straight ones. The value kept is always the
 * ANSWER's own characters (`expected.slice(0, next.length)`), so the typed
 * text lines up over the ghost text and `value === expected` still unlocks
 * the button. Pure; tested (`typed-confirm.test.ts`).
 */
export function typedConfirmValue(
  expected: string,
  next: string,
): string | null {
  if (next.length > expected.length) return null;
  const prefix = expected.slice(0, next.length);
  return fold(prefix) === fold(next) ? prefix : null;
}

function fold(text: string): string {
  return text
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .toLowerCase();
}
