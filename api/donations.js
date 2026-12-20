const { getCollection, setCollection, readJsonBody } = require('./_supabase');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'GET') {
    try {
      const result = await getCollection('donations');
      const donations = Array.isArray(result.data) ? result.data : [];
      return res.status(200).json({ donations });
    } catch (err) {
      console.error('[api/donations] GET error:', err);
      return res.status(200).json({ donations: [] });
    }
  }

  if (req.method === 'POST') {
    try {
      const donation = await readJsonBody(req);
      const current = await getCollection('donations');
      const list = Array.isArray(current.data) ? current.data : [];
      list.unshift(donation);
      const saved = await setCollection('donations', list);
      if (!saved.ok) {
        return res.status(saved.status || 500).json({ success: false, error: saved.error });
      }
      return res.status(200).json({ success: true, donation });
    } catch (err) {
      console.error('[api/donations] POST error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
};
