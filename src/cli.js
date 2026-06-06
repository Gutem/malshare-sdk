#!/usr/bin/env bun
/**
 * MalShare CLI — command-line interface for the MalShare API.
 *
 * Install:  npm install -g malshare-sdk  (or bun install -g)
 * Usage:    malshare <command> [options]
 *
 * Auth:     MALSHARE_KEY env var, or --key flag
 *
 * @module malshare-sdk/cli
 */

import { MalShare } from './index.js';
import { parseArgs } from 'node:util';

const KEY = process.env.MALSHARE_KEY || '';

/**
 * Get configured MalShare client.
 */
function getClient(key) {
  if (!key) {
    console.error('⚠️  MALSHARE_KEY env var is not set.');
    console.error('    Register at https://malshare.com/register.php');
    console.error('    Then: export MALSHARE_KEY=your-key-here');
    process.exit(1);
  }
  return new MalShare(key);
}

/**
 * Format bytes to human-readable.
 */
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

// ══════════════════════════════════════════════════════════════════
// MAIN
// ══════════════════════════════════════════════════════════════════

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  // Parse --key flag
  let key = KEY;
  const keyIdx = args.indexOf('--key');
  if (keyIdx > -1 && args[keyIdx + 1]) {
    key = args[keyIdx + 1];
    args.splice(keyIdx, 2);
  }

  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    console.log(`
MalShare CLI — https://malshare.com

  Usage: malshare <command> [options]

  Commands:
    list          List SHA256 hashes from the past 24 hours
    raw           List SHA256 hashes (raw text, one per line)
    sources       List sample sources from the past 24 hours
    filenames     List file names from the past 24 hours
    types         List file types and counts
    info <hash>   Get sample details by hash
    search <q>    Search by hash, source, or file name
    type <type>   List hashes by file type (PE32, ELF, PDF...)
    download <h>  Download a sample (raw bytes to stdout)
    save <h> <f>  Download a sample and save to file
    quota         Check API quota
    url <url>     Submit URL for MalShare to download

  Auth:
    export MALSHARE_KEY=your-key-here
    Or use --key flag: malshare list --key your-key

  Examples:
    malshare list                    # latest samples
    malshare info 46faab8ab153...    # sample details
    malshare save 46faab8ab153... ./malware.bin
    malshare types                   # file type distribution
    malshare quota                   # API calls remaining
`);
    process.exit(0);
  }

  const ms = getClient(key);

  try {
    switch (cmd) {
      case 'list': {
        const hashes = await ms.listSamples();
        console.log(`${hashes.length} samples in the last 24 hours`);
        hashes.slice(0, 20).forEach((h) => console.log(`  ${h}`));
        break;
      }

      case 'raw': {
        const text = await ms.listSamplesRaw();
        process.stdout.write(text);
        break;
      }

      case 'sources': {
        const sources = await ms.listSources();
        console.log(`${sources.length} sources`);
        for (const s of (Array.isArray(sources) ? sources : [])) {
          console.log(`  ${s.source || s.name || JSON.stringify(s)}`);
        }
        break;
      }

      case 'filenames': {
        const names = await ms.listFileNames();
        console.log(`${names.length} file names`);
        for (const n of names.slice(0, 20)) console.log(`  ${n}`);
        break;
      }

      case 'types': {
        const types = await ms.listTypes();
        console.log(`${types.length} file types`);
        for (const t of (Array.isArray(types) ? types : [])) {
          console.log(`  ${t.type || t.name || JSON.stringify(t)}`);
        }
        break;
      }

      case 'info': {
        const hash = args[1];
        if (!hash) { console.error('Usage: malshare info <hash>'); process.exit(1); }
        const details = await ms.details(hash);
        if (!details) { console.log('Sample not found'); process.exit(1); }
        console.log('SHA256:  ', details.SHA256);
        console.log('SHA1:    ', details.SHA1);
        console.log('MD5:     ', details.MD5);
        console.log('Type:    ', details.F_TYPE);
        console.log('Size:    ', formatBytes(details.F_SIZE));
        console.log('Name:    ', details.F_NAME || 'N/A');
        console.log('Sources: ', (details.SOURCES || []).join(', '));
        break;
      }

      case 'search': {
        const query = args.slice(1).join(' ');
        if (!query) { console.error('Usage: malshare search <query>'); process.exit(1); }
        const results = await ms.search(query);
        console.log(results);
        break;
      }

      case 'type': {
        const fileType = args.slice(1).join(' ');
        if (!fileType) { console.error('Usage: malshare type <filetype>'); process.exit(1); }
        const hashes = await ms.searchByType(fileType);
        console.log(`${hashes.length} ${fileType} samples (24h)`);
        hashes.slice(0, 20).forEach((h) => console.log(`  ${h}`));
        break;
      }

      case 'download': {
        const hash = args[1];
        if (!hash) { console.error('Usage: malshare download <hash>'); process.exit(1); }
        const bytes = await ms.download(hash);
        process.stdout.write(bytes);
        break;
      }

      case 'save': {
        const hash = args[1];
        const filePath = args[2];
        if (!hash || !filePath) { console.error('Usage: malshare save <hash> <filepath>'); process.exit(1); }
        const result = await ms.downloadTo(hash, filePath);
        console.log(`✅ Saved ${formatBytes(result.size)} → ${result.path}`);
        break;
      }

      case 'quota': {
        const quota = await ms.getQuota();
        console.log(`Daily limit:   ${quota.limit}`);
        console.log(`Remaining:     ${quota.remaining}`);
        console.log(`Used:          ${(quota.limit - quota.remaining)}`);
        console.log(`Usage:         ${((1 - quota.remaining / quota.limit) * 100).toFixed(1)}%`);
        break;
      }

      case 'url': {
        const url = args[1];
        if (!url) { console.error('Usage: malshare url <url> [--recursive]'); process.exit(1); }
        const recursive = args.includes('--recursive');
        const result = await ms.downloadUrl(url, recursive);
        console.log(JSON.stringify(result, null, 2));
        break;
      }

      default:
        console.error(`Unknown command: ${cmd}`);
        console.error('Run: malshare help');
        process.exit(1);
    }
  } catch (err) {
    console.error(`❌ Error: ${err.message}`);
    process.exit(1);
  }
}

main();
