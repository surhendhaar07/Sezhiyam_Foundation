const { getCollection, setCollection, readJsonBody } = require('./_supabase');

const DEFAULT_TO_EMAIL = 'sezhiyamfoundation@gmail.com';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildRowsHtml(fields) {
  return fields
    .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#1b4332;width:160px;font-size:13px;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;font-size:13px;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join('');
}

async function sendNotificationEmail(payload, reqMeta = {}) {
  const toEmail = process.env.NOTIFICATION_EMAIL || DEFAULT_TO_EMAIL;
  const type = String(payload.type || 'contact').toLowerCase();

  let badge = 'NEW WEBSITE NOTIFICATION';
  let heading = payload.subject || 'New Submission';
  let emailSubject = `[Sezhiyam Website] ${heading}`;

  if (type === 'volunteer') {
    badge = 'VOLUNTEER APPLICATION';
    heading = `New Volunteer: ${payload.name || 'Applicant'}`;
    emailSubject = `[Volunteer Application] ${payload.name || 'New Applicant'}`;
  } else if (type === 'donation') {
    badge = 'DONATION RECEIVED';
    const amt = payload.amount ? `₹${Number(payload.amount).toLocaleString('en-IN')}` : '';
    heading = `Donation Received ${amt ? `(${amt})` : ''}`;
    emailSubject = `[Donation Received] ${amt} from ${payload.name || 'Donor'}`;
  } else {
    badge = 'CONTACT MESSAGE';
    heading = payload.subject || 'General Inquiry';
    emailSubject = `[Contact Us] ${heading} — ${payload.name || 'Visitor'}`;
  }

  const fields = [
    ['Type', badge],
    ['Full Name', payload.name],
    ['Email', payload.email],
    ['Phone', payload.phone],
    ['Subject / Cause', payload.subject || payload.cause],
    ['Amount', payload.amount ? `₹${Number(payload.amount).toLocaleString('en-IN')}` : ''],
    ['Payment / Ref ID', payload.paymentId],
    ['Receipt No', payload.receiptNo],
    ['PAN', payload.pan],
    ['City / Location', payload.city],
    ['Date & Time', payload.formattedDate || new Date().toLocaleString('en-IN')],
    ['Message', payload.message],
  ];

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d1fae5;border-radius:16px;overflow:hidden;background:#ffffff;">
      <div style="background:#133024;color:#ffffff;padding:20px 24px;">
        <div style="font-size:11px;letter-spacing:1.5px;color:#d4af37;font-weight:700;text-transform:uppercase;">${escapeHtml(badge)}</div>
        <h2 style="margin:6px 0 0;font-size:20px;font-weight:700;">${escapeHtml(heading)}</h2>
      </div>
      <div style="padding:16px 24px 24px;">
        <table style="width:100%;border-collapse:collapse;">
          ${buildRowsHtml(fields)}
        </table>
      </div>
    </div>`;

  // Option 1: Resend API (recommended for instant reliable delivery)
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'Sezhiyam Foundation <onboarding@resend.dev>',
        to: [toEmail],
        reply_to: payload.email || undefined,
        subject: emailSubject,
        html,
      }),
    });
    if (!resendRes.ok) {
      const errText = await resendRes.text().catch(() => '');
      return { ok: false, provider: 'resend', error: errText || `Resend failed (${resendRes.status})` };
    }
    return { ok: true, provider: 'resend' };
  }

  // Option 2: FormSubmit fallback (forward Origin/Referer headers so FormSubmit accepts it)
  const originHeader = reqMeta.origin || 'https://sezhiyam-foundation-eta.vercel.app';
  const refererHeader = reqMeta.referer || `${originHeader}/`;

  const formBody = {
    _subject: emailSubject,
    _template: 'table',
    _captcha: 'false',
  };

  if (type === 'volunteer') {
    formBody.Type = 'Volunteer Application';
    formBody.Name = payload.name || '';
    formBody.Email = payload.email || '';
    formBody.Phone = payload.phone || '';
    formBody.Date = payload.formattedDate || new Date().toLocaleString('en-IN');
    formBody.Message = payload.message || 'Application to join Sezhiyam Foundation Volunteer Squad.';
  } else if (type === 'donation') {
    formBody.Type = 'Donation Received';
    formBody['Donor Name'] = payload.name || '';
    formBody.Email = payload.email || '';
    formBody.Phone = payload.phone || '';
    if (payload.cause) formBody.Cause = payload.cause;
    if (payload.amount) formBody.Amount = `INR ${Number(payload.amount).toLocaleString('en-IN')}`;
    if (payload.paymentId) formBody['Payment ID'] = payload.paymentId;
    if (payload.receiptNo) formBody['Receipt No'] = payload.receiptNo;
    if (payload.pan && payload.pan !== 'Not Provided') formBody.PAN = payload.pan;
    if (payload.city) formBody.City = payload.city;
    formBody.Date = payload.formattedDate || new Date().toLocaleString('en-IN');
  } else {
    formBody.Type = 'Contact Message';
    formBody.Name = payload.name || '';
    formBody.Email = payload.email || '';
    if (payload.phone) formBody.Phone = payload.phone;
    formBody.Subject = payload.subject || 'General Inquiry';
    formBody.Date = payload.formattedDate || new Date().toLocaleString('en-IN');
    formBody.Message = payload.message || '';
  }

  const fsRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: originHeader,
      Referer: refererHeader,
    },
    body: JSON.stringify(formBody),
  });

  const fsData = await fsRes.json().catch(() => null);
  const confirmed = fsRes.ok && fsData && (fsData.success === 'true' || fsData.success === true);
  if (!confirmed) {
    return {
      ok: false,
      provider: 'formsubmit',
      error: (fsData && fsData.message) || `FormSubmit returned ${fsRes.status}`,
    };
  }
  return { ok: true, provider: 'formsubmit' };
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const payload = await readJsonBody(req);
    const type = String(payload.type || 'contact').toLowerCase();

    // Run Supabase save and email delivery in parallel to minimize latency
    const saveEnquiryPromise =
      type === 'contact' || type === 'volunteer'
        ? (async () => {
            const current = await getCollection('enquiries');
            const list = Array.isArray(current.data) ? current.data : [];
            list.unshift({
              id: `enq_${Date.now()}`,
              name: String(payload.name || '').trim(),
              email: String(payload.email || '').trim(),
              phone: String(payload.phone || '').trim(),
              subject: String(
                payload.subject || (type === 'volunteer' ? 'Volunteer Application' : 'General Inquiry')
              ).trim(),
              message: String(
                payload.message ||
                  (type === 'volunteer' ? 'Application to join Sezhiyam Foundation Volunteer Squad.' : '')
              ).trim(),
              date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
              status: 'Pending',
            });
            await setCollection('enquiries', list);
          })().catch((e) => console.warn('[api/send-email] Enquiry DB save warning:', e.message))
        : Promise.resolve();

    const emailPromise = sendNotificationEmail(payload, {
      origin: req.headers.origin,
      referer: req.headers.referer,
    });

    const [, result] = await Promise.all([saveEnquiryPromise, emailPromise]);
    if (!result.ok) {
      console.warn('[api/send-email] Email delivery warning:', result.error);
      return res.status(200).json({ success: false, saved: true, warning: result.error, provider: result.provider });
    }

    return res.status(200).json({ success: true, saved: true, provider: result.provider });
  } catch (err) {
    console.error('[api/send-email] Error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = handler;
module.exports.sendNotificationEmail = sendNotificationEmail;
