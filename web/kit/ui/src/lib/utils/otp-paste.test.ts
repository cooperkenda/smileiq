import { describe, expect, it } from 'vitest';

import { otpPasteText } from './otp-paste';

describe('otpPasteText', () => {
  it('keeps a plain code', () => {
    expect(otpPasteText('123456')).toBe('123456');
  });

  it('reads a code with a space or dash whole', () => {
    expect(otpPasteText('123 456')).toBe('123456');
    expect(otpPasteText('123-456')).toBe('123456');
    expect(otpPasteText(' 123456\n')).toBe('123456');
  });

  it("finds the code in the email's sentence", () => {
    expect(otpPasteText('482913 is your Farm Shop Connect code')).toBe(
      '482913',
    );
    expect(otpPasteText('Your Farm Shop Connect code is 482913')).toBe(
      '482913',
    );
  });

  it('keeps the digits of a short paste and never more than the length', () => {
    expect(otpPasteText('12')).toBe('12');
    expect(otpPasteText('1234567')).toBe('123456');
    expect(otpPasteText('abc')).toBe('');
  });
});
