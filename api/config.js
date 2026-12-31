module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const hasSecret = Boolean((process.env.RAZORPAY_KEY_SECRET || '').trim());

  return res.status(200).json({
    razorpayKey: keyId,
    configured: Boolean(keyId && hasSecret),
    mode: keyId.startsWith('rzp_live_') ? 'live' : keyId.startsWith('rzp_test_') ? 'test' : 'unconfigured',
  });
};
