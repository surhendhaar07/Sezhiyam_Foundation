const { getCollection, setCollection, readJsonBody } = require('../_supabase');

const ALLOWED_KEYS = new Set([
  'projects',
  'team',
  'nalam',
  'news',
  'locations',
  'partners',
  'site_sections',
  'site_content',
  'users',
  'audit_logs',
  'enquiries',
  'donations',
  'portal_members',
  'portal_payments',
  'portal_login_logs',
  'portal_admins',
]);

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const rawKey = Array.isArray(req.query.key) ? req.query.key[0] : req.query.key;
  const key = String(rawKey || '').replace(/[^a-zA-Z0-9_-]/g, '');

  if (!key || !ALLOWED_KEYS.has(key)) {
    return res.status(400).json({ error: 'Invalid collection key' });
  }

  if (req.method === 'GET') {
    try {
      const result = await getCollection(key);
      if (result.error) {
        console.warn(`[api/content/${key}] GET fallback:`, result.error);
        return res.status(200).json({ data: null, warning: result.error });
      }
      return res.status(200).json({ data: result.data });
    } catch (err) {
      console.error(`[api/content/${key}] GET error:`, err);
      return res.status(200).json({ data: null, warning: err.message });
    }
  }

  if (req.method === 'POST') {
    try {
      const parsed = await readJsonBody(req);
      const payload = parsed && parsed.data !== undefined ? parsed.data : parsed;
      const result = await setCollection(key, payload);
      if (!result.ok) {
        console.error(`[api/content/${key}] POST failed:`, result.error);
        return res.status(result.status || 500).json({ success: false, error: result.error });
      }
      return res.status(200).json({ success: true });
    } catch (err) {
      console.error(`[api/content/${key}] POST error:`, err);
      return res.status(400).json({ success: false, error: 'Invalid JSON payload: ' + err.message });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
};
