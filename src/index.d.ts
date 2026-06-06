/**
 * MalShare SDK — JavaScript client for the MalShare API.
 *
 * MalShare is a free malware sample repository with 1M+ samples.
 * API: https://malshare.com/doc.php
 * Registration: https://malshare.com/register.php
 *
 * Works on: Bun, Node.js, Deno, Cloudflare Workers.
 * Zero dependencies. Uses native fetch() or Bun/node:http.
 *
 * @module malshare-sdk
 * @license MIT
 *
 * @example
 *   import { MalShare } from 'malshare-sdk';
 *   const ms = new MalShare('your-api-key');
 *   const hashes = await ms.listSamples();
 *   const sample = await ms.download('abc123...');
 */
/**
 * @typedef {Object} MalShareConfig
 * @property {string} apiKey — MalShare API key
 * @property {string} [baseUrl='https://malshare.com/api.php'] — API base URL
 * @property {number} [timeoutMs=60000] — request timeout in ms
 * @property {Function} [fetch] — custom fetch implementation (for CF Workers etc.)
 */
/**
 * @typedef {Object} FileDetails
 * @property {string} MD5 — MD5 hash
 * @property {string} SHA1 — SHA1 hash
 * @property {string} SHA256 — SHA256 hash
 * @property {string} F_TYPE — file type (e.g. 'PE32 executable')
 * @property {number} F_SIZE — file size in bytes
 * @property {string} [F_NAME] — original file name
 * @property {string[]} [SOURCES] — sample sources
 * @property {string} [FIRST_SEEN] — first seen timestamp
 * @property {string} [LAST_SEEN] — last seen timestamp
 */
/**
 * @typedef {Object} UploadResult
 * @property {string} status — 'OK' or 'ERROR'
 * @property {string} [guid] — upload GUID for status tracking
 * @property {string} [error] — error message if status is ERROR
 */
/**
 * @typedef {Object} DownloadUrlResult
 * @property {string} status — 'OK' or 'ERROR'
 * @property {string} [guid] — task GUID for checking status
 * @property {string} [error] — error message
 */
/**
 * @typedef {Object} DownloadUrlStatus
 * @property {string} status — 'missing' | 'pending' | 'processing' | 'finished'
 * @property {string} [guid] — task GUID
 */
/**
 * @typedef {Object} QuotaInfo
 * @property {number} limit — allocated API calls per day
 * @property {number} remaining — remaining API calls
 */
export class MalShare {
    /**
     * @param {string} apiKey — MalShare API key (free at https://malshare.com/register.php)
     * @param {Partial<MalShareConfig>} [config]
     */
    constructor(apiKey: string, config?: Partial<MalShareConfig>);
    /** @type {MalShareConfig} */
    config: MalShareConfig;
    /**
     * Make an API request.
     * @param {string} action — API action
     * @param {Object} [params={}] — query parameters
     * @param {Object} [opts={}] — request options
     * @returns {Promise<any>}
     */
    _request(action: string, params?: Object, opts?: Object): Promise<any>;
    /**
     * List SHA256 hashes from the past 24 hours.
     * @returns {Promise<string[]>}
     */
    listSamples(): Promise<string[]>;
    /**
     * List SHA256 hashes from the past 24 hours (raw text, one per line).
     * @returns {Promise<string>}
     */
    listSamplesRaw(): Promise<string>;
    /**
     * List sample sources from the past 24 hours.
     * @returns {Promise<{source: string, count: number}[]>}
     */
    listSources(): Promise<{
        source: string;
        count: number;
    }[]>;
    /**
     * List sample sources from the past 24 hours (raw text).
     * @returns {Promise<string>}
     */
    listSourcesRaw(): Promise<string>;
    /**
     * List file names from uploads in the past 24 hours.
     * @returns {Promise<string[]>}
     */
    listFileNames(): Promise<string[]>;
    /**
     * Get file types and counts from the past 24 hours.
     * @returns {Promise<{type: string, count: number}[]>}
     */
    listTypes(): Promise<{
        type: string;
        count: number;
    }[]>;
    /**
     * Get detailed information about a sample.
     *
     * @param {string} hash — MD5, SHA1, or SHA256 hash
     * @returns {Promise<FileDetails|null>}
     *
     * @example
     *   const details = await ms.details('46faab8ab153fae...');
     *   console.log(details.F_TYPE, details.MD5);
     */
    details(hash: string): Promise<FileDetails | null>;
    /**
     * Bulk hash lookup — supply an array of hashes.
     *
     * @param {string[]} hashes — array of hex-encoded hashes
     * @returns {Promise<FileDetails[]>}
     *
     * @example
     *   const results = await ms.hashLookup(['abc123...', 'def456...']);
     */
    hashLookup(hashes: string[]): Promise<FileDetails[]>;
    /**
     * Search by file type (samples from past 24h).
     *
     * @param {string} fileType — e.g. 'PE32', 'ELF', 'PDF', 'Zip', 'JavaScript'
     * @returns {Promise<string[]>} — array of MD5/SHA1/SHA256 hashes
     *
     * @example
     *   const hashes = await ms.searchByType('PE32 executable');
     */
    searchByType(fileType: string): Promise<string[]>;
    /**
     * Search samples by query (hash, source, or file name).
     * Returns raw text results.
     *
     * @param {string} query — search term
     * @returns {Promise<string>} — raw search results
     */
    search(query: string): Promise<string>;
    /**
     * Download a malware sample by hash.
     * Returns raw bytes. **Handle with care — this is live malware.**
     *
     * @param {string} hash — MD5, SHA1, or SHA256 hash
     * @returns {Promise<Uint8Array>} — raw file bytes
     *
     * @example
     *   const bytes = await ms.download('46faab8ab153fae...');
     *   await Bun.write('/tmp/malware.bin', bytes);
     */
    download(hash: string): Promise<Uint8Array>;
    /**
     * Download a sample and save to disk (Bun/Node only).
     *
     * @param {string} hash — file hash
     * @param {string} filePath — where to save
     * @returns {Promise<{path: string, size: number}>}
     */
    downloadTo(hash: string, filePath: string): Promise<{
        path: string;
        size: number;
    }>;
    /**
     * Upload a malware sample.
     * Uploading files temporarily increases your API quota.
     *
     * @param {Uint8Array|Buffer|Blob} file — the sample to upload
     * @param {string} [fileName='sample.bin'] — file name
     * @returns {Promise<UploadResult>}
     */
    upload(file: Uint8Array | Buffer | Blob, fileName?: string): Promise<UploadResult>;
    /**
     * Submit a URL for MalShare to download and add to its collection.
     *
     * @param {string} url — URL to download
     * @param {boolean} [recursive=false] — enable crawling
     * @returns {Promise<DownloadUrlResult>}
     */
    downloadUrl(url: string, recursive?: boolean): Promise<DownloadUrlResult>;
    /**
     * Check the status of a URL download task.
     *
     * @param {string} guid — task GUID from downloadUrl()
     * @returns {Promise<DownloadUrlStatus>}
     */
    downloadUrlStatus(guid: string): Promise<DownloadUrlStatus>;
    /**
     * Get API quota information.
     * @returns {Promise<QuotaInfo>}
     */
    getQuota(): Promise<QuotaInfo>;
}
export default MalShare;
export type MalShareConfig = {
    /**
     * — MalShare API key
     */
    apiKey: string;
    /**
     * — API base URL
     */
    baseUrl?: string | undefined;
    /**
     * — request timeout in ms
     */
    timeoutMs?: number | undefined;
    /**
     * — custom fetch implementation (for CF Workers etc.)
     */
    fetch?: Function | undefined;
};
export type FileDetails = {
    /**
     * — MD5 hash
     */
    MD5: string;
    /**
     * — SHA1 hash
     */
    SHA1: string;
    /**
     * — SHA256 hash
     */
    SHA256: string;
    /**
     * — file type (e.g. 'PE32 executable')
     */
    F_TYPE: string;
    /**
     * — file size in bytes
     */
    F_SIZE: number;
    /**
     * — original file name
     */
    F_NAME?: string | undefined;
    /**
     * — sample sources
     */
    SOURCES?: string[] | undefined;
    /**
     * — first seen timestamp
     */
    FIRST_SEEN?: string | undefined;
    /**
     * — last seen timestamp
     */
    LAST_SEEN?: string | undefined;
};
export type UploadResult = {
    /**
     * — 'OK' or 'ERROR'
     */
    status: string;
    /**
     * — upload GUID for status tracking
     */
    guid?: string | undefined;
    /**
     * — error message if status is ERROR
     */
    error?: string | undefined;
};
export type DownloadUrlResult = {
    /**
     * — 'OK' or 'ERROR'
     */
    status: string;
    /**
     * — task GUID for checking status
     */
    guid?: string | undefined;
    /**
     * — error message
     */
    error?: string | undefined;
};
export type DownloadUrlStatus = {
    /**
     * — 'missing' | 'pending' | 'processing' | 'finished'
     */
    status: string;
    /**
     * — task GUID
     */
    guid?: string | undefined;
};
export type QuotaInfo = {
    /**
     * — allocated API calls per day
     */
    limit: number;
    /**
     * — remaining API calls
     */
    remaining: number;
};
