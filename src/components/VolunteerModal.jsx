import React, { useState } from 'react';
import { initialData } from '../data/store';

export default function VolunteerModal({ isOpen, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      alert('Please fill in all volunteer details.');
      return;
    }

    // Save to local enquiries if available
    try {
      const stored = localStorage.getItem('sezhiyam_store');
      const storeData = stored ? JSON.parse(stored) : initialData;
      const enquiries = storeData.enquiries || [];
      const newEnquiry = {
        id: `enq_${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: 'Volunteer Application',
        message: 'Application to join Sezhiyam Foundation Volunteer Squad.',
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        status: 'Pending',
      };
      storeData.enquiries = [newEnquiry, ...enquiries];
      localStorage.setItem('sezhiyam_store', JSON.stringify(storeData));
    } catch (err) {
      console.warn('Could not store volunteer enquiry', err);
    }

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setName('');
      setEmail('');
      setPhone('');
      onClose();
      alert('Thank you for applying to the Sezhiyam Volunteer Squad! We will reach out to you shortly.');
    }, 600);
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
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm focus:outline-none focus:border-forest-600"
              placeholder="e.g. +91 98765 43210"
            />
          </div>

          <button
            type="submit"
            disabled={submitted}
            className="w-full py-3 rounded-full bg-forest-800 hover:bg-forest-700 text-white font-bold text-xs uppercase tracking-wider shadow hover:shadow-md transition active:scale-95 cursor-pointer mt-2"
          >
            {submitted ? 'Submitting...' : 'Submit Volunteer Application'}
          </button>
        </form>
      </div>
    </div>
  );
}

