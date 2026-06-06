# AGENTS.md — MalShare SDK

Knowledge distillation for continuing development with any LLM.

---

## What This Is

A zero-dependency JavaScript/TypeScript SDK for the [MalShare API](https://malshare.com/doc.php). Works on Bun, Node.js, Deno, Cloudflare Workers. 14 public methods covering the full API surface. Published on GitHub, ready for npm.

**Repo**: `https://github.com/Gutem/malshare-sdk`  
**Status**: v1.0.0 — all features implemented, 48 unit tests passing. Ready for npm publish (need `npm login`).

---

## How to Continue

```bash
cd ~/code/malshare-sdk
bun test                    # 48 pass, 0 fail
MALSHARE_KEY=xxx bun test tests/malshare.int.js  # 14 integration tests
```

---

## Architecture

```
src/index.js   — MalShare class (14 public methods, 1 private _request)
src/cli.js     — CLI tool (malshare list/info/download/save/quota)
tests/malshare.test.js      — 48 unit tests (mocked fetch)
tests/malshare.int.js       — 14 integration tests (real API)
```

### Core pattern

Every public method calls `this._request(action, params, opts)`:

```
listSamples()        → _request('getlist')
details(hash)        → _request('details', {hash})
download(hash)       → _request('getfile', {hash}, {raw:true})
searchByType(type)   → _request('type', {type})
getQuota()           → _request('getlimit') → parses text response
hashLookup(hashes)   → custom POST with URLSearchParams (not through _request)
```

`_request()` builds URL, creates AbortController with timeout, calls `this.config.fetch()`, parses JSON or returns raw Uint8Array.

---

## API Methods (14 total)

### Listing (5)
`listSamples()` `listSamplesRaw()` `listSources()` `listSourcesRaw()` `listFileNames()` `listTypes()`

### Info & Search (4)
`details(hash)` `hashLookup(hashes[])` `search(query)` `searchByType(fileType)`

### Download & Upload (5)
`download(hash)` `downloadTo(hash, path)` `upload(file, name?)` `downloadUrl(url, recursive?)` `downloadUrlStatus(guid)`

### Quota (1)
`getQuota()`

---

## Configuration

```js
new MalShare(apiKey, {
  baseUrl: 'https://malshare.com/api.php',  // default
  timeoutMs: 60000,                          // AbortController timeout
  fetch: customFetch,                        // for CF Workers, proxy, etc.
})
```

Auth: `MALSHARE_KEY` env var or pass directly to constructor.  
Free registration: https://malshare.com/register.php (2,000 calls/day).

---

## Test Strategy

| File | Tests | What |
|------|-------|------|
| `tests/malshare.test.js` | 48 | Unit: all 14 methods with mock fetch, error boundaries (403/429/500/timeout/network failure), regression (API surface preserved), URL construction for all 10 actions |
| `tests/malshare.int.js` | 14 | Integration: real API calls (requires MALSHARE_KEY). Not auto-discovered by `bun test`. Run manually. |

### How to add a test

```js
import { describe, test, expect } from 'bun:test';
import { MalShare } from '../src/index.js';

// Mock pattern: create client with custom fetch
function mockClient(response, opts = {}) {
  const body = typeof response === 'string' ? response : JSON.stringify(response);
  return new MalShare('test-key', {
    fetch: async () => new Response(body, opts),
  });
}

test('new feature', async () => {
  const ms = mockClient(['hash1', 'hash2']);
  const result = await ms.listSamples();
  expect(result).toEqual(['hash1', 'hash2']);
});
```

---

## Commit History (2 commits)

```
f718d36 test: 48 unit + 14 integration + 1 regression suite
6d5467c feat: MalShare SDK v1.0.0 — JavaScript client for MalShare API
```

---

## Pending Tasks

| Task | Priority | Notes |
|------|----------|-------|
| **npm publish** | P0 | `bun publish --access public` — needs `npm login` first. `prepublishOnly` runs `bun test`. |
| **Real API smoke test** | P0 | Run the 14 integration tests with `MALSHARE_KEY=xxx bun test tests/malshare.int.js` |
| **GitHub Actions CI** | P1 | `.github/workflows/test.yml` — `bun test` on push, run int tests with `MALSHARE_KEY` secret |
| **TypeScript declarations** | P2 | `tsc --declaration --emitDeclarationOnly` for npm types (needs `bun add typescript`) |
| **CJS build** | P2 | `bun build src/index.js --outdir dist --format cjs` for Node.js `require()` |
| **Rate limiting** | P2 | Built-in backoff on 429 (currently throws, user must handle) |
| **Deno examples** | P3 | `deno run --allow-net https://...` import pattern |

---

## Conventions

- **Vanilla JS + JSDoc** — no TypeScript (tsc devDep only for declarations)
- **Zero dependencies** — only `globalThis.fetch` + `AbortController`
- **Conventional Commits** — `feat:`, `test:`, `fix:`, `docs:`
- **Atomic commits** — 1 concept per commit
- **Commit always, push manually**
- **`bun test` before commit** — must be 0 failures
- **TDD**: Red (write failing test) → Green (implement) → Refactor

---

## Integration with Crawler

This SDK started as `connectors/global/malshare.js` in `~/code/crawler`. That internal connector is a simplified version — the SDK has better error handling, tests, and platform compatibility.

Both can coexist: use the SDK for new projects, keep the internal connector for crawler-specific needs.

---

## Key Files

```
package.json        — scripts: test, build, prepublishOnly
src/index.js        — MalShare class (364 lines)
src/cli.js          — CLI tool (166 lines)
tests/malshare.test.js  — 48 unit tests (407 lines)
tests/malshare.int.js   — 14 integration tests (144 lines)
README.md           — full documentation with API ref + patterns
CHANGELOG.md        — version history
LICENSE             — MIT
```

---

## Dependencies from Template

This project was seeded from `~/code/template-lib`:
- `package.json` structure
- `jsconfig.json` for TypeScript checking (optional)
- `LICENSE`, `CHANGELOG.md`, `CONTRIBUTING.md`
