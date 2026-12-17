/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect } from 'vitest';
import { getClientIp } from '../rate-limit';

describe('getClientIp', () => {
  it('extracts IP from Headers object', () => {
    const headers = new Headers();
    headers.set('x-forwarded-for', '1.2.3.4, 5.6.7.8');
    expect(getClientIp(headers)).toBe('1.2.3.4');
  });

  it('extracts IP from Request object', () => {
    const req = new Request('http://localhost', {
      headers: { 'x-real-ip': '8.8.8.8' }
    });
    expect(getClientIp(req)).toBe('8.8.8.8');
  });

  it('returns unknown for invalid input without throwing', () => {
    expect(getClientIp(null as any)).toBe('unknown');
    expect(getClientIp({} as any)).toBe('unknown');
    expect(getClientIp(Promise.resolve() as any)).toBe('unknown');
  });
});

