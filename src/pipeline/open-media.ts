import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import {
  type DecisionQuestionSpec,
  detectMediaMimeAndExtension,
  evaluateDecisions,
  executeWithRetryAndFallback,
  getApiKey,
  resolveOksModelStack,
} from '../interactions/index.js';
import { parseOkfDocument } from '../okf/index.js';
import { resolveDownstreamRunId } from './prosody.js';
import {
  type VisualReferenceLicenseRecord,
  verifyVisualReferenceLicense,
} from './stages-multimodal.js';
import {
  collectWorkspaceAndRunSources,
  traverseVerifiedSourceGraph,
} from './source-traversal.js';

export type OpenMediaProviderId = 'commons' | 'openverse' | 'wms' | 'source-graph';

export interface OpenMediaLicenseInspection {
  allowed: boolean;
  canonicalLicense: string;
  isPublicDomain: boolean;
  isShareAlike: boolean;
  reason: string;
}

export interface OpenMediaCandidate {
  provider: OpenMediaProviderId;
  title: string;
  downloadUrl: string;
  sourceUrl: string;
  license: string;
  licenseUrl?: string;
  author?: string;
  width?: number;
  height?: number;
  mimeHint?: string;
  isPublicDomain: boolean;
  isShareAlike: boolean;
  score: number;
}

export interface ManifestedOpenMediaRecord extends VisualReferenceLicenseRecord {
  provider?: OpenMediaProviderId;
  licenseUrl?: string;
  mimeType?: string;
  bytes?: number;
  sha256?: string;
  retrievedAt?: string;
}

export interface HarvestOpenMediaOptions {
  workspaceRoot?: string;
  query?: string;
  runId?: string;
  slots?: string[] | '*';
  providers?: OpenMediaProviderId[];
  maxAssets?: number;
  allowShareAlike?: boolean;
  includeMaps?: boolean;
  visualQa?: boolean;
  lat?: number;
  lon?: number;
  mapSpanDeg?: number;
  wmsUrl?: string;
  wmsLicense?: string;
  wmsAuthor?: string;
  wmsTitle?: string;
  wmsSourceUrl?: string;
  dryRun?: boolean;
}

export interface HarvestedOpenMediaAsset {
  file: string;
  fullPath: string;
  provider: OpenMediaProviderId;
  title: string;
  license: string;
  author?: string;
  sourceUrl: string;
  slots: string[] | '*';
  mimeType: string;
  bytes: number;
  sha256: string;
}

export interface HarvestOpenMediaResult {
  workspaceRoot: string;
  manifestPath: string;
  queriesExecuted: Array<{ slot: string; query: string; providers: OpenMediaProviderId[] }>;
  coordinatesDetected?: { lat: number; lon: number; source: string };
  candidatesInspected: number;
  blockedByLicenseCount: number;
  visualQaRejectedCount: number;
  skippedAbstractSlots: string[];
  reusedSlotMappings: Array<{ slot: string; file: string }>;
  harvested: HarvestedOpenMediaAsset[];
  skippedReasons: string[];
  dryRun: boolean;
}

const OKS_OPEN_MEDIA_USER_AGENT =
  'OpenKnowledgeStudio/2.0 (+https://github.com/CatoPaus/open-knowledge-studio)';

const BLOCKED_MEDIA_FILENAME_RE =
  /\b(?:logo|wordmark|icon|pictogram|coat[\s_-]*of[\s_-]*arms|flag[\s_-]*of|seal[\s_-]*of|signature|autograph|qr[\s_-]*code|barcode|stub[\s_-]*icon)\b/i;

/**
 * Strips HTML markup and normalizes creator/credit strings from MediaWiki `extmetadata` or Openverse fields.
 */
export function stripHtmlAndCleanCredit(rawHtml?: string): string {
  if (!rawHtml) return '';
  let text = String(rawHtml)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code >= 32 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ' ';
    });
  text = text
    .replace(/\b(?:Own work|Self-photographed|Transferred from [A-Za-z0-9.-]+)\b/gi, ' ')
    .replace(/\(\s*talk\s*(?:·|\|)\s*contribs\s*\)/gi, ' ')
    .replace(/\(\s*[,;:|·–—-]*\s*\)/g, ' ')
    .replace(/\bUser:/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:|·–—-]+|[\s,;:|·–—-]+$/g, '')
    .trim();
  if (/^(?:unknown|unknown author|ukjent|n\/a|none|anonymous)$/i.test(text)) {
    return '';
  }
  return text.length > 140 ? `${text.slice(0, 137).trim()}...` : text;
}

/**
 * Deterministically normalizes machine-readable license tags from Wikimedia Commons (`extmetadata`),
 * Openverse (`license` + `license_version`), or OGC open-data portals into canonical SPDX/OKS identifiers.
 *
 * By default (`allowShareAlike = false`), excludes `-SA` (ShareAlike) licenses so Stage 3 AI derivatives
 * carry zero viral ShareAlike licensing obligations, permitting only Public Domain (`Public Domain`,
 * `CC0-1.0`, `PDM-1.0`, `US-GOV-PD`) and permissive attribution licenses (`CC-BY*`, `NLOD-2.0`, `OGL-V3.0`).
 */
export function normalizeOpenMediaLicense(input: {
  rawLicense?: string;
  licenseUrl?: string;
  usageTerms?: string;
  nonFree?: string;
  restrictions?: string;
  allowShareAlike?: boolean;
}): OpenMediaLicenseInspection {
  const nonFree = String(input.nonFree || '').trim().toLowerCase();
  if (nonFree === 'true' || nonFree === '1' || nonFree === 'yes') {
    return {
      allowed: false,
      canonicalLicense: 'NON-FREE',
      isPublicDomain: false,
      isShareAlike: false,
      reason: 'Source metadata marks asset as non-free.',
    };
  }
  const restrictions = String(input.restrictions || '').trim().toLowerCase();
  if (restrictions && /\b(?:non-free|copyrighted|no-derivatives)\b/i.test(restrictions)) {
    return {
      allowed: false,
      canonicalLicense: 'RESTRICTED',
      isPublicDomain: false,
      isShareAlike: false,
      reason: `Source metadata carries restriction (${restrictions}).`,
    };
  }

  const combined = [input.rawLicense || '', input.licenseUrl || '', input.usageTerms || '']
    .join(' | ')
    .trim();
  if (!combined || combined === '| |') {
    return {
      allowed: false,
      canonicalLicense: 'UNLICENSED',
      isPublicDomain: false,
      isShareAlike: false,
      reason: 'Missing machine-readable license metadata.',
    };
  }

  // 1. Hard-block NoDerivatives (-ND) and NonCommercial (-NC) first
  if (
    /\b(?:cc[\s-]*by(?:[\s-]*nc)?[\s-]*nd|by-nd|by-nc-nd|noderiv|no[\s-]*derivatives)\b/i.test(
      combined
    ) ||
    /\/licenses\/by(?:-nc)?-nd\//i.test(combined)
  ) {
    return {
      allowed: false,
      canonicalLicense: 'CC-BY-ND',
      isPublicDomain: false,
      isShareAlike: false,
      reason: 'NoDerivatives (-ND) license prohibits Stage 3 derivative visual conditioning.',
    };
  }
  if (
    /\b(?:cc[\s-]*by[\s-]*nc|by-nc|noncommercial|non[\s-]*commercial)\b/i.test(combined) ||
    /\/licenses\/by-nc/i.test(combined)
  ) {
    return {
      allowed: false,
      canonicalLicense: 'CC-BY-NC',
      isPublicDomain: false,
      isShareAlike: false,
      reason: 'NonCommercial (-NC) license is excluded for commercial-safe bundles.',
    };
  }

  // 2. Public Domain / CC0 / PDM / US Federal Gov PD
  if (/\bcc0(?:\s*1\.0)?\b/i.test(combined) || /\/publicdomain\/zero\//i.test(combined)) {
    return {
      allowed: true,
      canonicalLicense: 'CC0-1.0',
      isPublicDomain: true,
      isShareAlike: false,
      reason: 'Verified CC0 1.0 Public Domain Dedication.',
    };
  }
  if (
    /\bpdm(?:\s*1\.0|-1\.0)?\b/i.test(combined) ||
    /\bpublic\s+domain\s+mark\b/i.test(combined) ||
    /\/publicdomain\/mark\//i.test(combined)
  ) {
    return {
      allowed: true,
      canonicalLicense: 'PDM-1.0',
      isPublicDomain: true,
      isShareAlike: false,
      reason: 'Verified Public Domain Mark 1.0.',
    };
  }
  if (/\b(?:pd-usgov|us-gov-pd|us[\s-]*gov[\s-]*public[\s-]*domain)\b/i.test(combined)) {
    return {
      allowed: true,
      canonicalLicense: 'US-GOV-PD',
      isPublicDomain: true,
      isShareAlike: false,
      reason: 'Verified U.S. Federal Government Public Domain work (17 U.S.C. § 105).',
    };
  }
  if (
    /\bpublic[\s-]*domain\b/i.test(combined) ||
    /\bpd-(?:old|art|1923|author|self|ineligible|textlogo|chem|shape|simple)\b/i.test(combined) ||
    /\bno\s+known\s+copyright\s+restrictions\b/i.test(combined) ||
    /\bfalt\s+i\s+det\s+fri\b/i.test(combined) ||
    /\bbildet\s+kan\s+fritt\s+gjengis\b/i.test(combined) ||
    /\b(?:offentlig\s+eiendom|allm[äa]n\s+egendom|fri\s+fr[åa]n\s+upphovsr[äa]tt|gemeinfrei|domaine\s+public|dominio\s+p[úu]blico)\b/i.test(
      combined
    )
  ) {
    return {
      allowed: true,
      canonicalLicense: 'Public Domain',
      isPublicDomain: true,
      isShareAlike: false,
      reason: 'Verified Public Domain work.',
    };
  }

  // 3. ShareAlike (-SA): opt-in only
  if (
    /\b(?:cc[\s-]*by[\s-]*sa|by-sa|share[\s-]*alike)\b/i.test(combined) ||
    /\/licenses\/by-sa\//i.test(combined)
  ) {
    const verMatch = combined.match(/\b([1-4]\.[05])\b/);
    const ver = verMatch ? verMatch[1] : '4.0';
    const canonicalSa = ['4.0', '3.0', '2.0'].includes(ver)
      ? `CC-BY-SA-${ver}`
      : 'CC-BY-SA';
    if (!input.allowShareAlike) {
      return {
        allowed: false,
        canonicalLicense: canonicalSa,
        isPublicDomain: false,
        isShareAlike: true,
        reason: `ShareAlike license (${canonicalSa}) excluded by default to avoid viral ShareAlike obligations on generated visuals (pass --allow-sa to include).`,
      };
    }
    return {
      allowed: true,
      canonicalLicense: canonicalSa,
      isPublicDomain: false,
      isShareAlike: true,
      reason: `Opt-in ShareAlike license (${canonicalSa}) accepted.`,
    };
  }

  // 4. Open Government Attribution Licenses (NLOD 2.0, OGL v3.0)
  if (/\bnlod(?:\s*2\.0|-2\.0)?\b/i.test(combined) || /data\.norge\.no\/nlod/i.test(combined)) {
    return {
      allowed: true,
      canonicalLicense: 'NLOD-2.0',
      isPublicDomain: false,
      isShareAlike: false,
      reason: 'Verified Open Government Data License (NLOD 2.0).',
    };
  }
  if (
    /\bogl(?:[\s-]*v?3\.0)?\b/i.test(combined) ||
    /nationalarchives\.gov\.uk\/doc\/open-government-licence/i.test(combined)
  ) {
    return {
      allowed: true,
      canonicalLicense: 'OGL-V3.0',
      isPublicDomain: false,
      isShareAlike: false,
      reason: 'Verified Open Government Licence v3.0.',
    };
  }

  // 5. Creative Commons Attribution (CC-BY without -SA, -NC, -ND)
  if (
    /\b(?:cc[\s-]*by|by)(?:[\s-]*(?:[1-4]\.[05]))?\b/i.test(combined) ||
    /\/licenses\/by\/[1-4]\.[05]/i.test(combined)
  ) {
    const verMatch =
      combined.match(/\/licenses\/by\/([1-4]\.[05])/i) ||
      combined.match(/\b(?:cc[\s-]*by|by)[\s-]*([1-4]\.[05])\b/i);
    const ver = verMatch ? verMatch[1] : '';
    const canonicalBy = ['4.0', '3.0', '2.5', '2.0'].includes(ver)
      ? `CC-BY-${ver}`
      : 'CC-BY';
    return {
      allowed: true,
      canonicalLicense: canonicalBy,
      isPublicDomain: false,
      isShareAlike: false,
      reason: `Verified permissive Creative Commons Attribution (${canonicalBy}).`,
    };
  }

  return {
    allowed: false,
    canonicalLicense: 'UNRECOGNIZED',
    isPublicDomain: false,
    isShareAlike: false,
    reason: `Unrecognized or restricted license (${combined.slice(0, 80)}).`,
  };
}

/**
 * Extracts explicit WGS84 decimal site coordinates (`lat`, `lon`) from `workspace/bundle/references/*.md`
 * (or the latest run's `research_summary.md` as fallback) so open topographic WMS basemaps can be fetched
 * automatically for physical-site projects.
 */
export function extractWorkspaceGeoCoordinates(
  workspaceRoot: string
): { lat: number; lon: number; source: string } | null {
  const wsAbs = path.resolve(workspaceRoot);
  const candidateFiles: string[] = [];
  const refsDir = path.join(wsAbs, 'bundle', 'references');
  if (fs.existsSync(refsDir)) {
    for (const f of fs.readdirSync(refsDir).sort()) {
      if (f.endsWith('.md')) candidateFiles.push(path.join(refsDir, f));
    }
  }
  const resDir = path.join(wsAbs, 'bundle', 'research');
  if (fs.existsSync(resDir)) {
    for (const f of fs.readdirSync(resDir).sort()) {
      if (f.endsWith('.md')) candidateFiles.push(path.join(resDir, f));
    }
  }

  const decimalNsewRe =
    /\b(\d{1,2}\.\d{3,8})\s*°?\s*([NS])\s*[,;/]\s*(\d{1,3}\.\d{3,8})\s*°?\s*([EWØV])\b/i;
  const jsonLatLonRe =
    /["']?(?:lat|latitude|nord)["']?\s*[:=]\s*`?(-?\d{1,2}\.\d{3,8})`?[\s,;|/]+["']?(?:lon|lng|longitude|ost|east)["']?\s*[:=]\s*`?(-?\d{1,3}\.\d{3,8})`?/i;
  const wgs84PairRe =
    /(?:WGS\s*84|EPSG\s*:\s*4326|coordinates?|koordinat\w*)[^0-9\n-]{0,40}(-?\d{1,2}\.\d{3,8})\s*[,;/]\s*(-?\d{1,3}\.\d{3,8})/i;

  for (const filePath of candidateFiles) {
    let raw = '';
    try {
      raw = fs.readFileSync(filePath, 'utf-8');
    } catch {
      continue;
    }
    const relSource = path.relative(wsAbs, filePath).replace(/\\/g, '/');

    const m1 = raw.match(decimalNsewRe);
    if (m1) {
      const lat = Number(m1[1]) * (m1[2].toUpperCase() === 'S' ? -1 : 1);
      const isWest = m1[4].toUpperCase() === 'W' || m1[4].toUpperCase() === 'V';
      const lon = Number(m1[3]) * (isWest ? -1 : 1);
      if (Math.abs(lat) <= 85 && Math.abs(lon) <= 180) {
        return { lat, lon, source: relSource };
      }
    }

    const m2 = raw.match(jsonLatLonRe) || raw.match(wgs84PairRe);
    if (m2) {
      const lat = Number(m2[1]);
      const lon = Number(m2[2]);
      if (Math.abs(lat) <= 85 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)) {
        return { lat, lon, source: relSource };
      }
    }
  }
  return null;
}

/**
 * Resolves a keyless open-licensed government topographic WMS/export candidate for (`lat`, `lon`),
 * compensating longitude span by `1 / cos(lat)` so `1280x720` (`16:9`) basemaps have true geographic proportions.
 */
export function resolveRegionalOpenTopoWmsCandidate(
  lat: number,
  lon: number,
  latSpanDeg = 0.022
): OpenMediaCandidate | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) {
    return null;
  }
  const safeLatSpan = Math.max(0.004, Math.min(1.5, latSpanDeg));
  const cosLat = Math.max(0.32, Math.cos((lat * Math.PI) / 180));
  const lonSpan = (safeLatSpan / cosLat) * (16 / 9);
  const minLat = Number((lat - safeLatSpan / 2).toFixed(6));
  const maxLat = Number((lat + safeLatSpan / 2).toFixed(6));
  const minLon = Number((lon - lonSpan / 2).toFixed(6));
  const maxLon = Number((lon + lonSpan / 2).toFixed(6));

  // North America / US -> USGS The National Map (17 U.S.C. § 105 Public Domain)
  if (lat >= 18 && lat <= 72 && lon >= -170 && lon <= -60) {
    const url =
      `https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/export` +
      `?bbox=${minLon},${minLat},${maxLon},${maxLat}&bboxSR=4326&imageSR=4326&size=1280,720&format=png&f=image`;
    return {
      provider: 'wms',
      title: `USGS Topographic Site Map (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
      downloadUrl: url,
      sourceUrl: 'https://apps.nationalmap.gov/',
      license: 'US-GOV-PD',
      author: 'U.S. Geological Survey (USGS)',
      width: 1280,
      height: 720,
      mimeHint: 'image/png',
      isPublicDomain: true,
      isShareAlike: false,
      score: 95,
    };
  }

  // Nordic mainland / shelf -> Geonorge Open Topographic WMS (CC-BY-4.0)
  if (lat >= 57.5 && lat <= 71.5 && lon >= 4.0 && lon <= 31.5) {
    const url =
      `https://wms.geonorge.no/skwms1/wms.topo?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap` +
      `&LAYERS=topo&STYLES=&CRS=EPSG:4326&BBOX=${minLat},${minLon},${maxLat},${maxLon}` +
      `&WIDTH=1280&HEIGHT=720&FORMAT=image/png`;
    return {
      provider: 'wms',
      title: `Geonorge Topographic Site Map (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
      downloadUrl: url,
      sourceUrl: 'https://kartkatalog.geonorge.no/',
      license: 'CC-BY-4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      author: 'Kartverket (Geonorge)',
      width: 1280,
      height: 720,
      mimeHint: 'image/png',
      isPublicDomain: false,
      isShareAlike: false,
      score: 92,
    };
  }

  return null;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<any> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': OKS_OPEN_MEDIA_USER_AGENT,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }
  return res.json();
}

function parseWikimediaPagesToCandidates(
  pagesObj: Record<string, any> | undefined,
  allowShareAlike: boolean
): { candidates: OpenMediaCandidate[]; inspected: number; blockedByLicense: number } {
  const candidates: OpenMediaCandidate[] = [];
  let inspected = 0;
  let blockedByLicense = 0;
  if (!pagesObj || typeof pagesObj !== 'object') {
    return { candidates, inspected, blockedByLicense };
  }

  for (const page of Object.values(pagesObj)) {
    const rawPageTitle = String(page?.title || '').trim();
    if (!rawPageTitle || BLOCKED_MEDIA_FILENAME_RE.test(rawPageTitle)) continue;
    const ii = Array.isArray(page?.imageinfo) ? page.imageinfo[0] : null;
    if (!ii) continue;

    const origMime = String(ii.mime || '').toLowerCase();
    // Skip non-image audio/video/PDF documents; allow TIFF only if MediaWiki rendered a JPEG/PNG thumburl
    if (
      !origMime.startsWith('image/') ||
      origMime === 'image/svg+xml' ||
      origMime === 'image/gif'
    ) {
      continue;
    }
    const downloadUrl = String(ii.thumburl || ii.url || '').trim();
    if (!/^https?:\/\//i.test(downloadUrl)) continue;
    if (origMime === 'image/tiff' && !/\.(?:jpe?g|png)(?:\?|$)/i.test(downloadUrl)) {
      continue;
    }

    const w = Number(ii.thumbwidth || ii.width || 0);
    const h = Number(ii.thumbheight || ii.height || 0);
    if ((w > 0 && w < 420) || (h > 0 && h < 260)) continue;
    // Skip tall portrait scans (typically manuscripts, book pages, or posters unsuitable for 16:9 scene conditioning)
    if (w > 0 && h > 0 && h > w * 1.18) continue;

    inspected++;
    const em = ii.extmetadata || {};
    const licCheck = normalizeOpenMediaLicense({
      rawLicense: em.LicenseShortName?.value,
      licenseUrl: em.LicenseUrl?.value,
      usageTerms: em.UsageTerms?.value,
      nonFree: em.NonFree?.value,
      restrictions: em.Restrictions?.value,
      allowShareAlike,
    });
    if (!licCheck.allowed) {
      blockedByLicense++;
      continue;
    }

    const cleanAuthor =
      stripHtmlAndCleanCredit(em.Artist?.value) || stripHtmlAndCleanCredit(em.Credit?.value);
    if (!licCheck.isPublicDomain && !cleanAuthor) {
      blockedByLicense++;
      continue;
    }

    const cleanObjTitle =
      stripHtmlAndCleanCredit(em.ObjectName?.value) ||
      rawPageTitle.replace(/^File:/i, '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ').trim();
    const sourceUrl = String(
      ii.descriptionurl ||
        `https://commons.wikimedia.org/wiki/${encodeURIComponent(rawPageTitle.replace(/ /g, '_'))}`
    ).trim();

    const landscapeBonus = w > 0 && h > 0 && w >= h ? 12 : 0;
    const pdBonus = licCheck.isPublicDomain ? 15 : 0;
    candidates.push({
      provider: 'commons',
      title: cleanObjTitle,
      downloadUrl,
      sourceUrl,
      license: licCheck.canonicalLicense,
      ...(em.LicenseUrl?.value ? { licenseUrl: String(em.LicenseUrl.value).trim() } : {}),
      ...(cleanAuthor ? { author: cleanAuthor } : {}),
      ...(w > 0 ? { width: w } : {}),
      ...(h > 0 ? { height: h } : {}),
      mimeHint: origMime === 'image/tiff' ? 'image/jpeg' : origMime,
      isPublicDomain: licCheck.isPublicDomain,
      isShareAlike: licCheck.isShareAlike,
      score: 70 + pdBonus + landscapeBonus,
    });
  }

  return { candidates, inspected, blockedByLicense };
}

async function searchWikimediaCommons(
  query: string,
  allowShareAlike: boolean
): Promise<{ candidates: OpenMediaCandidate[]; inspected: number; blockedByLicense: number }> {
  const cleanQ = query.trim();
  if (!cleanQ) return { candidates: [], inspected: 0, blockedByLicense: 0 };

  const allCandidates: OpenMediaCandidate[] = [];
  let totalInspected = 0;
  let totalBlocked = 0;

  // 1. Direct File namespace search (ns=6)
  try {
    const fileSearchUrl =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json` +
      `&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(cleanQ)}` +
      `&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1280`;
    const fileData = await fetchJsonWithTimeout(fileSearchUrl);
    const parsed = parseWikimediaPagesToCandidates(fileData?.query?.pages, allowShareAlike);
    allCandidates.push(...parsed.candidates);
    totalInspected += parsed.inspected;
    totalBlocked += parsed.blockedByLicense;
  } catch {
    // Non-fatal provider fallback
  }

  // 2. Curated Category namespace search (ns=14) -> categorymembers (type=file)
  try {
    const catSearchUrl =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json` +
      `&list=search&srnamespace=14&srlimit=2&srsearch=${encodeURIComponent(cleanQ)}`;
    const catData = await fetchJsonWithTimeout(catSearchUrl);
    const catTitles: string[] = Array.isArray(catData?.query?.search)
      ? catData.query.search
          .map((s: any) => String(s?.title || '').trim())
          .filter(Boolean)
          .slice(0, 2)
      : [];
    for (const catTitle of catTitles) {
      const membersUrl =
        `https://commons.wikimedia.org/w/api.php?action=query&format=json` +
        `&generator=categorymembers&gcmtitle=${encodeURIComponent(catTitle)}` +
        `&gcmtype=file&gcmlimit=8&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1280`;
      const membersData = await fetchJsonWithTimeout(membersUrl);
      const parsed = parseWikimediaPagesToCandidates(membersData?.query?.pages, allowShareAlike);
      allCandidates.push(...parsed.candidates);
      totalInspected += parsed.inspected;
      totalBlocked += parsed.blockedByLicense;
    }
  } catch {
    // Non-fatal provider fallback
  }

  return {
    candidates: allCandidates,
    inspected: totalInspected,
    blockedByLicense: totalBlocked,
  };
}

async function searchOpenverseImages(
  query: string,
  allowShareAlike: boolean
): Promise<{ candidates: OpenMediaCandidate[]; inspected: number; blockedByLicense: number }> {
  const cleanQ = query.trim();
  if (!cleanQ) return { candidates: [], inspected: 0, blockedByLicense: 0 };

  const licenseFilter = allowShareAlike ? 'pdm,cc0,by,by-sa' : 'pdm,cc0,by';
  const url =
    `https://api.openverse.org/v1/images/?q=${encodeURIComponent(cleanQ)}` +
    `&license=${licenseFilter}&extension=jpg,png&page_size=10`;

  const candidates: OpenMediaCandidate[] = [];
  let inspected = 0;
  let blockedByLicense = 0;

  try {
    const data = await fetchJsonWithTimeout(url);
    const results = Array.isArray(data?.results) ? data.results : [];
    for (const item of results) {
      const title = stripHtmlAndCleanCredit(item?.title) || 'Open-Licensed Reference Image';
      if (BLOCKED_MEDIA_FILENAME_RE.test(title)) continue;
      const downloadUrl = String(item?.url || item?.thumbnail || '').trim();
      const sourceUrl = String(item?.foreign_landing_url || item?.url || '').trim();
      if (!/^https?:\/\//i.test(downloadUrl) || !/^https?:\/\//i.test(sourceUrl)) continue;

      const w = Number(item?.width || 0);
      const h = Number(item?.height || 0);
      if ((w > 0 && w < 420) || (h > 0 && h < 260)) continue;
      if (w > 0 && h > 0 && h > w * 1.18) continue;

      inspected++;
      const rawLicCode = [item?.license || '', item?.license_version || '']
        .filter(Boolean)
        .join('-');
      const licCheck = normalizeOpenMediaLicense({
        rawLicense: rawLicCode,
        licenseUrl: item?.license_url,
        allowShareAlike,
      });
      if (!licCheck.allowed) {
        blockedByLicense++;
        continue;
      }

      const author = stripHtmlAndCleanCredit(item?.creator);
      if (!licCheck.isPublicDomain && !author) {
        blockedByLicense++;
        continue;
      }

      const instBonus = /^(?:wikimedia|smithsonian|nasa|europeana|rawpixel|museum)/i.test(
        String(item?.source || '')
      )
        ? 10
        : 0;
      const landscapeBonus = w > 0 && h > 0 && w >= h ? 10 : 0;
      const pdBonus = licCheck.isPublicDomain ? 15 : 0;

      candidates.push({
        provider: 'openverse',
        title,
        downloadUrl,
        sourceUrl,
        license: licCheck.canonicalLicense,
        ...(item?.license_url ? { licenseUrl: String(item.license_url).trim() } : {}),
        ...(author ? { author } : {}),
        ...(w > 0 ? { width: w } : {}),
        ...(h > 0 ? { height: h } : {}),
        isPublicDomain: licCheck.isPublicDomain,
        isShareAlike: licCheck.isShareAlike,
        score: 62 + instBonus + pdBonus + landscapeBonus,
      });
    }
  } catch {
    // Non-fatal provider fallback
  }

  return { candidates, inspected, blockedByLicense };
}

function buildCompactSearchQuery(rawTitle: string, fallbackTopic: string): string {
  const cleaned = String(rawTitle || fallbackTopic || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[:—–\-|/]+/g, ' ')
    .replace(/\b(?:module|modul|phase|fase|chapter|kapittel|section|del)\s*\d+\b/gi, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').filter((w) => w.length >= 3);
  return words.slice(0, 4).join(' ') || fallbackTopic.trim();
}

interface RunVisualSlotDescriptor {
  slot: string;
  title: string;
  visualPrompt: string;
  fallbackQuery: string;
}

const ABSTRACT_TOPIC_RE =
  /\b(?:open[\s-]*source|software|algorithm|artificial[\s-]*intelligence|ai[\s-]*act|compliance|gdpr|copyright|licen[cs]ing|statute|governance|api|codebase|cybersecurity|cryptography|json|schema|microservice|repository|pull[\s-]*request)\b/i;

const PHYSICAL_SUBJECT_HINT_RE =
  /\b(?:valley|mountain|cliff|canyon|granite|dome|river|waterfall|trail|glacier|meadow|forest|national[\s-]*park|harbor|harbour|wharf|quay|gable|timber|wooden|unesco|heritage|bridge|cathedral|fortress|island|fjord|coast|jetty|terminal|pipeline|subsea|vessel|ship|tanker|tank|canister|bear|wildlife)\b/i;

function isHeuristicAbstractSlot(
  courseTitle: string,
  slotTitle: string,
  visualPrompt: string
): boolean {
  const combined = `${courseTitle} ${slotTitle} ${visualPrompt}`;
  return ABSTRACT_TOPIC_RE.test(combined) && !PHYSICAL_SUBJECT_HINT_RE.test(combined);
}

function extractRunVisualSlotDescriptors(
  workspaceAbs: string,
  requestedRunId?: string
): { courseTitle: string; slots: RunVisualSlotDescriptor[] } {
  let runId: string;
  try {
    runId = resolveDownstreamRunId(workspaceAbs, requestedRunId);
  } catch {
    return { courseTitle: '', slots: [] };
  }
  const s2Path = path.join(workspaceAbs, 'runs', runId, 'stages', '02_script', 'output', 'script_draft.json');
  if (fs.existsSync(s2Path)) {
    try {
      const draft = JSON.parse(fs.readFileSync(s2Path, 'utf-8'));
      const courseTitle = String(draft?.title || runId).trim();
      const baseTopic = buildCompactSearchQuery(courseTitle, runId);
      const overviewPrompt = String(
        draft?.overviewVisualPrompt || draft?.visualPrompt || draft?.subtitle || ''
      ).trim();
      const out: RunVisualSlotDescriptor[] = [
        {
          slot: 'overview',
          title: courseTitle,
          visualPrompt: overviewPrompt,
          fallbackQuery: baseTopic,
        },
      ];
      const mods = Array.isArray(draft?.trainingModules)
        ? draft.trainingModules
        : Array.isArray(draft?.pillars)
          ? draft.pillars
          : [];
      mods.forEach((m: any, idx: number) => {
        const slotId = `module_${String(idx + 1).padStart(2, '0')}`;
        const mTitle = String(m?.title || slotId).trim();
        const mPrompt = String(m?.visualPrompt || '').trim();
        const modQ = buildCompactSearchQuery(
          `${baseTopic.split(' ').slice(0, 2).join(' ')} ${mTitle}`,
          baseTopic
        );
        out.push({
          slot: slotId,
          title: mTitle,
          visualPrompt: mPrompt,
          fallbackQuery: modQ,
        });
      });
      return { courseTitle, slots: out };
    } catch {
      // Fallback to Stage 1
    }
  }

  const s1Path = path.join(
    workspaceAbs,
    'runs',
    runId,
    'stages',
    '01_research',
    'output',
    'research_summary.md'
  );
  if (fs.existsSync(s1Path)) {
    try {
      const doc = parseOkfDocument(fs.readFileSync(s1Path, 'utf-8'));
      const title = String((doc.frontmatter as any)?.title || runId).trim();
      return {
        courseTitle: title,
        slots: [
          {
            slot: 'overview',
            title,
            visualPrompt: '',
            fallbackQuery: buildCompactSearchQuery(title, runId),
          },
        ],
      };
    } catch {
      // ignore
    }
  }
  return { courseTitle: '', slots: [] };
}

const OPEN_MEDIA_QUERY_SCHEMA = {
  type: 'object',
  properties: {
    baseLandmarkQuery: { type: 'string' },
    slotQueries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          slot: { type: 'string' },
          query: { type: 'string' },
        },
        required: ['slot', 'query'],
      },
    },
  },
  required: ['slotQueries'],
};

async function planRunOpenMediaSlotQueries(
  workspaceAbs: string,
  requestedRunId: string | undefined,
  options: { dryRun: boolean; visualQa: boolean }
): Promise<{
  courseTitle: string;
  hasRunSlots: boolean;
  baseLandmarkQuery: string;
  planned: Array<{ slot: string; query: string }>;
  skippedAbstractSlots: string[];
}> {
  const { courseTitle, slots } = extractRunVisualSlotDescriptors(workspaceAbs, requestedRunId);
  if (slots.length === 0) {
    return {
      courseTitle: '',
      hasRunSlots: false,
      baseLandmarkQuery: '',
      planned: [],
      skippedAbstractSlots: [],
    };
  }

  let hasLiveKey = false;
  let stack: ReturnType<typeof resolveOksModelStack> | null = null;
  if (!options.dryRun && options.visualQa) {
    try {
      stack = resolveOksModelStack({ workspaceRoot: workspaceAbs });
      hasLiveKey = Boolean(getApiKey());
    } catch {
      hasLiveKey = false;
    }
  }

  const skippedAbstractSlots: string[] = [];
  let physicalSlots: RunVisualSlotDescriptor[] = [];

  if (
    hasLiveKey &&
    stack &&
    (stack.decisionProvider === 'google' || stack.decisionProvider === 'openai')
  ) {
    try {
      const questions: Record<string, DecisionQuestionSpec> = {};
      for (const s of slots) {
        questions[`phys_${s.slot}`] = {
          type: 'noul',
          instructions: `Should visual slot "${s.slot}" ("${s.title}"${s.visualPrompt ? ` — scene: "${s.visualPrompt.slice(0, 320)}"` : ''}) in "${courseTitle}" be seeded with a real archival/encyclopedic photograph from Wikimedia Commons or Openverse? Answer TRUE ONLY when the slot depicts a named real-world physical landmark, UNESCO/heritage building, named national park/cliff/waterfall/river/coastline, biological wildlife/plant species, or specialized physical vessel/terminal infrastructure whose real physical silhouette exists in encyclopedic photography. Answer FALSE when the slot is about abstract law, software/AI compliance, open-source licensing, regulatory tiers, governance hierarchies, generic office/desk scenes, or conceptual frameworks where random stock photos would add noise.`,
          trueDescription:
            'Concrete named physical landmark, heritage architecture, geographic terrain/park feature, wildlife species, or specialized physical vessel/facility.',
          falseDescription:
            'Abstract legal/regulatory/software topic, governance/compliance concept, or generic office/classroom scene.',
        };
      }
      const batch = await evaluateDecisions({
        workspaceRoot: workspaceAbs,
        checkpoint: 'open_media_physical_subject_gate',
        allowGenerativeFallback: false,
        input: [
          {
            type: 'text',
            text: [
              `Course / Document: ${courseTitle}`,
              ...slots.map(
                (s) =>
                  `- [${s.slot}] ${s.title}${s.visualPrompt ? ` | Scene: ${s.visualPrompt.slice(0, 320)}` : ''}`
              ),
            ].join('\n'),
          },
        ],
        questions,
      });
      for (const s of slots) {
        const prob = batch.answers[`phys_${s.slot}`]?.noul ?? 0.5;
        if (prob >= 0.6) {
          physicalSlots.push(s);
        } else {
          skippedAbstractSlots.push(s.slot);
        }
      }
    } catch {
      // Fallback to deterministic heuristic if Decision API is unavailable
      for (const s of slots) {
        if (isHeuristicAbstractSlot(courseTitle, s.title, s.visualPrompt)) {
          skippedAbstractSlots.push(s.slot);
        } else {
          physicalSlots.push(s);
        }
      }
    }
  } else {
    for (const s of slots) {
      if (isHeuristicAbstractSlot(courseTitle, s.title, s.visualPrompt)) {
        skippedAbstractSlots.push(s.slot);
      } else {
        physicalSlots.push(s);
      }
    }
  }

  if (physicalSlots.length === 0) {
    return {
      courseTitle,
      hasRunSlots: true,
      baseLandmarkQuery: '',
      planned: [],
      skippedAbstractSlots,
    };
  }

  const fallbackTwoWordBase = buildCompactSearchQuery(courseTitle, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .join(' ');

  // Synthesize cross-lingual 2-4 word canonical English + proper-noun Commons queries via gemini-4-hydrogen LOW
  if (hasLiveKey && stack && !options.dryRun) {
    try {
      const promptText = [
        'Convert each concrete physical visual slot below into a concise 2-to-4 word Wikimedia Commons / Openverse photographic search query.',
        'STRICT RULES:',
        '1. Use canonical English and proper geographic/landmark/architecture/species/vessel nouns (translating any non-English common nouns into English while preserving proper place names such as "Bryggen Bergen" or "Yosemite Valley").',
        '2. Pick the single most recognizable real-world physical landmark, terrain feature, building, species, or vessel visible in the slot scene (e.g. "Half Dome cables Yosemite", "Vernal Fall Mist Trail", "Merced River Yosemite Valley", "Bear resistant food canister", "Bryggen Bergen wooden gables").',
        '3. Set "baseLandmarkQuery" to a concise 2-word proper-noun place/landmark fallback query (e.g. "Bryggen Bergen" or "Yosemite Valley") ONLY when the document centers on a single well-known physical landmark, heritage site, or park; set "baseLandmarkQuery" to "" when the project name is an astronomical/idiomatic homonym (such as "Northern Lights" for an industrial facility) or has no single iconic landmark.',
        '4. NEVER include abstract pedagogical words ("module", "overview", "regulation", "legal", "protection", "safety", "guide", "management") or punctuation.',
        '',
        `Document Title: ${courseTitle}`,
        'Physical Slots:',
        ...physicalSlots.map(
          (s) =>
            `- slot="${s.slot}" | title="${s.title}" | visualScene="${s.visualPrompt.slice(0, 340)}"`
        ),
      ].join('\n');

      const { result } = await executeWithRetryAndFallback(
        {
          model: stack.lightModel,
          promptText,
          thinkingLevel: 'LOW',
          maxOutputTokens: 1024,
          includeThoughts: false,
          useGoogleSearch: false,
          outputFormat: 'json',
          outputJsonSchema: OPEN_MEDIA_QUERY_SCHEMA,
        },
        1,
        'LOW'
      );
      const parsed = JSON.parse(result.text.trim()) as {
        baseLandmarkQuery?: string;
        slotQueries?: Array<{ slot?: string; query?: string }>;
      };
      const cleanBase = String(parsed.baseLandmarkQuery || '')
        .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const bySlot = new Map<string, string>();
      for (const item of parsed.slotQueries || []) {
        const sl = String(item?.slot || '').trim();
        const q = String(item?.query || '')
          .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (sl && q.length >= 3) bySlot.set(sl, q);
      }
      return {
        courseTitle,
        hasRunSlots: true,
        baseLandmarkQuery: cleanBase,
        planned: physicalSlots.map((s) => ({
          slot: s.slot,
          query: bySlot.get(s.slot) || s.fallbackQuery,
        })),
        skippedAbstractSlots,
      };
    } catch {
      // Fall back to deterministic queries
    }
  }

  return {
    courseTitle,
    hasRunSlots: true,
    baseLandmarkQuery: fallbackTwoWordBase,
    planned: physicalSlots.map((s) => ({ slot: s.slot, query: s.fallbackQuery })),
    skippedAbstractSlots,
  };
}

function sanitizeAssetSlug(raw: string): string {
  const ascii = String(raw || 'asset')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/gi, 'o')
    .replace(/æ/gi, 'ae')
    .replace(/å/gi, 'a')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (ascii || 'asset').slice(0, 44).replace(/_+$/g, '');
}

/**
 * Keyless Open-Data Visual Reference Harvester (`cli:open-media` / `--open-media`).
 *
 * Queries Wikimedia Commons (`Category:` + `File:` `extmetadata`), Openverse (`pdm`, `cc0`, `by`),
 * and keyless government open topographic WMS basemaps (`USGS National Map` `US-GOV-PD`,
 * `Geonorge/Kartverket` `CC-BY-4.0`, or an explicit `--wms-url`), verifies every candidate against
 * `normalizeOpenMediaLicense` + `verifyVisualReferenceLicense` + binary magic-byte inspection,
 * writes verified images into `workspace/assets/`, and upserts `workspace/assets/open_license_manifest.json`
 * with SHA-256 provenance for Stage 3 (`03_visuals.md`) conditioning and `<figcaption>` attribution.
 */
export async function harvestOpenLicensedMedia(
  options: HarvestOpenMediaOptions
): Promise<HarvestOpenMediaResult> {
  const workspaceAbs = path.resolve(options.workspaceRoot || './workspace');
  const assetsDir = path.join(workspaceAbs, 'assets');
  const manifestPath = path.join(assetsDir, 'open_license_manifest.json');
  const allowShareAlike = Boolean(options.allowShareAlike);
  const dryRun = Boolean(options.dryRun);

  const explicitLatLon = Number.isFinite(options.lat) && Number.isFinite(options.lon);
  let coords: { lat: number; lon: number; source: string } | undefined;
  if (explicitLatLon) {
    coords = { lat: Number(options.lat), lon: Number(options.lon), source: 'cli-flags' };
  } else {
    const autoCoords = extractWorkspaceGeoCoordinates(workspaceAbs);
    if (autoCoords) coords = autoCoords;
  }

  const wantsWmsMaps =
    Boolean(options.includeMaps) || Boolean(options.wmsUrl) || explicitLatLon;
  const hasRunSourceGraph =
    !options.query &&
    Boolean(options.runId) &&
    collectWorkspaceAndRunSources(workspaceAbs, options.runId).length > 0;
  const baseDefaultProviders: OpenMediaProviderId[] = hasRunSourceGraph
    ? ['source-graph', 'commons', 'openverse']
    : ['commons', 'openverse'];
  const defaultProviders: OpenMediaProviderId[] =
    wantsWmsMaps && (coords || options.wmsUrl)
      ? ['wms', ...baseDefaultProviders]
      : baseDefaultProviders;
  const providers =
    Array.isArray(options.providers) && options.providers.length > 0
      ? options.providers
      : defaultProviders;

  const slotQueries: Array<{ slot: string; query: string }> = [];
  let skippedAbstractSlots: string[] = [];
  let hasRunSlots = false;
  let baseLandmarkQuery = '';
  let runCourseTitle = '';

  if (options.query && options.query.trim()) {
    const targetSlots =
      options.slots === '*'
        ? '*'
        : Array.isArray(options.slots) && options.slots.length > 0
          ? options.slots.join(',')
          : 'overview';
    slotQueries.push({ slot: targetSlots, query: options.query.trim() });
  } else {
    const runPlan = await planRunOpenMediaSlotQueries(workspaceAbs, options.runId, {
      dryRun,
      visualQa: options.visualQa !== false,
    });
    runCourseTitle = runPlan.courseTitle;
    hasRunSlots = runPlan.hasRunSlots;
    baseLandmarkQuery = runPlan.baseLandmarkQuery;
    skippedAbstractSlots = runPlan.skippedAbstractSlots;
    if (runPlan.planned.length > 0) {
      const slotCap = options.maxAssets !== undefined ? Math.max(1, Math.min(12, options.maxAssets)) : 12;
      slotQueries.push(...runPlan.planned.slice(0, slotCap));
    }
  }

  const maxAssets = Math.max(
    1,
    Math.min(
      12,
      options.maxAssets ?? (slotQueries.length > 1 ? slotQueries.length : 3)
    )
  );

  // Clean no-op when a run's slots are all abstract/conceptual (e.g. legal or software architecture guides)
  if (slotQueries.length === 0 && hasRunSlots && skippedAbstractSlots.length > 0 && !wantsWmsMaps) {
    return {
      workspaceRoot: workspaceAbs,
      manifestPath,
      queriesExecuted: [],
      ...(coords ? { coordinatesDetected: coords } : {}),
      candidatesInspected: 0,
      blockedByLicenseCount: 0,
      visualQaRejectedCount: 0,
      skippedAbstractSlots,
      reusedSlotMappings: [],
      harvested: [],
      skippedReasons: [
        `All ${skippedAbstractSlots.length} slot(s) classified as abstract/conceptual (${skippedAbstractSlots.join(', ')}) — skipped photo seeds.`,
      ],
      dryRun,
    };
  }

  if (slotQueries.length === 0 && !coords && !options.wmsUrl) {
    throw new Error(
      'No search query, coordinates, or Stage 1/2 run found. Pass a query (`npm run cli:open-media -- "<topic>"`), `--run <runId>`, or `--lat <lat> --lon <lon>`.'
    );
  }
  if (slotQueries.length === 0 && (coords || options.wmsUrl)) {
    slotQueries.push({ slot: 'overview', query: '' });
  }

  const queriesExecuted = slotQueries.map((sq) => ({
    slot: sq.slot,
    query: sq.query,
    providers,
  }));

  if (dryRun) {
    return {
      workspaceRoot: workspaceAbs,
      manifestPath,
      queriesExecuted,
      ...(coords ? { coordinatesDetected: coords } : {}),
      candidatesInspected: 0,
      blockedByLicenseCount: 0,
      visualQaRejectedCount: 0,
      skippedAbstractSlots,
      reusedSlotMappings: [],
      harvested: [],
      skippedReasons: [],
      dryRun: true,
    };
  }

  fs.mkdirSync(assetsDir, { recursive: true });
  let existingRecords: ManifestedOpenMediaRecord[] = [];
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8').replace(/^\uFEFF/, ''));
      if (Array.isArray(parsed)) existingRecords = parsed;
      else if (Array.isArray(parsed?.assets)) existingRecords = parsed.assets;
    } catch {
      existingRecords = [];
    }
  }

  const seenDownloadUrls = new Set<string>();
  const urlToManifestRecord = new Map<string, ManifestedOpenMediaRecord>();
  const shaToManifestRecord = new Map<string, ManifestedOpenMediaRecord>();
  const seenAuthorTitles = new Set<string>();
  const seenSha256 = new Set<string>();
  for (const rec of existingRecords) {
    const sha = String(rec.sha256 || '').trim();
    if (sha) {
      seenSha256.add(sha);
      shaToManifestRecord.set(sha, rec);
    }
    const sUrl = String(rec.sourceUrl || '').trim();
    if (sUrl) urlToManifestRecord.set(sUrl, rec);
  }

  const harvested: HarvestedOpenMediaAsset[] = [];
  const reusedSlotMappings: Array<{ slot: string; file: string }> = [];
  const skippedReasons: string[] = [];
  let candidatesInspected = 0;
  let blockedByLicenseCount = 0;
  let visualQaRejectedCount = 0;
  let wmsConsumed = false;

  let canRunVisualDecisionQa = false;
  if (options.visualQa !== false) {
    try {
      const stack = resolveOksModelStack({ workspaceRoot: workspaceAbs });
      canRunVisualDecisionQa =
        Boolean(getApiKey()) &&
        (stack.decisionProvider === 'google' || stack.decisionProvider === 'openai');
    } catch {
      canRunVisualDecisionQa = false;
    }
  }

  const perSlotQuota =
    slotQueries.length > 1 ? 1 : maxAssets;
  let cachedBaseLandmarkPool: OpenMediaCandidate[] | null = null;
  let cachedSourceGraphPool: OpenMediaCandidate[] | null = null;

  for (const sq of slotQueries) {
    if (harvested.length >= maxAssets && !baseLandmarkQuery) break;
    const pool: OpenMediaCandidate[] = [];

    if (providers.includes('source-graph')) {
      if (cachedSourceGraphPool === null) {
        try {
          const graphReport = await traverseVerifiedSourceGraph({
            workspaceRoot: workspaceAbs,
            runId: options.runId,
            topic: runCourseTitle || sq.query || 'Visual Reference',
            visualSlotSummaries: slotQueries.map((s) => `${s.slot}: ${s.query}`),
            mode: 'media',
            allowShareAlike,
          });
          candidatesInspected += graphReport.mediaCandidates.length;
          cachedSourceGraphPool = graphReport.mediaCandidates;
        } catch {
          cachedSourceGraphPool = [];
        }
      }
      pool.push(...cachedSourceGraphPool);
    }

    if (!wmsConsumed && providers.includes('wms')) {
      if (options.wmsUrl && /^https?:\/\//i.test(options.wmsUrl.trim())) {
        const customLic = normalizeOpenMediaLicense({
          rawLicense: options.wmsLicense || '',
          allowShareAlike,
        });
        candidatesInspected++;
        if (customLic.allowed) {
          pool.push({
            provider: 'wms',
            title: options.wmsTitle || 'Open OGC Basemap Reference',
            downloadUrl: options.wmsUrl.trim(),
            sourceUrl: (options.wmsSourceUrl || options.wmsUrl).trim(),
            license: customLic.canonicalLicense,
            ...(options.wmsAuthor ? { author: options.wmsAuthor.trim() } : {}),
            isPublicDomain: customLic.isPublicDomain,
            isShareAlike: customLic.isShareAlike,
            score: 98,
          });
        } else {
          blockedByLicenseCount++;
          skippedReasons.push(`Custom WMS blocked: ${customLic.reason}`);
        }
        wmsConsumed = true;
      } else if (coords) {
        const regionalWms = resolveRegionalOpenTopoWmsCandidate(
          coords.lat,
          coords.lon,
          options.mapSpanDeg
        );
        if (regionalWms) {
          candidatesInspected++;
          pool.push(regionalWms);
        }
        wmsConsumed = true;
      }
    }

    if (sq.query && providers.includes('commons')) {
      const cRes = await searchWikimediaCommons(sq.query, allowShareAlike);
      candidatesInspected += cRes.inspected;
      blockedByLicenseCount += cRes.blockedByLicense;
      pool.push(...cRes.candidates);
    }

    if (sq.query && providers.includes('openverse')) {
      const oRes = await searchOpenverseImages(sq.query, allowShareAlike);
      candidatesInspected += oRes.inspected;
      blockedByLicenseCount += oRes.blockedByLicense;
      pool.push(...oRes.candidates);
    }

    // 2-word base-landmark fallback when a specific 3-4 word slot query yielded 0 permissive candidates
    if (
      pool.length === 0 &&
      baseLandmarkQuery &&
      baseLandmarkQuery.toLowerCase() !== sq.query.toLowerCase()
    ) {
      if (cachedBaseLandmarkPool === null) {
        cachedBaseLandmarkPool = [];
        if (providers.includes('commons')) {
          const bcRes = await searchWikimediaCommons(baseLandmarkQuery, allowShareAlike);
          candidatesInspected += bcRes.inspected;
          blockedByLicenseCount += bcRes.blockedByLicense;
          cachedBaseLandmarkPool.push(...bcRes.candidates);
        }
        if (providers.includes('openverse')) {
          const boRes = await searchOpenverseImages(baseLandmarkQuery, allowShareAlike);
          candidatesInspected += boRes.inspected;
          blockedByLicenseCount += boRes.blockedByLicense;
          cachedBaseLandmarkPool.push(...boRes.candidates);
        }
      }
      pool.push(...cachedBaseLandmarkPool);
    }

    pool.sort((a, b) => b.score - a.score);

    let harvestedForSlot = 0;
    let fallbackReusableRecord: ManifestedOpenMediaRecord | null = null;
    const requestedSlotsArr: string[] | '*' =
      sq.slot === '*'
        ? '*'
        : sq.slot
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

    for (const cand of pool) {
      if (harvested.length >= maxAssets || harvestedForSlot >= perSlotQuota) break;
      if (seenDownloadUrls.has(cand.downloadUrl) || urlToManifestRecord.has(cand.sourceUrl)) {
        if (!fallbackReusableRecord) {
          fallbackReusableRecord =
            urlToManifestRecord.get(cand.downloadUrl) ||
            urlToManifestRecord.get(cand.sourceUrl) ||
            null;
        }
        continue;
      }
      const dedupKey = `${(cand.author || '').toLowerCase()}::${cand.title.toLowerCase()}`;
      if (cand.provider !== 'wms' && seenAuthorTitles.has(dedupKey)) continue;

      const slotsArr: string[] | '*' = requestedSlotsArr;

      const prelimRecord: VisualReferenceLicenseRecord = {
        file: 'pending.jpg',
        slots: slotsArr,
        license: cand.license,
        title: cand.title,
        ...(cand.author ? { author: cand.author } : {}),
        sourceUrl: cand.sourceUrl,
      };
      const firewallCheck = verifyVisualReferenceLicense(prelimRecord);
      if (!firewallCheck.allowed) {
        blockedByLicenseCount++;
        skippedReasons.push(`${cand.title}: ${firewallCheck.reason}`);
        continue;
      }

      let imgBuf: Buffer;
      let respContentType = cand.mimeHint || '';
      try {
        const imgRes = await fetch(cand.downloadUrl, {
          headers: { 'User-Agent': OKS_OPEN_MEDIA_USER_AGENT },
          signal: AbortSignal.timeout(12000),
        });
        if (!imgRes.ok) {
          skippedReasons.push(`${cand.title}: HTTP ${imgRes.status} on download.`);
          continue;
        }
        respContentType = imgRes.headers.get('content-type') || respContentType;
        imgBuf = Buffer.from(await imgRes.arrayBuffer());
      } catch (err: any) {
        skippedReasons.push(`${cand.title}: download failed (${err?.message || String(err)}).`);
        continue;
      }

      if (imgBuf.length < 1024 || imgBuf.length > 8 * 1024 * 1024) {
        skippedReasons.push(`${cand.title}: size ${imgBuf.length} B outside [1 KiB, 8 MiB].`);
        continue;
      }

      const detected = detectMediaMimeAndExtension(imgBuf, respContentType, 'image');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(detected.mimeType)) {
        skippedReasons.push(`${cand.title}: unsupported binary format (${detected.mimeType}).`);
        continue;
      }

      if (canRunVisualDecisionQa && cand.provider !== 'wms') {
        try {
          const qaBatch = await evaluateDecisions({
            workspaceRoot: workspaceAbs,
            checkpoint: 'open_media_scene_suitability',
            allowGenerativeFallback: false,
            input: [
              {
                type: 'text',
                text: `Candidate visual reference "${cand.title}"${runCourseTitle ? ` for document "${runCourseTitle}"` : ''} (target subject: "${sq.query}").`,
              },
              {
                type: 'image',
                mime_type: detected.mimeType,
                data: imgBuf.toString('base64'),
                resolution: 'low',
              },
            ],
            questions: {
              is_text_document_or_chart: {
                type: 'noul',
                instructions:
                  'Is this image primarily a scanned text manuscript, printed page, book cover, data chart, diagram, logo, or non-photographic historical painting/drawing/sketch rather than a real-world photograph of a place, structure, landscape, vessel, or physical scene?',
                trueDescription:
                  'Scanned manuscript, printed page, book cover, chart, diagram, map full of text labels, logo, oil painting, watercolor, engraving, or hand-drawn sketch.',
                falseDescription:
                  'Real-world camera photograph of a physical place, architecture, coastline, landscape, facility, wildlife species, or object.',
              },
              ...(sq.query
                ? {
                    matches_target_subject: {
                      type: 'noul' as const,
                      instructions: `Does this photograph clearly and accurately depict "${sq.query}"${runCourseTitle ? ` in the context of "${runCourseTitle}"` : ''} as its main visual subject? Answer FALSE if it depicts a DIFFERENT named industrial ship/vessel, facility, or landmark belonging to an unrelated company or location (for example, an unrelated cargo ship with a different rotor configuration or a landmark in another country), or if it mainly shows an incidental tourist bus/train, crowd portrait, or unrelated street corner.`,
                      trueDescription: `Clearly depicts the actual "${sq.query}" landmark, park feature, species, or matching facility/equipment without misrepresenting a different named vessel or unrelated project.`,
                      falseDescription: `Shows a different named ship/facility from an unrelated company/location, a tourist bus/train, person portrait, unrelated street corner, indoor sign, or off-topic object.`,
                    },
                  }
                : {}),
            },
          });
          const docProb = qaBatch.answers.is_text_document_or_chart?.noul ?? 0;
          const matchProb = sq.query
            ? (qaBatch.answers.matches_target_subject?.noul ?? 1)
            : 1;
          if (docProb >= 0.55 || matchProb < 0.7) {
            visualQaRejectedCount++;
            skippedReasons.push(
              `${cand.title}: filtered by gemini-decision-2 (docProb=${docProb.toFixed(2)}, subjectMatch=${matchProb.toFixed(2)}).`
            );
            continue;
          }
        } catch {
          // Non-fatal if Decision API is unreachable
        }
      }

      const sha256 = crypto.createHash('sha256').update(imgBuf).digest('hex');
      if (seenSha256.has(sha256)) {
        seenDownloadUrls.add(cand.downloadUrl);
        if (!fallbackReusableRecord) {
          fallbackReusableRecord = shaToManifestRecord.get(sha256) || null;
        }
        continue;
      }

      const slotPrefix = sq.slot === '*' ? 'all' : sanitizeAssetSlug(sq.slot);
      const fileSlug = sanitizeAssetSlug(cand.title);
      const cleanExt = detected.ext.replace(/^\.+/, '') || 'jpg';
      const fileName = `open_${cand.provider}_${slotPrefix}_${fileSlug}_${sha256.slice(0, 8)}.${cleanExt}`;
      const fullPath = path.join(assetsDir, fileName);
      fs.writeFileSync(fullPath, imgBuf);

      const retrievedAt = new Date().toISOString();
      const manifestEntry: ManifestedOpenMediaRecord = {
        file: fileName,
        slots: slotsArr,
        license: firewallCheck.normalizedLicense,
        title: cand.title,
        ...(cand.author ? { author: cand.author } : {}),
        sourceUrl: cand.sourceUrl,
        ...(cand.licenseUrl ? { licenseUrl: cand.licenseUrl } : {}),
        provider: cand.provider,
        mimeType: detected.mimeType,
        bytes: imgBuf.length,
        sha256,
        retrievedAt,
      };
      existingRecords.push(manifestEntry);
      seenDownloadUrls.add(cand.downloadUrl);
      urlToManifestRecord.set(cand.downloadUrl, manifestEntry);
      urlToManifestRecord.set(cand.sourceUrl, manifestEntry);
      shaToManifestRecord.set(sha256, manifestEntry);
      seenAuthorTitles.add(dedupKey);
      seenSha256.add(sha256);
      harvestedForSlot++;

      harvested.push({
        file: fileName,
        fullPath,
        provider: cand.provider,
        title: cand.title,
        license: firewallCheck.normalizedLicense,
        ...(cand.author ? { author: cand.author } : {}),
        sourceUrl: cand.sourceUrl,
        slots: slotsArr,
        mimeType: detected.mimeType,
        bytes: imgBuf.length,
        sha256,
      });
    }

    if (harvestedForSlot === 0 && fallbackReusableRecord && requestedSlotsArr !== '*') {
      if (fallbackReusableRecord.slots !== '*') {
        const cur = Array.isArray(fallbackReusableRecord.slots)
          ? [...fallbackReusableRecord.slots]
          : [];
        for (const s of requestedSlotsArr) {
          if (!cur.includes(s)) cur.push(s);
        }
        fallbackReusableRecord.slots = cur;
      }
      reusedSlotMappings.push({ slot: sq.slot, file: fallbackReusableRecord.file });
    }
  }

  if (existingRecords.length > 0) {
    fs.writeFileSync(
      manifestPath,
      `${JSON.stringify({ assets: existingRecords }, null, 2)}\n`,
      'utf-8'
    );
  }

  return {
    workspaceRoot: workspaceAbs,
    manifestPath,
    queriesExecuted,
    ...(coords ? { coordinatesDetected: coords } : {}),
    candidatesInspected,
    blockedByLicenseCount,
    visualQaRejectedCount,
    skippedAbstractSlots,
    reusedSlotMappings,
    harvested,
    skippedReasons,
    dryRun: false,
  };
}
