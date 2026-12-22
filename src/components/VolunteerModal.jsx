import React, { useState } from 'react';
import { initialData } from '../data/store';
import { sendFormNotification } from '../utils/email';

export default function VolunteerModal({ isOpen, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit phone number.');
      return;
    }

    const newEnquiry = {
      id: `enq_${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: `+91 ${cleanPhone}`,
      subject: 'Volunteer Application',
      message: 'Application to join Sezhiyam Foundation Volunteer Squad.',
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Pending',
    };

    // Save to local enquiries if available
    try {
      const stored = localStorage.getItem('sezhiyam_store');
      const storeData = stored ? JSON.parse(stored) : initialData;
      const enquiries = storeData.enquiries || [];
      storeData.enquiries = [newEnquiry, ...enquiries];
      localStorage.setItem('sezhiyam_store', JSON.stringify(storeData));
    } catch (err) {
      console.warn('Could not store volunteer enquiry', err);
    }

    setSubmitted(true);

    // Send email notification to sezhiyamfoundation@gmail.com + save to Supabase (with browser fallback)
    try {
      await sendFormNotification({
        type: 'volunteer',
        ...newEnquiry,
      });
    } finally {
      setSubmitted(false);
      setName('');
      setEmail('');
      setPhone('');
      setErrorMsg('');
      onClose();
      alert('Thank you for applying to the Sezhiyam Volunteer Squad! We will reach out to you shortly.');
    }
  };

  return (
    <div
      id="volunteerModal"
      className="fixed inset-0 bg-[#0A1B14]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 relative border border-cream-300 shadow-2xl text-forest-950">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-forest-600 hover:text-forest-950 text-2xl font-bold cursor-pointer"
          aria-label="Close Modal"
        >
          &times;
        </button>

        <div className="space-y-1">
          <span className="ngo-badge-forest text-[10px]">
            <i className="fas fa-hands-helping mr-1 text-gold-600"></i> Join Our Team
          </span>
          <h3 className="text-2xl font-bold font-serif text-forest-950">Volunteer Application</h3>
          <p className="text-forest-700 text-xs leading-relaxed">
            Join Sezhiyam Foundation's volunteer squad and make an active grassroots difference.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-800 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm focus:outline-none focus:border-forest-600"
              placeholder="e.g. S. Vignesh"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-800 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm focus:outline-none focus:border-forest-600"
              placeholder="e.g. vignesh@gmail.com"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-800 mb-1">
              Phone Number *
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm text-gray-500 font-bold pointer-events-none">+91</span>
              <input
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                pattern="[0-9]{10}"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full pl-12 pr-4 py-2.5 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm focus:outline-none focus:border-forest-600"
                placeholder="9876543210"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2"
            >
              <i className="fas fa-circle-exclamation text-red-500 shrink-0"></i>
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitted}
            className="w-full py-3 rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-70 disabled:cursor-wait text-white font-bold text-xs uppercase tracking-wider shadow hover:shadow-md transition active:scale-95 cursor-pointer mt-2 flex items-center justify-center gap-2"
          >
            {submitted ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                <span>Submitting Application...</span>
              </>
            ) : (
              'Submit Volunteer Application'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

