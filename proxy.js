// Netlify Function: same-origin proxy for the Free Fire info API.
// Browser -> your-site.netlify.app/.netlify/functions/proxy?uid=... -> API
// Same-origin requests are never blocked by CORS.

const API_BASE = 'https://freefiresehokyabhai.vercel.app/info?uid=';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

async function fetchOnce(uid) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const resp = await fetch(API_BASE + encodeURIComponent(uid), {
      headers: { 'User-Agent': UA, 'Accept': 'application/json' },
      signal: controller.signal,
    });
    const text = await resp.text();
    return { status: resp.status, text };
  } finally {
    clearTimeout(timer);
  }
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const uid = ((event.queryStringParameters && event.queryStringParameters.uid) || '').trim();
  if (!/^\d{5,13}$/.test(uid)) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid UID format' }) };
  }

  let lastError = 'Upstream API unavailable';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetchOnce(uid);
      if (r.text && r.status >= 200 && r.status < 300) {
        return { statusCode: r.status, headers, body: r.text };
      }
      lastError = `Upstream API returned HTTP ${r.status}`;
    } catch (error) {
      lastError = error.name === 'AbortError' ? 'Upstream API timed out' : 'Upstream API request failed';
      console.error('Free Fire API request failed:', error);
    }
    if (attempt === 0) await new Promise((res) => setTimeout(res, 400));
  }

  return {
    statusCode: 502,
    headers,
    body: JSON.stringify({ error: 'Failed to fetch player data', details: lastError }),
  };
};
