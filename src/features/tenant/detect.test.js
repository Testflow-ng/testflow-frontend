import { describe, expect, it } from 'vitest';
import { isPlatformHost } from './detect.js';

describe('isPlatformHost', () => {
  it('treats the platform addresses as Testflow itself', () => {
    for (const host of ['localhost', '127.0.0.1', 'testflow.com.ng', 'www.testflow.com.ng']) {
      expect(isPlatformHost(host)).toBe(true);
    }
  });

  it('treats previews as Testflow itself', () => {
    for (const host of ['testflow.vercel.app', '5173-abc123.e2b.app', 'app.localhost', 'TESTFLOW.COM.NG']) {
      expect(isPlatformHost(host)).toBe(true);
    }
  });

  it('still recognises an organisation address', () => {
    for (const host of ['grace.testflow.com.ng', 'cbt.grace.edu.ng', 'grace-annex.testflow.com.ng']) {
      expect(isPlatformHost(host)).toBe(false);
    }
  });

  it('treats an empty host as the platform', () => {
    expect(isPlatformHost('')).toBe(true);
    expect(isPlatformHost(undefined)).toBe(true);
  });
});
