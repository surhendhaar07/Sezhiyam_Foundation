const { readJsonBody } = require('./_supabase');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  if (!keyId || !keySecret) {
    return res.status(503).json({
      success: false,
      error: 'Razorpay API keys are not configured on Vercel. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Project Settings → Environment Variables.',
    });
  }

  try {
    const body = await readJsonBody(req);
    const amountInRupees = Number(body.amount);

    if (!Number.isFinite(amountInRupees) || amountInRupees < 10) {
      return res.status(400).json({
        success: false,
        error: 'Minimum donation amount is ₹10.',
      });
    }

    const amountInPaise = Math.round(amountInRupees * 100);
    const receipt = `sf_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt,
        notes: {
          donor_name: String(body.name || '').slice(0, 80),
          cause: String(body.cause || 'General Welfare').slice(0, 120),
          city: String(body.city || '').slice(0, 80),
          pan: String(body.pan || '').slice(0, 20),
          is_anonymous: body.isAnonymous ? 'Yes' : 'No',
        },
      }),
    });

    const data = await rzpRes.json().catch(() => ({}));
    if (!rzpRes.ok || !data.id) {
      console.error('[api/razorpay-order] Razorpay error:', rzpRes.status, data);
      return res.status(rzpRes.status || 502).json({
        success: false,
        error: (data.error && data.error.description) || 'Could not create Razorpay order.',
      });
    }

    return res.status(200).json({
      success: true,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      keyId,
    });
  } catch (err) {
    console.error('[api/razorpay-order] Error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Server error creating Razorpay order.',
    });
  }
};
