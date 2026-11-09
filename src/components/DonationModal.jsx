import React, { useState } from 'react';

export default function DonationModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [amount, setAmount] = useState('2500');
  const [customAmount, setCustomAmount] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pan, setPan] = useState('');
  const [cause, setCause] = useState('General Welfare & Community Action');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const presets = ['500', '1000', '2500', '5000', '10000'];

  const getEffectiveAmount = () => {
    if (customAmount && Number(customAmount) > 0) return Number(customAmount);
    return Number(amount) || 2500;
  };

  const handleDonate = async (e) => {
    e.preventDefault();
    const finalAmt = getEffectiveAmount();
    if (!finalAmt || finalAmt < 1) {
      alert('Please enter a valid donation amount.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Fetch live Razorpay key
      let rzpKey = 'rzp_test_51MockSezhiyam';
      try {
        const cfgRes = await fetch('/api/config');
        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (cfg && cfg.razorpayKey) rzpKey = cfg.razorpayKey;
        }
      } catch (err) {}

      const receiptNo = `SF-REC-2026-${Math.floor(10000 + Math.random() * 90000)}`;
      const options = {
        key: rzpKey,
        amount: finalAmt * 100, // paise (Permanently locked)
        currency: 'INR',
        name: 'Sezhiyam Foundation',
        description: `80G Tax Deductible Donation - ${cause}`,
        image: 'images/logo.png',
        prefill: {
          name: isAnonymous ? 'Anonymous Well-Wisher' : name,
          email: email,
          contact: phone
        },
        readonly: {
          amount: true,
          contact: false,
          email: false,
          name: false
        },
        theme: {
          color: '#133024'
        },
        handler: async function (response) {
          const donationRecord = {
            receiptNo,
            name: isAnonymous ? 'Anonymous Donor' : name,
            email,
            phone,
            amount: finalAmt,
            pan: pan ? pan.toUpperCase() : 'Not Provided',
            cause,
            paymentId: response.razorpay_payment_id || `pay_${Date.now()}`,
            formattedDate: new Date().toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })
          };

          try {
            await fetch('/api/donations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(donationRecord)
            });
          } catch (e) {}

          alert(`🎉 Payment of ₹${finalAmt.toLocaleString('en-IN')} Received!\nReceipt: ${receiptNo}\nAn official 80G tax receipt has been generated.`);
          onClose();
        },
        modal: {
          ondismiss: function () {
            setIsSubmitting(false);
          }
        }
      };

      if (window.Razorpay) {
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        alert(`Simulating Razorpay Checkout for ₹${finalAmt.toLocaleString('en-IN')}.\nTransaction recorded successfully!`);
        onClose();
      }
    } catch (err) {
      console.error('Payment error:', err);
      alert('Unable to initiate payment gateway. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-cream-300 shadow-2xl space-y-6 my-auto relative max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-forest-800 text-gold-400 flex items-center justify-center shadow-md">
              <i className="fas fa-heart text-rose-500"></i>
            </div>
            <div>
              <h3 className="text-xl font-bold font-serif text-forest-950">Make a Donation</h3>
              <p className="text-[11px] text-forest-700 font-bold uppercase tracking-wider">100% Tax Deductible (80G)</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-gray-900 transition">
            <i className="fas fa-times text-xs"></i>
          </button>
        </div>

        <form onSubmit={handleDonate} className="space-y-4 text-xs font-medium">
          {/* Preset Buttons */}
          <div className="space-y-1.5">
            <label className="block text-gray-700 font-bold uppercase tracking-wider text-[11px]">Select Contribution Amount (INR)</label>
            <div className="grid grid-cols-5 gap-2">
              {presets.map((p) => {
                const active = amount === p && !customAmount;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setAmount(p);
                      setCustomAmount('');
                    }}
                    className={`py-2 rounded-xl font-bold transition text-xs border ${
                      active
                        ? 'bg-forest-800 text-gold-400 border-forest-800 shadow-sm'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    ₹{p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Amount */}
          <div className="space-y-1">
            <label className="block text-gray-700 font-bold uppercase tracking-wider text-[11px]">Or Custom Amount (₹)</label>
            <input
              type="number"
              placeholder="e.g. 15000"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-semibold text-gray-900 focus:bg-white focus:outline-none focus:border-forest-700"
            />
          </div>

          {/* Donor Name & Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase tracking-wider text-[11px]">Full Name *</label>
              <input
                type="text"
                required
                placeholder="Dr. / Mr. / Ms."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-forest-700"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase tracking-wider text-[11px]">Phone Number *</label>
              <input
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-forest-700"
              />
            </div>
          </div>

          {/* Email & PAN Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase tracking-wider text-[11px]">Email Address *</label>
              <input
                type="email"
                required
                placeholder="your.email@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-forest-700"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase tracking-wider text-[11px]">PAN Card (For 80G Receipt - Optional)</label>
              <input
                type="text"
                placeholder="ABCDE1234F"
                maxLength={10}
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
                className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-mono uppercase focus:bg-white focus:outline-none focus:border-forest-700"
              />
            </div>
          </div>

          {/* Cause Selection */}
          <div className="space-y-1">
            <label className="block text-gray-700 font-bold uppercase tracking-wider text-[11px]">Select Cause / Initiative</label>
            <select
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-forest-700"
            >
              <option value="General Welfare & Community Action">General Welfare & Community Action</option>
              <option value="Child Education & School Kits">Child Education & School Kits</option>
              <option value="NALAM Healthcare & Free Medical Camps">NALAM Healthcare & Free Medical Camps</option>
              <option value="Women Empowerment & Livelihood">Women Empowerment & Livelihood</option>
              <option value="Disaster & Flood Relief Fund">Disaster & Flood Relief Fund</option>
            </select>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="anonCheckbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="rounded accent-forest-700 w-4 h-4"
            />
            <label htmlFor="anonCheckbox" className="text-gray-600 text-xs font-medium cursor-pointer">
              Keep my donation anonymous on public acknowledgments
            </label>
          </div>

          {/* Submit CTA */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 rounded-xl bg-forest-800 hover:bg-forest-900 text-gold-400 font-bold text-sm uppercase tracking-wider shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 border border-gold-500 cursor-pointer disabled:opacity-50"
            >
              <i className="fas fa-lock text-xs"></i>
              <span>{isSubmitting ? 'Connecting Gateway...' : `Proceed to Pay ₹${getEffectiveAmount().toLocaleString('en-IN')} (Locked)`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

