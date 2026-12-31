const crypto = require('node:crypto');
const { getCollection, setCollection, readJsonBody } = require('./_supabase');
const { sendNotificationEmail } = require('./send-email');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keySecret) {
    return res.status(503).json({
      success: false,
      error: 'RAZORPAY_KEY_SECRET is not configured on Vercel.',
    });
  }

  try {
    const body = await readJsonBody(req);
    const orderId = String(body.razorpay_order_id || '').trim();
    const paymentId = String(body.razorpay_payment_id || '').trim();
    const signature = String(body.razorpay_signature || '').trim();

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({
        success: false,
        error: 'Missing Razorpay verification fields.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    const isValid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!isValid) {
      console.warn('[api/razorpay-verify] Invalid signature for order:', orderId);
      return res.status(400).json({
        success: false,
        error: 'Payment signature verification failed.',
      });
    }

    const donationRecord = {
      receiptNo: body.receiptNo || `SF-REC-2026-${Math.floor(10000 + Math.random() * 90000)}`,
      name: body.isAnonymous ? 'Anonymous Donor' : String(body.name || 'Donor').trim(),
      email: String(body.email || '').trim(),
      phone: String(body.phone || '').trim(),
      amount: Number(body.amount) || 0,
      pan: body.pan ? String(body.pan).trim().toUpperCase() : 'Not Provided',
      cause: String(body.cause || 'General Welfare & Community Action').trim(),
      city: String(body.city || '').trim(),
      paymentId,
      orderId,
      verified: true,
      formattedDate: body.formattedDate || new Date().toLocaleString('en-IN'),
    };

    // Save verified donation to Supabase & notify sezhiyamfoundation@gmail.com in parallel
    const savePromise = (async () => {
      // Save to general donations log OR member subscription portal payments
      const isMemberPortal = Boolean(body.isMemberSubscription || body.memberId);
      if (isMemberPortal) {
        const payRes = await getCollection('portal_payments');
        const payList = Array.isArray(payRes.data) ? payRes.data : [];
        payList.unshift({
          id: paymentId,
          transactionId: paymentId,
          orderId,
          memberId: String(body.memberId || '').toUpperCase().trim(),
          name: donationRecord.name,
          phone: donationRecord.phone,
          email: donationRecord.email,
          month: String(body.subscriptionMonth || '').trim(),
          amount: donationRecord.amount,
          date: new Date().toISOString().slice(0, 10),
          formattedDate: donationRecord.formattedDate,
          method: 'Razorpay',
          status: 'Paid',
          verified: true,
        });
        return setCollection('portal_payments', payList);
      }

      const current = await getCollection('donations');
      const list = Array.isArray(current.data) ? current.data : [];
      list.unshift(donationRecord);
      return setCollection('donations', list);
    })().catch((err) => {
      console.warn('[api/razorpay-verify] Supabase save warning:', err.message);
      return { ok: false };
    });

    const mailPromise = sendNotificationEmail(
      {
        type: 'donation',
        name: donationRecord.name,
        email: donationRecord.email,
        phone: donationRecord.phone,
        amount: donationRecord.amount,
        cause: donationRecord.cause,
        paymentId: donationRecord.paymentId,
        receiptNo: donationRecord.receiptNo,
        pan: donationRecord.pan,
        city: donationRecord.city,
        formattedDate: donationRecord.formattedDate,
      },
      {
        origin: req.headers.origin,
        referer: req.headers.referer,
      }
    ).catch((err) => {
      console.warn('[api/razorpay-verify] Email warning:', err.message);
      return { ok: false };
    });

    await Promise.all([savePromise, mailPromise]);

    return res.status(200).json({
      success: true,
      verified: true,
      donation: donationRecord,
    });
  } catch (err) {
    console.error('[api/razorpay-verify] Error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Verification failed.',
    });
  }
};
