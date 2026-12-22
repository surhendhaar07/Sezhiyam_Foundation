// Shared Supabase REST helper for Vercel serverless functions.
// Uses server-only env vars injected by Vercel's Supabase integration.

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
  return { url, key, configured: Boolean(url && key) };
}

function buildHeaders(key, extra = {}) {
  const headers = {
    apikey: key,
    'Content-Type': 'application/json',
    ...extra,
  };
  // Legacy service_role JWT keys require Authorization: Bearer <jwt>.
  // New sb_secret_* keys authenticate via the apikey header directly.
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return JSON.parse(req.body || '{}');
    }
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    if (Buffer.isBuffer(req.body)) {
      return JSON.parse(req.body.toString('utf-8') || '{}');
    }
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function getCollection(collectionKey) {
  const { url, key, configured } = getSupabaseConfig();
  if (!configured) {
    return { data: null, error: 'Supabase environment variables are not configured on Vercel.' };
  }

  const endpoint = `${url}/rest/v1/site_collections?key=eq.${encodeURIComponent(collectionKey)}&select=data`;
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: buildHeaders(key),
  });

  if (!res.ok) {
    const text = await res.text();
    return { data: null, status: res.status, error: text || `Supabase GET failed (${res.status})` };
  }

  const rows = await res.json();
  if (Array.isArray(rows) && rows.length > 0) {
    return { data: rows[0].data, error: null };
  }
  return { data: null, error: null };
}

async function setCollection(collectionKey, payload) {
  const { url, key, configured } = getSupabaseConfig();
  if (!configured) {
    return { ok: false, status: 503, error: 'Supabase environment variables are not configured on Vercel.' };
  }

  const endpoint = `${url}/rest/v1/site_collections?on_conflict=key`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: buildHeaders(key, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify({
      key: collectionKey,
      data: payload,
      updated_at: new Date().toISOString(),
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    return { ok: false, status: res.status, error: text || `Supabase POST failed (${res.status})` };
  }

  return { ok: true, status: 200, error: null };
}

module.exports = {
  getSupabaseConfig,
  buildHeaders,
  readJsonBody,
  getCollection,
  setCollection,
};
