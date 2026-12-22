const FOUNDATION_EMAIL = 'sezhiyamfoundation@gmail.com';

function buildFormSubmitBody(payload) {
  const type = String(payload.type || 'contact').toLowerCase();
  const dateStr = payload.formattedDate || new Date().toLocaleString('en-IN');

  if (type === 'volunteer') {
    return {
      _subject: `[Volunteer Application] ${payload.name || 'New Applicant'}`,
      _template: 'table',
      _captcha: 'false',
      Type: 'Volunteer Application',
      Name: payload.name || '',
      Email: payload.email || '',
      Phone: payload.phone || '',
      Date: dateStr,
      Message: payload.message || 'Application to join Sezhiyam Foundation Volunteer Squad.',
    };
  }

  if (type === 'donation') {
    const body = {
      _subject: `[Donation Received] ${payload.amount ? `INR ${Number(payload.amount).toLocaleString('en-IN')}` : ''} from ${payload.name || 'Donor'}`,
      _template: 'table',
      _captcha: 'false',
      Type: 'Donation Received',
      'Donor Name': payload.name || '',
      Email: payload.email || '',
      Phone: payload.phone || '',
      Date: dateStr,
    };
    if (payload.cause) body.Cause = payload.cause;
    if (payload.amount) body.Amount = `INR ${Number(payload.amount).toLocaleString('en-IN')}`;
    if (payload.paymentId) body['Payment ID'] = payload.paymentId;
    if (payload.receiptNo) body['Receipt No'] = payload.receiptNo;
    if (payload.pan && payload.pan !== 'Not Provided') body.PAN = payload.pan;
    if (payload.city) body.City = payload.city;
    return body;
  }

  const body = {
    _subject: `[Contact Us] ${payload.subject || 'General Inquiry'} — ${payload.name || 'Visitor'}`,
    _template: 'table',
    _captcha: 'false',
    Type: 'Contact Message',
    Name: payload.name || '',
    Email: payload.email || '',
    Subject: payload.subject || 'General Inquiry',
    Date: dateStr,
    Message: payload.message || '',
  };
  if (payload.phone) body.Phone = payload.phone;
  return body;
}

export function sendFormNotification(payload) {
  // Dispatch in background with keepalive so the UI responds instantaneously
  // while email delivery and Supabase persistence complete reliably.
  return (async () => {
    let serverSent = false;

    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        if (json && json.success === true) {
          serverSent = true;
        }
      }
    } catch (err) {
      console.warn('[email] Server email endpoint error:', err);
    }

    if (!serverSent) {
      try {
        await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(FOUNDATION_EMAIL)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(buildFormSubmitBody(payload)),
          keepalive: true,
        });
      } catch (err) {
        console.warn('[email] Browser FormSubmit fallback error:', err);
      }
    }
  })();
}
