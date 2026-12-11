import { describe, expect, it } from 'vitest';

import { typedConfirmValue } from './typed-confirm';

describe('typedConfirmValue', () => {
  it('accepts an exact prefix as typed', () => {
    expect(typedConfirmValue('DISCONNECT', 'DISC')).toBe('DISC');
    expect(typedConfirmValue('DISCONNECT', 'DISCONNECT')).toBe('DISCONNECT');
  });

  it('accepts the empty string, so the field can be cleared', () => {
    expect(typedConfirmValue('Kenda Farms', '')).toBe('');
  });

  it('refuses a wrong character', () => {
    expect(typedConfirmValue('DISCONNECT', 'DISX')).toBeNull();
    expect(typedConfirmValue('12', '3')).toBeNull();
  });

  it('refuses more than the answer', () => {
    expect(typedConfirmValue('LEAVE', 'LEAVE ')).toBeNull();
  });

  it("takes a phone keyboard's capital first letter, in the answer's casing", () => {
    expect(typedConfirmValue('owner@test.com', 'O')).toBe('o');
    expect(typedConfirmValue('owner@test.com', 'Owner@Test')).toBe(
      'owner@test',
    );
  });

  it('takes lower case for an upper case answer', () => {
    expect(typedConfirmValue('DISCONNECT', 'disc')).toBe('DISC');
    expect(typedConfirmValue('Kenda Farms', 'kenda f')).toBe('Kenda F');
  });

  it('takes a curly apostrophe for a straight one', () => {
    expect(typedConfirmValue("O'Brien's Farm", 'O’Brien’s')).toBe("O'Brien's");
    expect(typedConfirmValue("O'Brien's Farm", 'o‘b')).toBe("O'B");
  });

  it('takes a straight apostrophe for a curly one in the answer', () => {
    expect(typedConfirmValue('O’Brien Farm', "O'Br")).toBe('O’Br');
  });

  it('takes curly double quotes for straight ones', () => {
    expect(typedConfirmValue('The "Home" Farm', 'the “home”')).toBe(
      'The "Home"',
    );
  });

  it('still refuses a different letter after a folded one', () => {
    expect(typedConfirmValue("O'Brien", 'o’x')).toBeNull();
  });
});
