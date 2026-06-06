/**
 * Integration tests for MalShare SDK — real API calls.
 *
 * Requires: MALSHARE_KEY env var.
 * Not auto-discovered by `bun test` (uses .int.js extension).
 *
 * Run: MALSHARE_KEY=your-key bun test tests/malshare.int.js
 *
 * @module tests/malshare.int
 */

import { describe, test, expect, beforeAll } from 'bun:test';
import { MalShare } from '../src/index.js';

const KEY = process.env.MALSHARE_KEY;
if (!KEY) {
  console.error('⚠️  MALSHARE_KEY env var required for integration tests');
  console.error('    Register: https://malshare.com/register.php');
  console.error('    Run: MALSHARE_KEY=your-key bun test tests/malshare.int.js');
  process.exit(0);
}

const ms = new MalShare(KEY);
let sampleHash = '';

describe('MalShare SDK — Integration (real API)', () => {
  // ═══════════════ QUOTA ═══════════════
  test('getQuota returns valid numbers', async () => {
    const { limit, remaining } = await ms.getQuota();
    expect(limit).toBeGreaterThan(0);
    expect(remaining).toBeGreaterThanOrEqual(0);
    expect(remaining).toBeLessThanOrEqual(limit);
    console.log(`    Quota: ${remaining}/${limit}`);
  });

  // ═══════════════ SAMPLE LISTING ═══════════════
  test('listSamples returns SHA256 hashes', async () => {
    const hashes = await ms.listSamples();
    expect(Array.isArray(hashes)).toBe(true);
    expect(hashes.length).toBeGreaterThan(0);
    console.log(`    Samples (24h): ${hashes.length}`);

    // Validate hash format
    for (const h of hashes.slice(0, 5)) {
      expect(h).toMatch(/^[a-f0-9]{64}$/);
    }

    if (hashes.length > 0) sampleHash = hashes[0];
  });

  test('listSamplesRaw returns text', async () => {
    const text = await ms.listSamplesRaw();
    expect(typeof text).toBe('string');
    expect(text.length).toBeGreaterThan(0);
    const lines = text.trim().split('\n');
    console.log(`    Raw lines: ${lines.length}`);
  });

  test('listSources returns sources', async () => {
    const sources = await ms.listSources();
    expect(Array.isArray(sources)).toBe(true);
    console.log(`    Sources: ${sources.length}`);
  });

  test('listFileNames returns names', async () => {
    const names = await ms.listFileNames();
    expect(Array.isArray(names)).toBe(true);
    console.log(`    File names: ${names.length}`);
  });

  test('listTypes returns types', async () => {
    const types = await ms.listTypes();
    expect(Array.isArray(types)).toBe(true);
    console.log(`    Types: ${types.length}`);
  });

  // ═══════════════ SAMPLE DETAILS ═══════════════
  test('details returns full metadata', async () => {
    if (!sampleHash) return;
    const info = await ms.details(sampleHash);
    expect(info).not.toBeNull();
    if (info) {
      expect(info.SHA256).toMatch(/^[a-f0-9]{64}$/);
      expect(info.MD5).toMatch(/^[a-f0-9]{32}$/);
      expect(info.SHA1).toMatch(/^[a-f0-9]{40}$/);
      expect(info.F_TYPE).toBeTruthy();
      expect(info.F_SIZE).toBeGreaterThan(0);
      console.log(`    ${sampleHash.substring(0, 16)}... | ${info.F_TYPE} | ${(info.F_SIZE / 1024).toFixed(1)}KB`);
    }
  });

  test('details returns null for unknown hash', async () => {
    const info = await ms.details('0000000000000000000000000000000000000000000000000000000000000000');
    expect(info).toBeNull();
  });

  // ═══════════════ HASH LOOKUP ═══════════════
  test('hashLookup returns results for known hashes', async () => {
    if (!sampleHash) return;
    const results = await ms.hashLookup([sampleHash]);
    expect(Array.isArray(results)).toBe(true);
    if (results.length > 0) {
      expect(results[0].SHA256 || results[0].sha256).toBeDefined();
    }
    console.log(`    Lookup: ${results.length} results`);
  });

  test('hashLookup empty array returns empty', async () => {
    const results = await ms.hashLookup([]);
    expect(results).toEqual([]);
  });

  // ═══════════════ SEARCH ═══════════════
  test('search returns results', async () => {
    const results = await ms.search('PE32');
    expect(typeof results === 'string' || Array.isArray(results)).toBe(true);
    const len = typeof results === 'string' ? results.length : results.length;
    console.log(`    Search "PE32": ${len} chars/items`);
  });

  test('searchByType returns hashes', async () => {
    const hashes = await ms.searchByType('PE32');
    expect(Array.isArray(hashes)).toBe(true);
    console.log(`    PE32 hashes (24h): ${hashes.length}`);
  });

  // ═══════════════ DOWNLOAD ═══════════════
  test('download returns bytes for known sample', async () => {
    if (!sampleHash) return;
    const bytes = await ms.download(sampleHash);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBeGreaterThan(0);
    console.log(`    Downloaded: ${(bytes.length / 1024).toFixed(1)}KB`);
  });

  test('download throws for unknown hash', async () => {
    try {
      await ms.download('0000000000000000000000000000000000000000000000000000000000000000');
      expect(false).toBe(true);
    } catch (e) {
      expect(e.message).toBeTruthy();
    }
  });
});
