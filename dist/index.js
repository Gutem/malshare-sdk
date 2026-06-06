var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toCommonJS = (from) => {
  var entry = (__moduleCache ??= new WeakMap).get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function") {
    for (var key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(entry, key))
        __defProp(entry, key, {
          get: __accessProp.bind(from, key),
          enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
        });
  }
  __moduleCache.set(from, entry);
  return entry;
};
var __moduleCache;
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};

// src/index.js
var exports_src = {};
__export(exports_src, {
  default: () => src_default,
  MalShare: () => MalShare
});
module.exports = __toCommonJS(exports_src);

class MalShare {
  constructor(apiKey, config = {}) {
    if (!apiKey)
      throw new Error("MalShare requires an API key. Register at https://malshare.com/register.php");
    this.config = {
      apiKey,
      baseUrl: config.baseUrl || "https://malshare.com/api.php",
      timeoutMs: config.timeoutMs || 60000,
      fetch: config.fetch || globalThis.fetch
    };
  }
  async _request(action, params = {}, opts = {}) {
    const { raw = false, method = "GET" } = opts;
    const qs = new URLSearchParams({ api_key: this.config.apiKey, action, ...params });
    const url = `${this.config.baseUrl}?${qs}`;
    const controller = new AbortController;
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      const res = await this.config.fetch(url, {
        method,
        signal: controller.signal,
        headers: { Accept: "application/json, text/plain, */*" }
      });
      if (!res.ok) {
        throw new Error(`MalShare API error: ${res.status} ${res.statusText}`);
      }
      if (raw) {
        const buf = await res.arrayBuffer();
        return new Uint8Array(buf);
      }
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    } finally {
      clearTimeout(timer);
    }
  }
  async listSamples() {
    const data = await this._request("getlist");
    return Array.isArray(data) ? data : [];
  }
  async listSamplesRaw() {
    return this._request("getlistraw");
  }
  async listSources() {
    return this._request("getsources");
  }
  async listSourcesRaw() {
    return this._request("getsourcesraw");
  }
  async listFileNames() {
    return this._request("getfilenames");
  }
  async listTypes() {
    return this._request("gettypes");
  }
  async details(hash) {
    const data = await this._request("details", { hash });
    if (!data || data.status === "ERROR" || !data.SHA256)
      return null;
    return {
      MD5: data.MD5 || "",
      SHA1: data.SHA1 || "",
      SHA256: data.SHA256 || "",
      F_TYPE: data.F_TYPE || "",
      F_SIZE: data.F_SIZE || 0,
      F_NAME: data.F_NAME || "",
      SOURCES: data.SOURCES || [],
      FIRST_SEEN: data.FIRST_SEEN || "",
      LAST_SEEN: data.LAST_SEEN || "",
      ...data
    };
  }
  async hashLookup(hashes) {
    if (!Array.isArray(hashes) || hashes.length === 0)
      return [];
    const formData = new URLSearchParams;
    formData.append("hashes", JSON.stringify(hashes));
    const qs = new URLSearchParams({ api_key: this.config.apiKey, action: "hashlookup" });
    const url = `${this.config.baseUrl}?${qs}`;
    const controller = new AbortController;
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      const res = await this.config.fetch(url, {
        method: "POST",
        body: formData,
        signal: controller.signal,
        headers: { "Content-Type": "application/x-www-form-urlencoded" }
      });
      if (!res.ok)
        throw new Error(`MalShare API error: ${res.status}`);
      return res.json();
    } finally {
      clearTimeout(timer);
    }
  }
  async searchByType(fileType) {
    const data = await this._request("type", { type: fileType });
    return Array.isArray(data) ? data : [];
  }
  async search(query) {
    return this._request("search", { query });
  }
  async download(hash) {
    return this._request("getfile", { hash }, { raw: true });
  }
  async downloadTo(hash, filePath) {
    const bytes = await this.download(hash);
    if (typeof Bun !== "undefined") {
      await Bun.write(filePath, bytes);
    } else {
      const { writeFileSync } = await import("node:fs");
      writeFileSync(filePath, bytes);
    }
    return { path: filePath, size: bytes.length };
  }
  async upload(file, fileName = "sample.bin") {
    const formData = new FormData;
    formData.append("upload", new Blob([file]), fileName);
    const qs = new URLSearchParams({ api_key: this.config.apiKey, action: "upload" });
    const url = `${this.config.baseUrl}?${qs}`;
    const controller = new AbortController;
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs * 2);
    try {
      const res = await this.config.fetch(url, {
        method: "POST",
        body: formData,
        signal: controller.signal
      });
      return res.json();
    } finally {
      clearTimeout(timer);
    }
  }
  async downloadUrl(url, recursive = false) {
    const formData = new URLSearchParams;
    formData.append("url", url);
    if (recursive)
      formData.append("recursive", "1");
    const qs = new URLSearchParams({ api_key: this.config.apiKey, action: "download_url" });
    const reqUrl = `${this.config.baseUrl}?${qs}`;
    const controller = new AbortController;
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      const res = await this.config.fetch(reqUrl, {
        method: "POST",
        body: formData,
        signal: controller.signal,
        headers: { "Content-Type": "application/x-www-form-urlencoded" }
      });
      return res.json();
    } finally {
      clearTimeout(timer);
    }
  }
  async downloadUrlStatus(guid) {
    return this._request("download_url_check", { guid });
  }
  async getQuota() {
    const text = await this._request("getlimit");
    const limit = parseInt(text.match(/LIMIT:\s*(\d+)/i)?.[1] || "0");
    const remaining = parseInt(text.match(/REMAINING:\s*(\d+)/i)?.[1] || "0");
    return { limit, remaining };
  }
}
var src_default = MalShare;
