# MalShare SDK

JavaScript/TypeScript client for the [MalShare](https://malshare.com) API — a free malware sample repository with **1M+ samples**.

Works on **Bun**, **Node.js**, **Deno**, and **Cloudflare Workers**. Zero dependencies.

[![npm version](https://img.shields.io/npm/v/malshare-sdk)](https://www.npmjs.com/package/malshare-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Bun compatible](https://img.shields.io/badge/Bun-%3E%3D1.0.0-orange)](https://bun.sh)

## Quick Start

```bash
# Install
bun add malshare-sdk
# or: npm install malshare-sdk

# Get free API key at https://malshare.com/register.php
export MALSHARE_KEY=your-key-here
```

### As a library

```js
import { MalShare } from 'malshare-sdk';

const ms = new MalShare(process.env.MALSHARE_KEY);

// List latest samples
const hashes = await ms.listSamples();
console.log(`${hashes.length} samples in last 24h`);

// Get file details
const info = await ms.details('46faab8ab153fae6e80e7cca38eab363075bb524edd79e42269217a083628f09');
console.log(info.F_TYPE, info.F_SIZE, info.F_NAME);

// Download a sample
const bytes = await ms.download('46faab8ab153...');
await Bun.write('/tmp/malware.bin', bytes);

// Check your quota
const { limit, remaining } = await ms.getQuota();
```

### As a CLI

```bash
# Install globally
bun install -g malshare-sdk
# or: npm install -g malshare-sdk

# List latest samples
malshare list

# Sample details
malshare info 46faab8ab153fae6e80e7cca38eab363075bb524edd79e42269217a083628f09

# Download to file
malshare save 46faab8ab153fae6e80e7cca38eab363075bb524edd79e42269217a083628f09 ./malware.bin

# Check quota
malshare quota
```

## API Reference

### `new MalShare(apiKey, [config])`

Creates a new client instance.

```js
const ms = new MalShare('your-key', {
  baseUrl: 'https://malshare.com/api.php',  // default
  timeoutMs: 60000,                          // default: 60s
  fetch: myCustomFetch,                      // for CF Workers, custom agents, etc.
});
```

### Sample Listing

| Method | Returns | Description |
|--------|---------|-------------|
| `listSamples()` | `string[]` | SHA256 hashes from past 24h |
| `listSamplesRaw()` | `string` | Same, raw text (one per line) |
| `listSources()` | `object[]` | Sample sources with counts |
| `listFileNames()` | `string[]` | File names from past 24h |
| `listTypes()` | `object[]` | File types and counts |

### Sample Info & Search

| Method | Returns | Description |
|--------|---------|-------------|
| `details(hash)` | `FileDetails \| null` | Full metadata for a sample |
| `hashLookup(hashes)` | `FileDetails[]` | Bulk lookup (POST, max ~100) |
| `search(query)` | `string` | Search by hash, source, or name |
| `searchByType(fileType)` | `string[]` | Hashes by file type (24h) |

### Download & Upload

| Method | Returns | Description |
|--------|---------|-------------|
| `download(hash)` | `Uint8Array` | Raw sample bytes ⚠️ |
| `downloadTo(hash, path)` | `{path, size}` | Save to disk |
| `upload(file)` | `UploadResult` | Upload a sample |
| `downloadUrl(url)` | `DownloadUrlResult` | Submit URL for download |
| `downloadUrlStatus(guid)` | `DownloadUrlStatus` | Check URL download task |

### Quota

| Method | Returns | Description |
|--------|---------|-------------|
| `getQuota()` | `QuotaInfo` | API call limit and remaining |

## Type Definitions

```ts
interface FileDetails {
  MD5: string;
  SHA1: string;
  SHA256: string;
  F_TYPE: string;        // e.g. 'PE32 executable'
  F_SIZE: number;        // bytes
  F_NAME?: string;       // original filename
  SOURCES?: string[];    // sample sources
  FIRST_SEEN?: string;
  LAST_SEEN?: string;
}

interface QuotaInfo {
  limit: number;         // allocated/day
  remaining: number;     // left today
}
```

## Security

> ⚠️ **WARNING**: Samples downloaded from MalShare are **live malware**. Always work in isolated environments (VM, sandbox). The CLI does not execute or detonate — it only downloads raw bytes.

- Only download samples you intend to analyze
- Store with password-protected zip (MalwareBazaar convention: `infected`)
- Never execute on your host machine

## Platform Compatibility

| Platform | Support | Notes |
|----------|---------|-------|
| **Bun** | ✅ Full | Native fetch + file I/O |
| **Node.js** | ✅ Full | `>=18.0.0` (global fetch) |
| **Deno** | ✅ Full | Import from npm or URL |
| **Cloudflare Workers** | ✅ | Pass custom `fetch` + no file I/O |
| **Browser** | ✅ | Pass `window.fetch`, no `downloadTo()` |

## License

MIT © [gutem](https://github.com/gutem)

MalShare is a free service by [@mal_share](https://twitter.com/mal_share).
