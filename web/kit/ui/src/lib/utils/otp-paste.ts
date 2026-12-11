/**
 * What a paste into a code field becomes (Cooper, 2026-12-07: "allow the
 * user to paste their email and other confirmation codes"). A paste is
 * often more than the code: `123 456`, `123-456`, or the email's own line,
 * `482913 is your Farm Shop Connect code`. The first run of `length` digits
 * (spaces or dashes between them allowed) when the text carries one,
 * otherwise its digits. The phone's twin is `native/lib/auth/otp-code.ts`.
 * Pure; tested (`otp-paste.test.ts`).
 */
export function otpPasteText(text: string, length = 6): string {
  const grouped = text.match(new RegExp(`\\d(?:[\\s-]*\\d){${length - 1}}`));
  if (grouped) return grouped[0].replace(/\D/g, '');
  return text.replace(/\D/g, '').slice(0, length);
}
