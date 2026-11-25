import { describe, expect, it } from 'vitest';
import { avatarInitial, generateSignupCode, normalizeCode, validateCredentials } from '@/lib/signup-rules';

describe('Three-step signup rules', () => {
  it('requires matching password confirmation', () => {
    expect(() => validateCredentials('a@b.co', '12345678', '12345679')).toThrow();
    expect(() => validateCredentials('a@b.co', '12345678', '12345678')).not.toThrow();
  });
  it('uses E for a blank username and its uppercase first initial otherwise', () => {
    expect(avatarInitial('')).toBe('E');
    expect(avatarInitial('   ')).toBe('E');
    expect(avatarInitial('jaan_99')).toBe('J');
  });
  it('generates six random uppercase alphanumeric characters', () => {
    const codes = Array.from({ length: 100 }, () => generateSignupCode());
    for (const code of codes) expect(code).toMatch(/^[A-Z0-9]{6}$/);
    expect(new Set(codes).size).toBeGreaterThan(1);
    expect(codes.join('')).toMatch(/[A-Z]/);
    expect(codes.join('')).toMatch(/[0-9]/);
  });
  it('accepts uppercase letters and numbers in all six code positions', () => {
    expect(normalizeCode('a1 b2-c3!')).toBe('A1B2C3');
    expect(normalizeCode('abcdefghi')).toBe('ABCDEF');
  });
});