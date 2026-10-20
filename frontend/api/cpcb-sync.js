// VayuWatch - CPCB relay (Vercel serverless function, runs in Mumbai).
//
// data.gov.in is not reachable from your Render backend, so this function does the download from an
// Indian IP and hands the records to your backend (/api/cpcb/push), which stores them with the normal
// de-duplication. Call it every 30 minutes from a free cron service (see the instructions).
//
// Vercel -> Settings -> Environment Variables (NOT prefixed with REACT_APP_, so they stay server-side):
//   GOV_API_KEY     your data.gov.in API key
//   REFRESH_TOKEN   the same REFRESH_TOKEN you set on Render (also protects this function)
//   BACKEND_URL     optional, default https://vayuwatch.onrender.com

const crypto = require('crypto');

const RESOURCE_ID = process.env.CPCB_RESOURCE_ID || '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
const API_BASE = process.env.CPCB_API_BASE || 'https://api.data.gov.in/resource';
const BACKEND = (process.env.BACKEND_URL || 'https://vayuwatch.onrender.com').replace(/\/+$/, '');
const PAGE_SIZE = parseInt(process.env.CPCB_PAGE_SIZE || '1000', 10);
const RETRY_WAIT_MS = parseInt(process.env.RETRY_WAIT_MS || '2000', 10);

// only the fields the backend uses -> a much smaller upload
const KEEP = ['state', 'city', 'station', 'last_update', 'latitude', 'longitude',
              'pollutant_id', 'avg_value', 'pollutant_avg'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function redact(text) {
  let out = String(text).replace(/(api-key=)[^&\s)"']+/g, '$1***');
  const key = process.env.GOV_API_KEY;
  if (key) out = out.split(key).join('***');
  return out;
}

function sameSecret(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

async function fetchJson(url, options, timeoutMs, what, tries) {
  let lastErr;
  for (let attempt = 1; attempt <= tries; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: ctl.signal });
      const body = await res.text();
      if (res.status !== 200) throw new Error(`${what}: HTTP ${res.status} ${body.slice(0, 150)}`);
      return JSON.parse(body);
    } catch (e) {
      const why = e.cause ? (e.cause.code || e.cause.message || String(e.cause)) : '';
      lastErr = new Error(e.name === 'AbortError' ? `${what}: timed out after ${timeoutMs / 1000}s`
        : (e.message.startsWith(`${what}:`) ? e.message : `${what}: ${e.message}${why ? ` (${why})` : ''}`));
      if (attempt < tries) await sleep(RETRY_WAIT_MS * attempt);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

async function downloadRecords() {
  const records = [];
  let offset = 0, total = null;
  for (let page = 0; page < 30; page++) {                      // safety cap
    const url = `${API_BASE}/${RESOURCE_ID}?api-key=${encodeURIComponent(process.env.GOV_API_KEY)}` +
                `&format=json&limit=${PAGE_SIZE}&offset=${offset}`;
    const payload = await fetchJson(url, { headers: { Accept: 'application/json' } }, 20000, 'data.gov.in', 2);
    if (payload && payload.error) throw new Error(`data.gov.in error: ${payload.error}`);
    const batch = (payload && payload.records) || [];
    if (payload && payload.total !== undefined && !Number.isNaN(parseInt(payload.total, 10))) total = parseInt(payload.total, 10);
    for (const r of batch) {
      const slim = {};
      for (const k of KEEP) if (r[k] !== undefined) slim[k] = r[k];
      records.push(slim);
    }
    if (batch.length === 0) break;
    offset += batch.length;                                    // advance by what we GOT (pages may be capped)
    if (total !== null && offset >= total) break;
  }
  return { records, total };
}

module.exports = async (req, res) => {
  const started = Date.now();
  const region = process.env.VERCEL_REGION || 'unknown';
  try {
    const sent = req.headers['x-token'] || (req.query && req.query.token) || '';
    if (!process.env.REFRESH_TOKEN || !sameSecret(sent, process.env.REFRESH_TOKEN)) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
    if (!process.env.GOV_API_KEY) {
      return res.status(500).json({ status: 'error', message: 'GOV_API_KEY is not set on Vercel.' });
    }

    const { records, total } = await downloadRecords();
    if (records.length === 0) throw new Error('data.gov.in returned 0 records.');

    // Render's free tier can take ~1 minute to wake up, so allow a long wait and one retry.
    const backend = await fetchJson(
      `${BACKEND}/api/cpcb/push`,
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Token': process.env.REFRESH_TOKEN },
        body: JSON.stringify({ records, total }) },
      45000, 'backend', 2);

    return res.status(200).json({
      status: 'ok', region, downloaded: records.length, total, seconds: Math.round((Date.now() - started) / 100) / 10, backend,
    });
  } catch (e) {
    return res.status(502).json({ status: 'error', region, message: redact(e.message).slice(0, 300),
                                  seconds: Math.round((Date.now() - started) / 100) / 10 });
  }
};