import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import { isOkfBlank, parseOkfDocument, parseOkfTimestampMs, serializeOkfDocument } from '../okf/index.js';

export type OkfSourceDriftVerdict =
  | 'unchanged'
  | 'modified'
  | 'restricted'
  | 'unreachable'
  | 'skipped';

export interface OkfSourceDriftReference {
  conceptId: string;
  filePath: string;
  sourceId?: string;
  title?: string;
}

export interface OkfSourceDriftItem {
  resource: string;
  probeUrl: string;
  verdict: OkfSourceDriftVerdict;
  httpStatus?: number;
  reason: string;
  recordedLastModified?: string;
  liveLastModified?: string;
  dynamicLastModified?: boolean;
  recordedEtag?: string;
  liveEtag?: string;
  recordedSha256?: string;
  liveSha256?: string;
  referencedBy: OkfSourceDriftReference[];
}

export interface OkfBundleDriftOptions {
  concurrency?: number;
  maxPerHostConcurrency?: number;
  minPerHostIntervalMs?: number;
  timeoutMs?: number;
  strict?: boolean;
  failOnRestricted?: boolean;
  stamp?: boolean;
  maxBytes?: number;
  fetchImpl?: typeof globalThis.fetch;
}

export interface OkfBundleDriftReport {
  bundle: string;
  checkedAt: string;
  conceptsScanned: number;
  uniqueSourcesProbed: number;
  unchanged: number;
  modified: number;
  restricted: number;
  unreachable: number;
  skipped: number;
  stampedConcepts: number;
  passed: boolean;
  items: OkfSourceDriftItem[];
}

const DEFAULT_DRIFT_MAX_BYTES = 262_144;

function normalizeEtagValue(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().replace(/^W\//i, '').replace(/^"|"$/g, '').trim();
  return trimmed || undefined;
}

/**
 * Computes a deterministic SHA-256 digest over fetched source bytes.
 * Textual MIME payloads (including RFC 6839 `+json` / `+xml` structured-syntax media types) normalize
 * `\r\n` -> `\n`, trailing whitespace, and volatile response-generation `timeStamp` attributes/fields
 * mandated on root OGC `FeatureCollection` wrappers (`ISO 19142` WFS 2.0 §11.3.3.4 & `ISO 19168-1`
 * OGC API - Features §7.14.2) so server wall-clock ticks and CDN/OS line-ending variations do not
 * produce false drift signals while every `<wfs:member>` / `features[]` mutation is detected.
 */
export function computeNormalizedSourceSha256(
  bytes: Uint8Array | Buffer,
  mimeType?: string
): string {
  const cleanMime = String(mimeType || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const isSvgImage = cleanMime === 'image/svg+xml';
  const isTextLike =
    !isSvgImage &&
    (cleanMime.startsWith('text/') ||
      cleanMime === 'application/json' ||
      cleanMime === 'application/ld+json' ||
      cleanMime === 'application/xml' ||
      cleanMime === 'application/xhtml+xml' ||
      cleanMime.endsWith('+json') ||
      cleanMime.endsWith('+xml'));
  if (isTextLike) {
    let normalizedText = Buffer.from(bytes)
      .toString('utf-8')
      .replace(/\r\n/g, '\n')
      .trimEnd();
    if (cleanMime.includes('xml') && /FeatureCollection\b/.test(normalizedText)) {
      normalizedText = normalizedText.replace(
        /(<(?:[\w.-]+:)?FeatureCollection\b[^>]*?)\s+timeStamp=(?:"[^"]*"|'[^']*')/g,
        '$1'
      );
    } else if (
      (cleanMime === 'application/json' || cleanMime.endsWith('+json')) &&
      /"type"\s*:\s*"FeatureCollection"/.test(normalizedText)
    ) {
      normalizedText = normalizedText.replace(
        /"timeStamp"\s*:\s*"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})"/g,
        '"timeStamp":""'
      );
    }
    return crypto.createHash('sha256').update(normalizedText, 'utf-8').digest('hex');
  }
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

async function readBoundedBytes(
  res: Response,
  maxBytes: number
): Promise<Uint8Array> {
  if (!res.body) {
    const ab = await res.arrayBuffer();
    const view = new Uint8Array(ab);
    return view.byteLength > maxBytes ? view.subarray(0, maxBytes) : view;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const remaining = maxBytes - total;
      const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
      chunks.push(slice);
      total += slice.byteLength;
      if (value.byteLength >= remaining) break;
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Ignore stream cancel errors after bounded prefix read
    }
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    combined.set(c, offset);
    offset += c.byteLength;
  }
  return combined;
}

/**
 * Probes external `sources[]` across all OKF v0.3 concepts in `bundleRoot` at zero LLM token cost,
 * classifying each source as `'unchanged'`, `'modified'`, `'unreachable'`, or `'skipped'`.
 * When `options.stamp` is `true`, persists `x-okstudio-content-sha256` (and `x-okstudio-etag` / `last_modified` when available)
 * onto reachable `sources[]` entries without altering `generated.at` (`SPEC.md` §5.2).
 */
export async function checkOkfBundleDrift(
  bundleRoot: string = './workspace/bundle',
  options?: OkfBundleDriftOptions
): Promise<OkfBundleDriftReport> {
  const resolvedBundle = path.resolve(bundleRoot);
  if (!fs.existsSync(resolvedBundle) || !fs.statSync(resolvedBundle).isDirectory()) {
    throw new Error(`OKF bundle directory not found: ${resolvedBundle}`);
  }

  const concurrency = Math.max(1, Math.min(24, options?.concurrency ?? 6));
  const maxPerHostConcurrency = Math.max(
    1,
    Math.min(concurrency, options?.maxPerHostConcurrency ?? 1)
  );
  const timeoutMs = Math.max(500, options?.timeoutMs ?? 6000);
  const maxBytes = Math.max(1024, options?.maxBytes ?? DEFAULT_DRIFT_MAX_BYTES);
  const fetchFn = options?.fetchImpl ?? globalThis.fetch;
  const hasCustomFetch = Boolean(options?.fetchImpl);
  const minPerHostIntervalMs = Math.max(
    0,
    Math.min(2000, options?.minPerHostIntervalMs ?? (hasCustomFetch ? 0 : 150))
  );
  const checkedAt = new Date().toISOString();

  const mdFiles: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        const base = entry.name.toLowerCase();
        if (base === 'index.md' || base === 'log.md') continue;
        mdFiles.push(full);
      }
    }
  };
  walk(resolvedBundle);
  mdFiles.sort((a, b) => a.localeCompare(b));

  interface SourceProbeBucket {
    probeUrl: string;
    representativeResource: string;
    recordedLastModified?: string;
    recordedRetrievedAt?: string;
    recordedEtag?: string;
    recordedSha256?: string;
    recordedMimeType?: string;
    needsBodyHash: boolean;
    refs: OkfSourceDriftReference[];
  }

  const probeBuckets = new Map<string, SourceProbeBucket>();
  const skippedItems: OkfSourceDriftItem[] = [];
  let conceptsScanned = 0;

  for (const filePath of mdFiles) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    let doc;
    try {
      doc = parseOkfDocument(raw);
    } catch {
      continue;
    }
    if (!doc.hasFrontmatter || isOkfBlank(doc.frontmatter?.type)) continue;
    conceptsScanned++;
    const relNoExt = path
      .relative(resolvedBundle, filePath)
      .replace(/\\/g, '/')
      .replace(/\.md$/i, '');
    const rawSources = isOkfBlank(doc.frontmatter.sources)
      ? []
      : Array.isArray(doc.frontmatter.sources)
        ? doc.frontmatter.sources
        : [doc.frontmatter.sources];

    for (const entry of rawSources) {
      if (!entry || typeof entry !== 'object' || isOkfBlank(entry.resource)) continue;
      const resource = String(entry.resource).trim();
      const ref: OkfSourceDriftReference = {
        conceptId: relNoExt,
        filePath,
        ...(typeof entry.id === 'string' && entry.id.trim() ? { sourceId: entry.id.trim() } : {}),
        ...(typeof entry.title === 'string' && entry.title.trim() ? { title: entry.title.trim() } : {}),
      };
      if (!/^https?:\/\//i.test(resource)) {
        skippedItems.push({
          resource,
          probeUrl: resource,
          verdict: 'skipped',
          reason: 'local bundle path or non-HTTP scope descriptor',
          referencedBy: [ref],
        });
        continue;
      }

      const probeUrl = resource.split('#')[0];
      const existing = probeBuckets.get(probeUrl);
      const rawShaVal = entry['x-okstudio-content-sha256'] ?? entry['x-content-sha256'];
      const entrySha =
        typeof rawShaVal === 'string' && rawShaVal.trim()
          ? rawShaVal.trim().toLowerCase()
          : undefined;
      const rawEtagVal = entry['x-okstudio-etag'] ?? entry['x-etag'];
      const entryEtag = normalizeEtagValue(
        typeof rawEtagVal === 'string' ? rawEtagVal : undefined
      );
      const entryLastMod =
        !isOkfBlank(entry.last_modified) ? String(entry.last_modified).trim() : undefined;
      const entryRetrievedAt =
        !isOkfBlank(entry.retrieved_at) ? String(entry.retrieved_at).trim() : undefined;
      const entryMime =
        typeof entry.mime_type === 'string' && entry.mime_type.trim()
          ? entry.mime_type.trim()
          : undefined;

      if (existing) {
        existing.refs.push(ref);
        if (!existing.recordedSha256 && entrySha) existing.recordedSha256 = entrySha;
        if (!existing.recordedEtag && entryEtag) existing.recordedEtag = entryEtag;
        if (!existing.recordedLastModified && entryLastMod) existing.recordedLastModified = entryLastMod;
        if (!existing.recordedRetrievedAt && entryRetrievedAt) existing.recordedRetrievedAt = entryRetrievedAt;
        if (!existing.recordedMimeType && entryMime) existing.recordedMimeType = entryMime;
        if (entrySha || options?.stamp) existing.needsBodyHash = true;
      } else {
        probeBuckets.set(probeUrl, {
          probeUrl,
          representativeResource: resource,
          recordedLastModified: entryLastMod,
          recordedRetrievedAt: entryRetrievedAt,
          recordedEtag: entryEtag,
          recordedSha256: entrySha,
          recordedMimeType: entryMime,
          needsBodyHash: Boolean(entrySha || options?.stamp),
          refs: [ref],
        });
      }
    }
  }

  const buckets = Array.from(probeBuckets.values());
  const probedItems: OkfSourceDriftItem[] = new Array(buckets.length);
  let cursor = 0;

  const probeSingle = async (bucket: SourceProbeBucket): Promise<OkfSourceDriftItem> => {
    const runFetch = async (method: 'HEAD' | 'GET'): Promise<Response> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const headers: Record<string, string> = {
          'User-Agent': 'Open-Knowledge-Studio-DriftCheck/2.0',
          Accept: '*/*',
        };
        if (method === 'GET') {
          headers.Range = `bytes=0-${maxBytes - 1}`;
        }
        return await fetchFn(bucket.probeUrl, {
          method,
          headers,
          redirect: 'follow',
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      let res: Response;
      let usedGet = false;
      const executeMethodWith429Retry = async (
        initialMethod: 'HEAD' | 'GET'
      ): Promise<{ response: Response; didGet: boolean }> => {
        let methodUsed = initialMethod;
        let currentRes: Response;
        if (methodUsed === 'GET') {
          currentRes = await runFetch('GET');
        } else {
          try {
            currentRes = await runFetch('HEAD');
            if (
              currentRes.status === 405 ||
              currentRes.status === 501 ||
              currentRes.status === 403 ||
              currentRes.status === 404
            ) {
              methodUsed = 'GET';
              currentRes = await runFetch('GET');
            }
          } catch {
            methodUsed = 'GET';
            currentRes = await runFetch('GET');
          }
        }
        for (let retry429 = 0; retry429 < 2 && currentRes.status === 429; retry429++) {
          if (methodUsed === 'GET' && currentRes.body) {
            try {
              await currentRes.body.cancel();
            } catch {
              // Ignore body cancel before 429 retry
            }
          }
          const retryAfterRaw = currentRes.headers.get('retry-after');
          const retryAfterSec =
            retryAfterRaw && /^\s*\d+(?:\.\d+)?\s*$/.test(retryAfterRaw)
              ? Number(retryAfterRaw.trim())
              : Number.NaN;
          const rawBackoffMs = Number.isFinite(retryAfterSec)
            ? Math.max(300, Math.min(3000, Math.round(retryAfterSec * 1000)))
            : 750 * (retry429 + 1);
          const backoffMs = hasCustomFetch ? Math.min(rawBackoffMs, 30) : rawBackoffMs;
          await new Promise((r) => setTimeout(r, backoffMs));
          currentRes = await runFetch(methodUsed);
        }
        return { response: currentRes, didGet: methodUsed === 'GET' };
      };

      const fetched = await executeMethodWith429Retry(bucket.needsBodyHash ? 'GET' : 'HEAD');
      res = fetched.response;
      usedGet = fetched.didGet;

      const httpStatus = res.status;
      if (httpStatus >= 400) {
        if (usedGet && res.body) {
          try {
            await res.body.cancel();
          } catch {
            // Ignore body cancel
          }
        }
        const isBotWafOrPolicyRestricted =
          httpStatus === 401 || httpStatus === 403 || httpStatus === 429;
        const serverHdr = [
          res.headers.get('server') || '',
          res.headers.get('cf-mitigated') || '',
          res.headers.get('cf-ray') ? 'cloudflare' : '',
          res.headers.get('x-waf-event') || '',
        ]
          .filter(Boolean)
          .join(' ');
        const wafHint = /cloudflare|akamai|cloudfront|sucuri|imperva|azurefrontdoor|challenge/i.test(
          serverHdr
        );
        const restrictedReason =
          httpStatus === 429
            ? 'HTTP 429 (rate-limited during automated probe; verify manually)'
            : wafHint
              ? `HTTP ${httpStatus} (automated probe restricted by origin WAF/CDN; verify manually)`
              : `HTTP ${httpStatus} (automated probe restricted by origin access policy; verify manually)`;
        return {
          resource: bucket.representativeResource,
          probeUrl: bucket.probeUrl,
          verdict: isBotWafOrPolicyRestricted ? 'restricted' : 'unreachable',
          httpStatus,
          reason: isBotWafOrPolicyRestricted ? restrictedReason : `HTTP ${httpStatus}`,
          ...(bucket.recordedLastModified ? { recordedLastModified: bucket.recordedLastModified } : {}),
          ...(bucket.recordedEtag ? { recordedEtag: bucket.recordedEtag } : {}),
          ...(bucket.recordedSha256 ? { recordedSha256: bucket.recordedSha256 } : {}),
          referencedBy: bucket.refs,
        };
      }

      const rawLiveLastMod = res.headers.get('last-modified');
      const liveLastModMs = rawLiveLastMod ? Date.parse(rawLiveLastMod) : Number.NaN;
      const rawDateHeader = res.headers.get('date');
      const dateHeaderMs = rawDateHeader ? Date.parse(rawDateHeader) : Number.NaN;
      const rawAgeHeader = res.headers.get('age') ?? res.headers.get('x-age');
      const parsedAgeSec =
        rawAgeHeader !== null && /^\s*\d+(?:\.\d+)?\s*$/.test(rawAgeHeader)
          ? Number(rawAgeHeader.trim())
          : Number.NaN;
      const originRenderDateMs =
        !Number.isNaN(dateHeaderMs) && Number.isFinite(parsedAgeSec) && parsedAgeSec >= 0
          ? dateHeaderMs - parsedAgeSec * 1000
          : dateHeaderMs;
      const liveEtagRaw = normalizeEtagValue(res.headers.get('etag'));
      const numericEpochEtagMatch = liveEtagRaw?.match(/^(\d{9,11})(?:-(?:gzip|br|deflate))?$/i);
      const isEpochTimestampEtag =
        Boolean(numericEpochEtagMatch) &&
        !Number.isNaN(liveLastModMs) &&
        Math.abs(Number(numericEpochEtagMatch![1]) * 1000 - liveLastModMs) <= 5_000;
      const isDynamicLastModEcho =
        !Number.isNaN(liveLastModMs) &&
        ((!Number.isNaN(originRenderDateMs) && Math.abs(liveLastModMs - originRenderDateMs) <= 15_000) ||
          (!Number.isNaN(dateHeaderMs)
            ? Math.abs(liveLastModMs - dateHeaderMs) <= 10_000
            : Math.abs(liveLastModMs - Date.now()) <= 5_000) ||
          (isEpochTimestampEtag && Number.isFinite(parsedAgeSec)));
      const liveLastModified = !Number.isNaN(liveLastModMs)
        ? new Date(liveLastModMs).toISOString()
        : undefined;
      const liveEtag = isDynamicLastModEcho && isEpochTimestampEtag ? undefined : liveEtagRaw;
      const liveMime = res.headers.get('content-type') || bucket.recordedMimeType;

      let liveSha256: string | undefined;
      if (usedGet && bucket.needsBodyHash) {
        const bytes = await readBoundedBytes(res, maxBytes);
        liveSha256 = computeNormalizedSourceSha256(bytes, liveMime || undefined);
      } else if (usedGet && res.body) {
        try {
          await res.body.cancel();
        } catch {
          // Ignore body cancel
        }
      }

      let verdict: OkfSourceDriftVerdict = 'unchanged';
      let reason = 'HTTP 2xx reachable; no drift signals detected';

      if (bucket.recordedSha256 && liveSha256) {
        if (bucket.recordedSha256 !== liveSha256) {
          verdict = 'modified';
          reason = `content sha256 changed (${bucket.recordedSha256.slice(0, 12)} -> ${liveSha256.slice(0, 12)})`;
        } else {
          reason = `content sha256 verified (${liveSha256.slice(0, 12)})`;
        }
      } else if (bucket.recordedEtag && liveEtag) {
        if (bucket.recordedEtag !== liveEtag) {
          verdict = 'modified';
          reason = `HTTP ETag changed (${bucket.recordedEtag} -> ${liveEtag})`;
        } else {
          reason = `HTTP ETag verified (${liveEtag})`;
        }
      } else if (!Number.isNaN(liveLastModMs)) {
        if (isDynamicLastModEcho) {
          reason =
            'HTTP 2xx reachable (dynamic server-clock Last-Modified ignored; run --stamp for SHA-256 tracking)';
        } else {
          const recordedModMs = bucket.recordedLastModified
            ? parseOkfTimestampMs(bucket.recordedLastModified)
            : undefined;
          const retrievedMs = bucket.recordedRetrievedAt
            ? parseOkfTimestampMs(bucket.recordedRetrievedAt)
            : undefined;
          if (recordedModMs !== undefined && Math.abs(liveLastModMs - recordedModMs) > 1000) {
            verdict = 'modified';
            reason = `Last-Modified changed (${bucket.recordedLastModified} -> ${liveLastModified})`;
          } else if (
            recordedModMs === undefined &&
            retrievedMs !== undefined &&
            liveLastModMs > retrievedMs + 1000
          ) {
            verdict = 'modified';
            reason = `Last-Modified (${liveLastModified}) is newer than retrieved_at (${bucket.recordedRetrievedAt})`;
          } else if (recordedModMs !== undefined) {
            reason = `Last-Modified verified (${liveLastModified})`;
          }
        }
      }

      return {
        resource: bucket.representativeResource,
        probeUrl: bucket.probeUrl,
        verdict,
        httpStatus,
        reason,
        ...(bucket.recordedLastModified ? { recordedLastModified: bucket.recordedLastModified } : {}),
        ...(liveLastModified ? { liveLastModified } : {}),
        ...(isDynamicLastModEcho ? { dynamicLastModified: true } : {}),
        ...(bucket.recordedEtag ? { recordedEtag: bucket.recordedEtag } : {}),
        ...(liveEtag ? { liveEtag } : {}),
        ...(bucket.recordedSha256 ? { recordedSha256: bucket.recordedSha256 } : {}),
        ...(liveSha256 ? { liveSha256 } : {}),
        referencedBy: bucket.refs,
      };
    } catch (err: any) {
      const causeCode = String(err?.cause?.code || err?.code || '').trim();
      const causeMsg = String(err?.cause?.message || err?.message || err || '');
      const isMissingIntermediateTlsChain =
        causeCode === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
        causeCode === 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY' ||
        causeCode === 'UNABLE_TO_GET_ISSUER_CERT' ||
        /unable to verify the first certificate|unable to get local issuer certificate/i.test(
          causeMsg
        );
      if (isMissingIntermediateTlsChain) {
        return {
          resource: bucket.representativeResource,
          probeUrl: bucket.probeUrl,
          verdict: 'restricted',
          reason:
            'TLS intermediate certificate omitted by origin server (browser AIA required; verify manually)',
          ...(bucket.recordedLastModified ? { recordedLastModified: bucket.recordedLastModified } : {}),
          ...(bucket.recordedEtag ? { recordedEtag: bucket.recordedEtag } : {}),
          ...(bucket.recordedSha256 ? { recordedSha256: bucket.recordedSha256 } : {}),
          referencedBy: bucket.refs,
        };
      }
      const errMsg =
        err?.name === 'AbortError'
          ? `timeout after ${timeoutMs}ms`
          : String(err?.message || err || 'network failure');
      return {
        resource: bucket.representativeResource,
        probeUrl: bucket.probeUrl,
        verdict: 'unreachable',
        reason: errMsg,
        ...(bucket.recordedLastModified ? { recordedLastModified: bucket.recordedLastModified } : {}),
        ...(bucket.recordedEtag ? { recordedEtag: bucket.recordedEtag } : {}),
        ...(bucket.recordedSha256 ? { recordedSha256: bucket.recordedSha256 } : {}),
        referencedBy: bucket.refs,
      };
    }
  };

  const inFlightByHost = new Map<string, number>();
  const lastCompletedByHost = new Map<string, number>();
  const hostWaitQueues = new Map<string, Array<() => void>>();
  const getHostKey = (urlStr: string): string => {
    try {
      return new URL(urlStr).hostname.toLowerCase() || '_';
    } catch {
      return '_';
    }
  };
  const acquireHostSlot = async (hostKey: string): Promise<void> => {
    const active = inFlightByHost.get(hostKey) ?? 0;
    if (active >= maxPerHostConcurrency) {
      await new Promise<void>((resolve) => {
        const q = hostWaitQueues.get(hostKey) ?? [];
        q.push(resolve);
        hostWaitQueues.set(hostKey, q);
      });
    } else {
      inFlightByHost.set(hostKey, active + 1);
    }
    if (minPerHostIntervalMs > 0) {
      const lastDone = lastCompletedByHost.get(hostKey);
      if (lastDone !== undefined) {
        const elapsed = Date.now() - lastDone;
        if (elapsed < minPerHostIntervalMs) {
          await new Promise((r) => setTimeout(r, minPerHostIntervalMs - elapsed));
        }
      }
    }
  };
  const releaseHostSlot = (hostKey: string): void => {
    if (minPerHostIntervalMs > 0) {
      lastCompletedByHost.set(hostKey, Date.now());
    }
    const q = hostWaitQueues.get(hostKey);
    if (q && q.length > 0) {
      const next = q.shift()!;
      if (q.length === 0) hostWaitQueues.delete(hostKey);
      next();
      return;
    }
    const active = (inFlightByHost.get(hostKey) ?? 1) - 1;
    if (active <= 0) inFlightByHost.delete(hostKey);
    else inFlightByHost.set(hostKey, active);
  };

  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, buckets.length)) }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= buckets.length) break;
      const bucket = buckets[idx];
      const hostKey = getHostKey(bucket.probeUrl);
      await acquireHostSlot(hostKey);
      try {
        probedItems[idx] = await probeSingle(bucket);
      } finally {
        releaseHostSlot(hostKey);
      }
    }
  });
  if (buckets.length > 0) {
    await Promise.all(workers);
  }

  let stampedConcepts = 0;
  if (options?.stamp) {
    const resultByProbe = new Map<string, OkfSourceDriftItem>();
    for (const item of probedItems) {
      resultByProbe.set(item.probeUrl, item);
    }
    for (const filePath of mdFiles) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      let doc;
      try {
        doc = parseOkfDocument(raw);
      } catch {
        continue;
      }
      if (!doc.hasFrontmatter || !Array.isArray(doc.frontmatter?.sources)) continue;
      let changed = false;
      for (const src of doc.frontmatter.sources) {
        if (!src || typeof src !== 'object' || isOkfBlank(src.resource)) continue;
        const probeUrl = String(src.resource).trim().split('#')[0];
        const hit = resultByProbe.get(probeUrl);
        if (
          !hit ||
          hit.verdict === 'unreachable' ||
          hit.verdict === 'restricted' ||
          hit.verdict === 'skipped'
        ) {
          continue;
        }
        if (
          hit.liveSha256 &&
          (src['x-okstudio-content-sha256'] !== hit.liveSha256 || 'x-content-sha256' in src)
        ) {
          src['x-okstudio-content-sha256'] = hit.liveSha256;
          delete src['x-content-sha256'];
          changed = true;
        } else if ('x-content-sha256' in src) {
          if (!src['x-okstudio-content-sha256'] && typeof src['x-content-sha256'] === 'string') {
            src['x-okstudio-content-sha256'] = src['x-content-sha256'];
          }
          delete src['x-content-sha256'];
          changed = true;
        }
        if (
          hit.liveEtag &&
          (src['x-okstudio-etag'] !== hit.liveEtag || 'x-etag' in src)
        ) {
          src['x-okstudio-etag'] = hit.liveEtag;
          delete src['x-etag'];
          changed = true;
        } else if ('x-etag' in src) {
          if (!src['x-okstudio-etag'] && typeof src['x-etag'] === 'string') {
            src['x-okstudio-etag'] = src['x-etag'];
          }
          delete src['x-etag'];
          changed = true;
        }
        if (hit.liveLastModified && !hit.dynamicLastModified && isOkfBlank(src.last_modified)) {
          src.last_modified = hit.liveLastModified;
          changed = true;
        }
      }
      if (changed) {
        fs.writeFileSync(filePath, serializeOkfDocument(doc), 'utf-8');
        stampedConcepts++;
      }
    }
  }

  const allItems = [...probedItems, ...skippedItems];
  const unchanged = probedItems.filter((i) => i.verdict === 'unchanged').length;
  const modified = probedItems.filter((i) => i.verdict === 'modified').length;
  const restricted = probedItems.filter((i) => i.verdict === 'restricted').length;
  const unreachable = probedItems.filter((i) => i.verdict === 'unreachable').length;
  const skipped = skippedItems.length;
  const passed =
    unreachable === 0 &&
    (!options?.strict || modified === 0) &&
    (!options?.failOnRestricted || restricted === 0);

  return {
    bundle: resolvedBundle,
    checkedAt,
    conceptsScanned,
    uniqueSourcesProbed: probedItems.length,
    unchanged,
    modified,
    restricted,
    unreachable,
    skipped,
    stampedConcepts,
    passed,
    items: allItems,
  };
}

export function formatOkfBundleDrift(report: OkfBundleDriftReport): string {
  const lines: string[] = [];
  lines.push(`=== OKF v0.3 Source Drift & Link-Rot Report (${report.bundle}) ===`);
  lines.push(
    `Concepts scanned: ${report.conceptsScanned} | Unique HTTP sources probed: ${report.uniqueSourcesProbed} | Unchanged: ${report.unchanged} | Modified: ${report.modified} | Restricted: ${report.restricted} | Unreachable: ${report.unreachable} | Skipped: ${report.skipped}`
  );
  if (report.stampedConcepts > 0) {
    lines.push(`Stamped provenance digests on ${report.stampedConcepts} concept file(s).`);
  }
  for (const item of report.items) {
    if (item.verdict === 'skipped') continue;
    const badge =
      item.verdict === 'unchanged'
        ? '[OK]'
        : item.verdict === 'modified'
          ? '[MODIFIED]'
          : item.verdict === 'restricted'
            ? '[RESTRICTED]'
            : '[UNREACHABLE]';
    const refs = item.referencedBy
      .map((r) => (r.sourceId ? `${r.conceptId}#${r.sourceId}` : r.conceptId))
      .join(', ');
    lines.push(`  ${badge} ${item.probeUrl} — ${item.reason} (used by: ${refs})`);
  }
  return lines.join('\n');
}
