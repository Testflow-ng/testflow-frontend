import { describe, expect, it } from 'vitest';
import { integritySettings } from './examIntegritySettings.js';

describe('integritySettings', () => {
  it('defaults strict mode off with copy blocked and auto-submit after 3', () => {
    expect(integritySettings(undefined)).toEqual({
      strictMode: false, disableCopy: true, maxFocusLoss: 3,
      focusLossAction: 'auto_submit', singleAttempt: false, allowRetakes: false,
    });
  });
  it('keeps organiser choices and clamps maxFocusLoss to 0..20', () => {
    expect(integritySettings({ strictMode: true, disableCopy: false, maxFocusLoss: 99, focusLossAction: 'warn', singleAttempt: true }))
      .toMatchObject({ strictMode: true, disableCopy: false, maxFocusLoss: 20, focusLossAction: 'warn', singleAttempt: true });
    expect(integritySettings({ maxFocusLoss: 0 }).maxFocusLoss).toBe(0);
  });
});
