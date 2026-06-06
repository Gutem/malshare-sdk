# Changelog

## 1.0.0 (2026-06-05)

- Initial release
- `MalShare` class with full API coverage:
  - `listSamples()`, `listSamplesRaw()`, `listSources()`, `listFileNames()`, `listTypes()`
  - `details(hash)`, `hashLookup(hashes)`, `search(query)`, `searchByType(fileType)`
  - `download(hash)`, `downloadTo(hash, path)`
  - `upload(file)`, `downloadUrl(url)`, `downloadUrlStatus(guid)`
  - `getQuota()`
- CLI tool (`malshare` command)
- Bun, Node.js, Deno, Cloudflare Workers support
- Zero dependencies
- 19 unit tests
