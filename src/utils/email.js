const FOUNDATION_EMAIL = 'sezhiyamfoundation@gmail.com';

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
        const type = String(payload.type || 'contact').toLowerCase();
        const emailSubject =
          type === 'volunteer'
            ? `[Volunteer Application] ${payload.name || 'New Applicant'}`
            : type === 'donation'
            ? `[Donation Received] ${payload.amount ? `INR ${payload.amount}` : ''} from ${payload.name || 'Donor'}`
            : `[Contact Us] ${payload.subject || 'General Inquiry'} — ${payload.name || 'Visitor'}`;

        await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(FOUNDATION_EMAIL)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            _subject: emailSubject,
            _template: 'table',
            _captcha: 'false',
            Type: type.toUpperCase(),
            Name: payload.name || '',
            Email: payload.email || '',
            Phone: payload.phone || '',
            Subject_or_Cause: payload.subject || payload.cause || '',
            Amount: payload.amount ? `INR ${payload.amount}` : '',
            Payment_ID: payload.paymentId || '',
            Receipt_No: payload.receiptNo || '',
            PAN: payload.pan || '',
            City: payload.city || '',
            Date: payload.formattedDate || new Date().toLocaleString('en-IN'),
            Message: payload.message || '',
          }),
          keepalive: true,
        });
      } catch (err) {
        console.warn('[email] Browser FormSubmit fallback error:', err);
      }
    }
  })();
}
