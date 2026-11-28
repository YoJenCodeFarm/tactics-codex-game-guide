import { describe, expect, it } from 'vitest';
import {
  MAX_IMPORT_BYTES,
  safeJsonParse,
  sanitizeText,
  validateSafeExternalUrl,
} from '../security/sanitize';
import { validateAccountState } from '../security/schema';
import { createInitialAccountState } from '../state/useAccountStore';

describe('OWASP Client-Side Security Suite', () => {
  it('blocks Prototype Pollution keys at root and nested levels', () => {
    const malicious =
      '{"schemaVersion":1,"__proto__":{"polluted":true},"constructor":{"prototype":{"evil":1}},"starSaviorRoster":[{"name":"Hero","__proto__":{"x":1}}]}';
    const parsed = safeJsonParse<Record<string, unknown>>(malicious);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      expect(Object.prototype.hasOwnProperty.call(parsed.data, '__proto__')).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(parsed.data, 'constructor')).toBe(false);
    }
  });

  it('rejects oversized JSON imports to prevent client DoS', () => {
    const huge = '{"a":"' + 'x'.repeat(MAX_IMPORT_BYTES + 100) + '"}';
    const parsed = safeJsonParse(huge);
    expect(parsed.ok).toBe(false);
  });

  it('neutralizes XSS tags and control characters in text sanitization', () => {
    const payload = '<script>alert(1)</script>\u0000<img src=x onerror=alert(2)>';
    const cleaned = sanitizeText(payload, 80);
    expect(cleaned).not.toContain('<');
    expect(cleaned).not.toContain('>');
    expect(cleaned).not.toContain('\u0000');
  });

  it('blocks dangerous URL schemes and allows only clean https URLs', () => {
    expect(validateSafeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(validateSafeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(validateSafeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(validateSafeExternalUrl('http://insecure.example.com')).toBeNull();
    expect(validateSafeExternalUrl('https://user:pass@example.com')).toBeNull();
    expect(validateSafeExternalUrl('https://e7calc.xyz/')).toBe('https://e7calc.xyz/');
  });

  it('enforces schema version and rejects invalid patch date injections', () => {
    const fallback = createInitialAccountState();
    const badVersion = validateAccountState({ schemaVersion: 99 }, fallback);
    expect(badVersion.ok).toBe(false);

    const injected = validateAccountState(
      {
        schemaVersion: 1,
        patchOverrides: {
          'star-savior': {
            gameId: 'star-savior',
            versionLabel: '<svg/onload=alert(1)>v2.5',
            updatedAt: 'NOT-A-DATE',
            summary: 'ok',
            sourceTier: 'T1',
          },
        },
      },
      fallback
    );
    expect(injected.ok).toBe(true);
    if (injected.ok) {
      // Invalid date must be rejected by allowlist
      expect(injected.state.patchOverrides['star-savior']).toBeUndefined();
    }
  });
});
