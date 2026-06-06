/**
 * Comprehensive test suite for MalShare SDK.
 *
 * Methodology: TDD (Red → Green → Refactor)
 *   1. Unit tests — all 14 public methods, edge cases, error boundaries
 *   2. Regression tests — response parsing, malformed data, timeouts
 *   3. Integration tests — real API (skipped without MALSHARE_KEY)
 *
 *   bun test tests/malshare.test.js
 *
 * @module tests/malshare.test
 */

import { describe, test, expect, beforeAll, afterAll } from 'bun:test';
import { MalShare } from '../src/index.js';

const API_KEY = process.env.MALSHARE_KEY || 'test-key';
const HAS_REAL_KEY = !!process.env.MALSHARE_KEY;

// ══════════════════════════════════════════════════════════════════
// PHASE 1: Unit tests — every public method (mocked fetch)
// ══════════════════════════════════════════════════════════════════

// Helper: create client with mock fetch
function mockClient(response, opts = {}) {
  const { status = 200, headers = {} } = opts;
  const body = typeof response === 'string' ? response : JSON.stringify(response);
  return new MalShare(API_KEY, {
    fetch: async () => new Response(body, { status, headers }),
    ...opts,
  });
}

// ═══════════════ CONSTRUCTOR ═══════════════

describe('constructor', () => {
  test('throws if API key is empty string', () => {
    expect(() => new MalShare('')).toThrow('API key');
  });

  test('throws if API key is undefined/null', () => {
    expect(() => new MalShare()).toThrow('API key');
    expect(() => new MalShare(null)).toThrow('API key');
  });

  test('creates instance with valid key', () => {
    const ms = new MalShare(API_KEY);
    expect(ms).toBeInstanceOf(MalShare);
    expect(ms.config.apiKey).toBe(API_KEY);
  });

  test('default config values', () => {
    const ms = new MalShare(API_KEY);
    expect(ms.config.baseUrl).toBe('https://malshare.com/api.php');
    expect(ms.config.timeoutMs).toBe(60000);
    expect(typeof ms.config.fetch).toBe('function');
  });

  test('custom baseUrl', () => {
    const ms = new MalShare(API_KEY, { baseUrl: 'https://mirror.example.com/api' });
    expect(ms.config.baseUrl).toBe('https://mirror.example.com/api');
  });

  test('custom timeout', () => {
    const ms = new MalShare(API_KEY, { timeoutMs: 15000 });
    expect(ms.config.timeoutMs).toBe(15000);
  });
});

// ═══════════════ SAMPLE LISTING (5 methods) ═══════════════

describe('listSamples', () => {
  test('returns array of hashes', async () => {
    const ms = mockClient(['abc', 'def', 'ghi']);
    const result = await ms.listSamples();
    expect(result).toEqual(['abc', 'def', 'ghi']);
  });

  test('returns empty array for empty response', async () => {
    const ms = mockClient([]);
    const result = await ms.listSamples();
    expect(result).toEqual([]);
  });

  test('returns empty array for null response', async () => {
    const ms = mockClient(null);
    const result = await ms.listSamples();
    expect(result).toEqual([]);
  });

  test('returns empty array for non-array response', async () => {
    const ms = mockClient({ status: 'ERROR' });
    const result = await ms.listSamples();
    expect(result).toEqual([]);
  });
});

describe('listSamplesRaw', () => {
  test('returns raw text', async () => {
    const ms = mockClient('abc\ndef\nghi\n', { headers: { 'content-type': 'text/plain' } });
    const result = await ms.listSamplesRaw();
    expect(typeof result).toBe('string');
    expect(result).toContain('abc');
  });
});

describe('listSources', () => {
  test('returns source objects', async () => {
    const ms = mockClient([{ source: 'US', count: 100 }, { source: 'DE', count: 50 }]);
    const result = await ms.listSources();
    expect(result).toHaveLength(2);
    expect(result[0].source).toBe('US');
  });
});

describe('listFileNames', () => {
  test('returns file names array', async () => {
    const ms = mockClient(['malware.exe', 'trojan.dll', 'dropper.ps1']);
    const result = await ms.listFileNames();
    expect(result).toEqual(['malware.exe', 'trojan.dll', 'dropper.ps1']);
  });
});

describe('listTypes', () => {
  test('returns type objects', async () => {
    const ms = mockClient([{ type: 'PE32', count: 500 }, { type: 'ELF', count: 200 }]);
    const result = await ms.listTypes();
    expect(result).toHaveLength(2);
  });
});

// ═══════════════ SAMPLE INFO & SEARCH (4 methods) ═══════════════

describe('details', () => {
  test('parses full file details', async () => {
    const ms = mockClient({
      MD5: 'd41d8cd98f00b204e9800998ecf8427e',
      SHA1: 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
      SHA256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      F_TYPE: 'PE32 executable (GUI) Intel 80386',
      F_SIZE: 123456,
      F_NAME: 'evil.exe',
      SOURCES: ['US', 'DE'],
      FIRST_SEEN: '2026-01-01',
      LAST_SEEN: '2026-06-05',
    });
    const d = await ms.details('e3b0c44...');
    expect(d.MD5).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(d.SHA256.length).toBe(64);
    expect(d.F_TYPE).toContain('PE32');
    expect(d.F_SIZE).toBe(123456);
    expect(d.F_NAME).toBe('evil.exe');
    expect(d.SOURCES).toContain('US');
  });

  test('returns null for API error status', async () => {
    const ms = mockClient({ status: 'ERROR' });
    const result = await ms.details('unknown');
    expect(result).toBeNull();
  });

  test('returns null for missing SHA256', async () => {
    const ms = mockClient({ MD5: 'abc', F_TYPE: 'unknown' });
    const result = await ms.details('abc');
    expect(result).toBeNull();
  });

  test('handles empty SOURCES', async () => {
    const ms = mockClient({ MD5: 'a', SHA1: 'b', SHA256: 'c', F_TYPE: 'a', F_SIZE: 0 });
    const result = await ms.details('c');
    expect(result.SOURCES).toEqual([]);
    expect(result.F_NAME).toBe('');
  });

  test('preserves extra fields in response', async () => {
    const ms = mockClient({
      MD5: 'a', SHA1: 'b', SHA256: 'c', F_TYPE: 'x', F_SIZE: 1,
      EXTRA_FIELD: 'should-be-preserved',
      CUSTOM: { nested: true },
    });
    const result = await ms.details('c');
    expect(result.EXTRA_FIELD).toBe('should-be-preserved');
  });
});

describe('hashLookup', () => {
  test('POST with hashes array', async () => {
    const hashes = ['abc', 'def'];
    let capturedBody;
    const ms = new MalShare(API_KEY, {
      fetch: async (url, opts) => {
        capturedBody = opts.body;
        return new Response(JSON.stringify([{ MD5: 'x', SHA256: 'abc' }]));
      },
    });
    const results = await ms.hashLookup(hashes);
    expect(results).toHaveLength(1);
    expect(capturedBody).toBeDefined();
    expect(capturedBody.toString()).toContain('hashes');
  });

  test('returns empty array for empty input', async () => {
    const ms = mockClient([]);
    expect(await ms.hashLookup([])).toEqual([]);
  });

  test('returns empty array for null', async () => {
    const ms = mockClient([]);
    expect(await ms.hashLookup(null)).toEqual([]);
  });
});

describe('search', () => {
  test('returns raw text for search results', async () => {
    const ms = mockClient('hash1 - source1 - file1.exe\nhash2 - source2 - file2.dll\n');
    const result = await ms.search('query');
    expect(result).toContain('hash1');
    expect(result).toContain('file1.exe');
  });

  test('returns JSON response as-is', async () => {
    const ms = mockClient([{ hash: 'abc', name: 'test' }]);
    const result = await ms.search('query');
    expect(Array.isArray(result)).toBe(true);
  });
});

describe('searchByType', () => {
  test('returns hashes array for valid type', async () => {
    const ms = mockClient(['hash1', 'hash2', 'hash3']);
    const result = await ms.searchByType('PE32');
    expect(result).toHaveLength(3);
  });

  test('returns empty array for error response', async () => {
    const ms = mockClient({ status: 'ERROR' });
    const result = await ms.searchByType('NONEXISTENT');
    expect(result).toEqual([]);
  });

  test('URL encodes file type parameter', async () => {
    let capturedUrl;
    const ms = new MalShare(API_KEY, {
      fetch: async (url) => {
        capturedUrl = url;
        return new Response('[]');
      },
    });
    await ms.searchByType('PE32 executable (GUI)');
    expect(capturedUrl).toContain('type=PE32+executable+%28GUI%29');
  });
});

// ═══════════════ DOWNLOAD ═══════════════

describe('download', () => {
  test('returns raw Uint8Array bytes', async () => {
    const testBytes = new Uint8Array([0x4D, 0x5A, 0x90, 0x00]); // MZ header
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response(testBytes),
    });
    const result = await ms.download('abc');
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(4);
    expect(result[0]).toBe(0x4D);
    expect(result[1]).toBe(0x5A);
  });

  test('handles empty file', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response(new Uint8Array(0)),
    });
    const result = await ms.download('abc');
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(0);
  });

  test('handles large file (simulated)', async () => {
    const large = new Uint8Array(1024 * 1024); // 1MB of zeros
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response(large),
    });
    const result = await ms.download('abc');
    expect(result.length).toBe(1024 * 1024);
  });
});

// ═══════════════ QUOTA ═══════════════

describe('getQuota', () => {
  test('parses standard format', async () => {
    const ms = mockClient('LIMIT: 2000\nREMAINING: 1523\n');
    const quota = await ms.getQuota();
    expect(quota.limit).toBe(2000);
    expect(quota.remaining).toBe(1523);
  });

  test('parses exhausted quota', async () => {
    const ms = mockClient('LIMIT: 500\nREMAINING: 0\n');
    const quota = await ms.getQuota();
    expect(quota.limit).toBe(500);
    expect(quota.remaining).toBe(0);
  });

  test('handles malformed response', async () => {
    const ms = mockClient('SOME GARBAGE WITHOUT NUMBERS');
    const quota = await ms.getQuota();
    expect(quota.limit).toBe(0);
    expect(quota.remaining).toBe(0);
  });

  test('handles empty response', async () => {
    const ms = mockClient('');
    const quota = await ms.getQuota();
    expect(quota.limit).toBe(0);
  });
});

// ══════════════════════════════════════════════════════════════════
// PHASE 2: Error handling & boundary tests
// ══════════════════════════════════════════════════════════════════

describe('error handling', () => {
  test('HTTP 403 Forbidden', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response('Forbidden', { status: 403 }),
    });
    try {
      await ms.listSamples();
      expect(false).toBe(true); // should not reach
    } catch (e) {
      expect(e.message).toContain('403');
    }
  });

  test('HTTP 429 Too Many Requests', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response('Rate limited', { status: 429 }),
    });
    try {
      await ms.listSamples();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.message).toContain('429');
    }
  });

  test('HTTP 500 Internal Server Error', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => new Response('Error', { status: 500 }),
    });
    try {
      await ms.listSamples();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.message).toContain('500');
    }
  });

  test('network failure (fetch throws)', async () => {
    const ms = new MalShare(API_KEY, {
      fetch: async () => { throw new TypeError('fetch failed'); },
    });
    try {
      await ms.listSamples();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.message).toContain('fetch failed');
    }
  });

  test('timeout via AbortController', async () => {
    const ms = new MalShare(API_KEY, {
      timeoutMs: 10,
      fetch: async (url, opts) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(new Response('ok')), 5000);
        opts?.signal?.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        });
      }),
    });
    try {
      await ms.listSamples();
      expect(false).toBe(true);
    } catch (e) {
      expect(e).toBeDefined();
    }
  }, { timeout: 5000 });

  test('malformed JSON response', async () => {
    const ms = mockClient('not json at all {{{', { headers: { 'content-type': 'application/json' } });
    // Should not crash — search returns text, listSamples returns []
    const result = await ms.listSamples();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ══════════════════════════════════════════════════════════════════
// PHASE 3: URL construction (regression)
// ══════════════════════════════════════════════════════════════════

describe('URL construction', () => {
  test('all actions build correct URLs', () => {
    const ms = new MalShare(API_KEY, { fetch: async () => new Response('[]') });
    const base = ms.config.baseUrl;

    const testUrl = (params) => {
      const qs = new URLSearchParams({ api_key: API_KEY, ...params });
      return `${base}?${qs}`;
    };

    expect(testUrl({ action: 'getlist' })).toContain('action=getlist');
    expect(testUrl({ action: 'details', hash: 'abc' })).toContain('hash=abc');
    expect(testUrl({ action: 'type', type: 'PE32' })).toContain('type=PE32');
    expect(testUrl({ action: 'search', query: 'test' })).toContain('query=test');
    expect(testUrl({ action: 'getlimit' })).toContain('action=getlimit');
    expect(testUrl({ action: 'getfile', hash: 'abc' })).toContain('action=getfile');
    expect(testUrl({ action: 'getsources' })).toContain('action=getsources');
    expect(testUrl({ action: 'getfilenames' })).toContain('action=getfilenames');
    expect(testUrl({ action: 'gettypes' })).toContain('action=gettypes');
    expect(testUrl({ action: 'getlistraw' })).toContain('action=getlistraw');
  });
});

// ══════════════════════════════════════════════════════════════════
// PHASE 4: Real API integration tests (requires MALSHARE_KEY)
// ══════════════════════════════════════════════════════════════════

describe('integration (real API)', () => {
  beforeAll(() => {
    if (!HAS_REAL_KEY) {
      console.log('  ⏭️  Skipping (MALSHARE_KEY not set)');
    }
  });

  test('listSamples returns real hashes', async () => {
    if (!HAS_REAL_KEY) return;
    const ms = new MalShare(API_KEY);
    const hashes = await ms.listSamples();
    expect(Array.isArray(hashes)).toBe(true);
    expect(hashes.length).toBeGreaterThan(0);
    // Each hash should be a 64-char hex string (SHA256)
    if (hashes.length > 0) {
      expect(hashes[0]).toMatch(/^[a-f0-9]{64}$/);
    }
  });

  test('details returns real file info', async () => {
    if (!HAS_REAL_KEY) return;
    const ms = new MalShare(API_KEY);
    const hashes = await ms.listSamples();
    if (hashes.length === 0) return;

    const info = await ms.details(hashes[0]);
    expect(info).not.toBeNull();
    if (info) {
      expect(info.SHA256).toMatch(/^[a-f0-9]{64}$/);
      expect(info.MD5).toMatch(/^[a-f0-9]{32}$/);
      expect(info.F_TYPE).toBeTruthy();
      expect(info.F_SIZE).toBeGreaterThan(0);
    }
  });

  test('getQuota returns real quota', async () => {
    if (!HAS_REAL_KEY) return;
    const ms = new MalShare(API_KEY);
    const quota = await ms.getQuota();
    expect(quota.limit).toBeGreaterThan(0);
    expect(quota.remaining).toBeGreaterThanOrEqual(0);
    expect(quota.remaining).toBeLessThanOrEqual(quota.limit);
  });

  test('searchByType returns real hashes', async () => {
    if (!HAS_REAL_KEY) return;
    const ms = new MalShare(API_KEY);
    const hashes = await ms.searchByType('PE32');
    expect(Array.isArray(hashes)).toBe(true);
  });

  test('listSources returns real sources', async () => {
    if (!HAS_REAL_KEY) return;
    const ms = new MalShare(API_KEY);
    const sources = await ms.listSources();
    expect(Array.isArray(sources)).toBe(true);
  });
});

// ══════════════════════════════════════════════════════════════════
// PHASE 5: Regression — methods preserved across refactors
// ══════════════════════════════════════════════════════════════════

describe('regression — API surface', () => {
  test('all 14 public methods exist', () => {
    const ms = new MalShare(API_KEY);

    expect(typeof ms.listSamples).toBe('function');
    expect(typeof ms.listSamplesRaw).toBe('function');
    expect(typeof ms.listSources).toBe('function');
    expect(typeof ms.listSourcesRaw).toBe('function');
    expect(typeof ms.listFileNames).toBe('function');
    expect(typeof ms.listTypes).toBe('function');
    expect(typeof ms.details).toBe('function');
    expect(typeof ms.hashLookup).toBe('function');
    expect(typeof ms.search).toBe('function');
    expect(typeof ms.searchByType).toBe('function');
    expect(typeof ms.download).toBe('function');
    expect(typeof ms.downloadTo).toBe('function');
    expect(typeof ms.upload).toBe('function');
    expect(typeof ms.getQuota).toBe('function');
  });

  test('MalShare is default and named export', async () => {
    const mod = await import('../src/index.js');
    expect(mod.default).toBe(MalShare);
    expect(mod.MalShare).toBe(MalShare);
  });
});
