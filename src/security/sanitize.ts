/**
 * OWASP-hardened client-side input sanitization, safe JSON parsing,
 * Prototype Pollution defense, and external URL scheme allowlisting.
 */

export const MAX_IMPORT_BYTES = 512 * 1024; // 512 KB cap against DoS/memory abuse
export const MAX_FRIBBELS_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB cap for large Fribbels E7 Optimizer gear exports
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_PROTOCOLS = new Set(['https:']);

/**
 * Parses untrusted JSON text while stripping Prototype Pollution keys
 * and enforcing a strict byte-size ceiling.
 */
export function safeJsonParse<T = unknown>(
  raw: string,
  maxBytes: number = MAX_IMPORT_BYTES
): { ok: true; data: T } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: '輸入內容必須為文字格式' };
  }
  const safeCap = Math.min(Math.max(1024, maxBytes), MAX_FRIBBELS_IMPORT_BYTES);
  if (raw.length > safeCap) {
    return { ok: false, error: `檔案超過安全上限 (${Math.round(safeCap / 1024)} KB)` };
  }
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (DANGEROUS_KEYS.has(key)) {
        return undefined;
      }
      return value;
    });
    if (parsed === null || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON 根節點必須為物件或陣列' };
    }
    return { ok: true, data: deepCleanObject(parsed) as T };
  } catch {
    return { ok: false, error: 'JSON 格式錯誤，無法解析' };
  }
}

/**
 * Recursively copies objects into null-prototype-safe plain objects
 * ensuring no dangerous keys remain at any depth.
 */
export function deepCleanObject(input: unknown, depth = 0): unknown {
  if (depth > 12) return null;
  if (Array.isArray(input)) {
    return input.slice(0, 1000).map((item) => deepCleanObject(item, depth + 1));
  }
  if (input !== null && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      clean[k] = deepCleanObject(v, depth + 1);
    }
    return clean;
  }
  return input;
}

/**
 * Sanitizes user-entered plain text (strips ASCII control characters & clamps length).
 * Note: React automatically escapes text nodes against XSS; we additionally strip
 * control chars and dangerous angle-bracket script patterns on import/save.
 */
export function sanitizeText(value: unknown, maxLen = 120): string {
  if (typeof value !== 'string') return '';
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      const ch = value[i];
      if (ch !== '<' && ch !== '>') cleaned += ch;
    }
  }
  return cleaned.trim().slice(0, maxLen);
}

/**
 * Clamps numeric inputs safely against NaN / Infinity / out-of-range injection.
 */
export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Validates external URLs against an explicit https: allowlist.
 * Blocks scriptable, inline data, local file, and malformed URL schemes.
 */
export function validateSafeExternalUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
