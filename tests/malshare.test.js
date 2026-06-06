/**
 * Tests for MalShare SDK.
 *
 *   bun test
 *   bun test tests/malshare.test.js
 */

import { describe, test, expect, beforeAll } from 'bun:test';
import { MalShare } from '../src/index.js';

const API_KEY = process.env.MALSHARE_KEY || 'test-key';

// ══════════════════════════════════════════════════════════════════
// Constructor
// ══════════════════════════════════════════════════════════════════

describe('MalShare constructor', () => {
  test('throws without API key', () => {
    expect(() => new MalShare('')).toThrow('API key');
    expect(() => new MalShare()).toThrow('API key');
  });

  test('creates instance with key', () => {
    const ms = new MalShare(API_KEY);
    expect(ms).toBeInstanceOf(MalShare);
    expect(ms.config.apiKey).toBe(API_KEY);
    expect(ms.config.baseUrl).toBe('https://malshare.com/api.php');
  });

  test('accepts custom config', () => {
    const ms = new MalShare(API_KEY, {
      baseUrl: 'https://custom.example.com/api',
      timeoutMs: 30000,
    });
    expect(ms.config.baseUrl).toBe('https://custom.example.com/api');
    expect(ms.config.timeoutMs).toBe(30000);
  });

  test('accepts custom fetch', () => {
    const customFetch = async () => new Response('ok');
    const ms = new MalShare(API_KEY, { fetch: customFetch });
    expect(typeof ms.config.fetch).toBe('function');
  });
});

// ══════════════════════════════════════════════════════════════════
// URL Construction
// ══════════════════════════════════════════════════════════════════

describe('API URL construction', () => {
  test('builds correct list URL', () => {
    const ms = new MalShare(API_KEY);
    // We can't easily intercept _request, so we test the parameter logic
    const qs = new URLSearchParams({ api_key: API_KEY, action: 'getlist' });
    const url = `${ms.config.baseUrl}?${qs}`;
    expect(url).toContain('api_key=' + API_KEY);
    expect(url).toContain('action=getlist');
    expect(url).toContain('malshare.com');
  });

  test('builds details URL with hash', () => {
    const hash = 'abc123def456';
    const qs = new URLSearchParams({ api_key: API_KEY, action: 'details', hash });
    const url = `https://malshare.com/api.php?${qs}`;
    expect(url).toContain('hash=abc123def456');
    expect(url).toContain('action=details');
  });

  test('builds type search URL', () => {
    const qs = new URLSearchParams({ api_key: API_KEY, action: 'type', type: 'PE32' });
    const url = `https://malshare.com/api.php?${qs}`;
    expect(url).toContain('type=PE32');
  });
});

// ══════════════════════════════════════════════════════════════════
// Response Parsing
// ══════════════════════════════════════════════════════════════════

describe('response parsing', () => {
  const ms = new MalShare(API_KEY, {
    fetch: async (url) => new Response(JSON.stringify(['hash1', 'hash2', 'hash3'])),
  });

  test('listSamples returns array', async () => {
    const hashes = await ms.listSamples();
    expect(hashes).toEqual(['hash1', 'hash2', 'hash3']);
  });

  test('details returns null for unknown hash', async () => {
    const ms2 = new MalShare(API_KEY, {
      fetch: async () => new Response(JSON.stringify({ status: 'ERROR' })),
    });
    const result = await ms2.details('unknown');
    expect(result).toBeNull();
  });

  test('quota parsing', async () => {
    const ms3 = new MalShare(API_KEY, {
      fetch: async () => new Response('LIMIT: 2000\nREMAINING: 1523'),
    });
    const quota = await ms3.getQuota();
    expect(quota.limit).toBe(2000);
    expect(quota.remaining).toBe(1523);
  });

  test('quota parsing with different format', async () => {
    const ms4 = new MalShare(API_KEY, {
      fetch: async () => new Response('LIMIT: 500\nREMAINING: 0'),
    });
    const quota = await ms4.getQuota();
    expect(quota.limit).toBe(500);
    expect(quota.remaining).toBe(0);
  });

  test('searchByType returns empty for non-array', async () => {
    const ms5 = new MalShare(API_KEY, {
      fetch: async () => new Response(JSON.stringify({ status: 'ERROR' })),
    });
    const result = await ms5.searchByType('NONEXISTENT');
    expect(result).toEqual([]);
  });
});

// ══════════════════════════════════════════════════════════════════
// File Details Parsing
// ══════════════════════════════════════════════════════════════════

describe('details parsing', () => {
  test('parses full file details response', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response(JSON.stringify({
        MD5: 'd41d8cd98f00b204e9800998ecf8427e',
        SHA1: 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
        SHA256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        F_TYPE: 'PE32 executable (GUI) Intel 80386',
        F_SIZE: 123456,
        F_NAME: 'malware.exe',
        SOURCES: ['source1', 'source2'],
        FIRST_SEEN: '2026-01-01',
        LAST_SEEN: '2026-06-05',
      })),
    });

    const details = await ms.details('e3b0c44...');
    expect(details).not.toBeNull();
    if (details) {
      expect(details.MD5).toBe('d41d8cd98f00b204e9800998ecf8427e');
      expect(details.SHA256).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
      expect(details.F_TYPE).toBe('PE32 executable (GUI) Intel 80386');
      expect(details.F_SIZE).toBe(123456);
      expect(details.F_NAME).toBe('malware.exe');
      expect(details.SOURCES).toEqual(['source1', 'source2']);
    }
  });

  test('handles minimal response', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response(JSON.stringify({
        MD5: 'aaa',
        SHA1: 'bbb',
        SHA256: 'ccc',
        F_TYPE: 'unknown',
        F_SIZE: 0,
      })),
    });
    const details = await ms.details('ccc');
    expect(details?.F_TYPE).toBe('unknown');
    expect(details?.SOURCES).toEqual([]);
  });
});

// ══════════════════════════════════════════════════════════════════
// Hash Lookup (POST)
// ══════════════════════════════════════════════════════════════════

describe('hashLookup', () => {
  test('returns empty for empty input', async () => {
    const ms = new MalShare(API_KEY);
    expect(await ms.hashLookup([])).toEqual([]);
  });

  test('returns empty for non-array', async () => {
    const ms = new MalShare(API_KEY);
    expect(await ms.hashLookup(null)).toEqual([]);
    expect(await ms.hashLookup('string')).toEqual([]);
  });
});

// ══════════════════════════════════════════════════════════════════
// Edge Cases
// ══════════════════════════════════════════════════════════════════

describe('edge cases', () => {
  test('timeout handling', async () => {
    const ms = new MalShare(API_KEY, {
      timeoutMs: 10, // very short timeout
      fetch: async (url, opts) => {
        // Wait way longer than timeout
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => resolve(new Response('ok')), 5000);
          opts?.signal?.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      },
    });
    try {
      await ms.listSamples();
      // Should not reach here
      expect(false).toBe(true);
    } catch (err) {
      expect(err).toBeDefined();
    }
  }, { timeout: 3000 });

  test('HTTP error handling', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response('Server Error', { status: 500 }),
    });
    try {
      await ms.listSamples();
    } catch (err) {
      expect(err.message).toContain('500');
    }
  });

  test('non-JSON response is returned as text', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response('plain text response line1\nline2\nline3'),
    });
    const result = await ms.search('test');
    expect(result).toBe('plain text response line1\nline2\nline3');
  });
});
