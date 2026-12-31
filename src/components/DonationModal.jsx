import React, { useState } from 'react';

export default function DonationModal({ isOpen, onClose }) {
  const [activeView, setActiveView] = useState('online'); // 'online' | 'bank' | 'receipt'
  const [amount, setAmount] = useState(1000);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pan, setPan] = useState('');
  const [cause, setCause] = useState('General Welfare & Community Action');
  const [city, setCity] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState(null);

  if (!isOpen) return null;

  const presets = [500, 1000, 2500, 5000, 10000];
  const numericAmount = Number(amount) || 0;
  const formattedAmount = numericAmount > 0 ? numericAmount.toLocaleString('en-IN') : '0';

  const copyText = (text, message) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      }
      setCopiedMsg(message);
      setTimeout(() => setCopiedMsg(''), 2200);
    } catch (e) {}
  };

  const resetAndClose = () => {
    setActiveView('online');
    setIsSubmitting(false);
    setCopiedMsg('');
    setErrorMsg('');
    onClose();
  };

  const handleDonate = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!numericAmount || numericAmount < 10) {
      setErrorMsg('Please enter a valid donation amount (minimum ₹10).');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address for your 80G receipt.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (!phone.trim() || cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (!window.Razorpay) {
        setErrorMsg('Razorpay checkout script failed to load. Please refresh the page and try again.');
        setIsSubmitting(false);
        return;
      }

      const receiptNo = `SF-REC-2026-${Math.floor(10000 + Math.random() * 90000)}`;
      const formattedDate = new Date().toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // 1. Create a real server-side Razorpay order with the locked amount
      const orderRes = await fetch('/api/razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numericAmount,
          name: isAnonymous ? 'Anonymous Donor' : name.trim(),
          cause,
          city: city.trim(),
          pan: pan ? pan.trim().toUpperCase() : '',
          isAnonymous
        })
      });

      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok || !orderData.success || !orderData.orderId || !orderData.keyId) {
        setErrorMsg(orderData.error || 'Payment gateway is not ready yet. Please try Bank Transfer / UPI or check Razorpay keys.');
        setIsSubmitting(false);
        return;
      }

      const options = {
        key: orderData.keyId,
        order_id: orderData.orderId,
        amount: orderData.amount, // Locked server-side in paise
        currency: orderData.currency || 'INR',
        name: 'Sezhiyam Foundation',
        description: `80G Tax Deductible Donation - ${cause}`,
        image: '/images/logo.png',
        prefill: {
          name: isAnonymous ? 'Anonymous Well-Wisher' : name.trim(),
          email: email.trim(),
          contact: cleanPhone
        },
        readonly: {
          amount: true,
          contact: false,
          email: false,
          name: false
        },
        notes: {
          cause,
          city: city.trim(),
          pan: pan ? pan.trim().toUpperCase() : 'Not Provided',
          is_anonymous: isAnonymous ? 'Yes' : 'No'
        },
        theme: {
          color: '#133024'
        },
        handler: async function (response) {
          try {
            // 2. Cryptographically verify payment signature on server, save to Supabase & send email
            const verifyRes = await fetch('/api/razorpay-verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                receiptNo,
                name: isAnonymous ? 'Anonymous Donor' : name.trim(),
                email: email.trim(),
                phone: cleanPhone,
                amount: numericAmount,
                pan: pan ? pan.trim().toUpperCase() : 'Not Provided',
                cause,
                city: city.trim(),
                isAnonymous,
                formattedDate
              })
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (verifyRes.ok && verifyData.success && verifyData.donation) {
              setReceipt(verifyData.donation);
              setActiveView('receipt');
            } else {
              setErrorMsg(verifyData.error || 'Payment received, but verification failed. Please contact sezhiyamfoundation@gmail.com.');
            }
          } catch (err) {
            console.error('Verify error:', err);
            setErrorMsg('Payment received, but verification timed out. Please contact sezhiyamfoundation@gmail.com.');
          } finally {
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsSubmitting(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        setErrorMsg((response.error && response.error.description) || 'Payment failed. Please try again.');
        setIsSubmitting(false);
      });
      rzp.open();
    } catch (err) {
      console.error('Payment error:', err);
      setErrorMsg('Unable to initiate payment gateway. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-forest-950/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 relative border border-cream-300 shadow-2xl text-forest-950 my-auto max-h-[95vh] overflow-y-auto transition-all duration-300">
        {/* Modal Close Button */}
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 text-forest-500 hover:text-forest-950 w-9 h-9 rounded-full bg-cream-100 hover:bg-cream-200 flex items-center justify-center transition text-xl font-bold z-20 cursor-pointer"
          aria-label="Close Donation Modal"
        >
          &times;
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-1.5 pb-4 border-b border-cream-200 pr-6">
          <h3 className="text-2xl sm:text-3xl font-bold font-serif text-forest-950 tracking-tight">
            Support Sezhiyam Foundation
          </h3>
          <p className="text-forest-800/80 text-xs sm:text-sm font-medium">
            Serving, empowering, and transforming lives through transparent grassroots action.
          </p>

          {activeView !== 'receipt' && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveView('online')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'online'
                    ? 'bg-forest-900 text-gold-400 shadow'
                    : 'bg-cream-100 text-forest-800 hover:bg-cream-200'
                }`}
              >
                <i className={`fas fa-credit-card ${activeView === 'online' ? 'text-gold-400' : ''}`}></i>
                <span>Online (Razorpay)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('bank')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'bank'
                    ? 'bg-forest-900 text-gold-400 shadow'
                    : 'bg-cream-100 text-forest-800 hover:bg-cream-200'
                }`}
              >
                <i className={`fas fa-building-columns ${activeView === 'bank' ? 'text-gold-400' : ''}`}></i>
                <span>Bank Transfer / UPI</span>
              </button>
            </div>
          )}
        </div>

        {/* VIEW 1: RAZORPAY ONLINE DONATION FORM */}
        {activeView === 'online' && (
          <form onSubmit={handleDonate} className="space-y-4 pt-3">
            {/* Amount Details */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-900">
                Select Donation Amount (INR)
              </label>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {presets.map((p) => {
                  const isActive = numericAmount === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setAmount(p)}
                      className={`donation-preset-chip ${isActive ? 'active' : ''}`}
                    >
                      ₹{p.toLocaleString('en-IN')}
                    </button>
                  );
                })}
              </div>

              <div className="relative flex items-center">
                <span className="absolute left-4 font-serif font-bold text-2xl text-forest-800 pointer-events-none">₹</span>
                <input
                  type="number"
                  min="10"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-cream-300 focus:border-forest-700 bg-cream-50 font-serif font-bold text-2xl text-forest-950 focus:outline-none transition shadow-inner"
                  placeholder="Enter Custom Amount"
                />
              </div>
            </div>

            {/* Donor Details */}
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-900">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Anand Ramakrishnan"
                    className="w-full p-2.5 rounded-xl border border-cream-300 text-xs font-medium focus:border-forest-700 focus:outline-none bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-900">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. anand@gmail.com"
                    className="w-full p-2.5 rounded-xl border border-cream-300 text-xs font-medium focus:border-forest-700 focus:outline-none bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-900">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs text-gray-500 font-bold pointer-events-none">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      className="w-full pl-11 pr-3 p-2.5 rounded-xl border border-cream-300 text-xs font-medium focus:border-forest-700 focus:outline-none bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-900">
                      PAN Card Details
                    </label>
                    <span className="text-[10px] text-gray-500 font-normal">(Optional)</span>
                  </div>
                  <input
                    type="text"
                    maxLength={10}
                    value={pan}
                    onChange={(e) => setPan(e.target.value.toUpperCase())}
                    placeholder="e.g. ABCDE1234F"
                    className="w-full p-2.5 rounded-xl border border-cream-300 text-xs font-medium uppercase focus:border-forest-700 focus:outline-none bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-900">
                    Purpose of Donation
                  </label>
                  <select
                    value={cause}
                    onChange={(e) => setCause(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-cream-300 text-xs font-medium focus:border-forest-700 focus:outline-none bg-white"
                  >
                    <option value="General Welfare & Community Action">General Welfare & Community Action (Recommended)</option>
                    <option value="Child Education & School Kits">Child Education & School Kits</option>
                    <option value="NALAM Healthcare & Free Medical Camps">NALAM Healthcare & Free Medical Camps</option>
                    <option value="Elderly Food Relief & Nutrition">Elderly Food Relief & Nutrition</option>
                    <option value="Environmental & Tree Plantation Drives">Environmental & Tree Plantation Drives</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-forest-900">
                    City / State <span className="text-[10px] text-gray-500 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Chennai, Tamil Nadu"
                    className="w-full p-2.5 rounded-xl border border-cream-300 text-xs font-medium focus:border-forest-700 focus:outline-none bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="modalDonorAnonymous"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded text-forest-700 focus:ring-forest-600"
                />
                <label htmlFor="modalDonorAnonymous" className="text-[11px] text-gray-600 cursor-pointer">
                  Make this contribution anonymous on public listings
                </label>
              </div>
            </div>

            {/* Security Notice */}
            <div className="flex flex-wrap items-center justify-between text-[11px] text-gray-500 bg-cream-50 p-2.5 rounded-xl border border-cream-200 gap-2">
              <span className="flex items-center gap-1.5"><i className="fas fa-shield-alt text-emerald-700"></i> 256-Bit SSL Encrypted</span>
              <span className="flex items-center gap-1.5"><i className="fas fa-lock text-gold-600"></i> Razorpay Auto-Locked Amount</span>
              <span className="flex items-center gap-1.5"><i className="fas fa-file-invoice text-forest-700"></i> Instant 80G Tax Receipt</span>
            </div>

            {/* Inline Validation Error */}
            {errorMsg && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2"
              >
                <i className="fas fa-circle-exclamation text-red-500 shrink-0"></i>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* CTA */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-forest-800 hover:bg-forest-700 text-gold-400 font-bold uppercase tracking-wider text-xs sm:text-sm shadow-md hover:shadow-lg transition transform active:scale-98 flex items-center justify-center gap-2 border-2 border-gold-500 cursor-pointer disabled:opacity-60"
              >
                <i className="fas fa-lock text-xs"></i>
                <span>
                  {isSubmitting ? 'Processing...' : `Proceed to Pay ₹${formattedAmount} via Razorpay`}
                </span>
                <i className="fas fa-arrow-right text-xs"></i>
              </button>
              <p className="text-[10px] text-gray-400 text-center mt-1.5">
                <i className="fas fa-info-circle"></i> The donation amount is securely locked into Razorpay and cannot be modified at checkout.
              </p>
            </div>
          </form>
        )}

        {/* VIEW 2: DIRECT BANK TRANSFER & UPI */}
        {activeView === 'bank' && (
          <div className="space-y-4 pt-3">
            {copiedMsg && (
              <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
                <i className="fas fa-check-circle mr-1.5"></i> {copiedMsg}
              </div>
            )}
            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-cream-300 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-cream-200 pb-2">
                <span className="font-bold text-forest-900 uppercase tracking-wider text-[11px]">Institution Bank Account</span>
                <span className="ngo-badge-forest text-[10px]">Current Account</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-forest-900">
                <div>
                  <span className="text-gray-500 block text-[11px]">Bank Name:</span>
                  <strong>State Bank of India (SBI)</strong>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">Account Name:</span>
                  <strong>Sezhiyam Foundation</strong>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">Account Number:</span>
                  <div className="flex items-center gap-2">
                    <strong className="font-mono text-sm">42198034561</strong>
                    <button
                      type="button"
                      onClick={() => copyText('42198034561', 'Account Number copied!')}
                      className="text-forest-700 hover:text-forest-900 cursor-pointer"
                      title="Copy"
                    >
                      <i className="far fa-copy"></i>
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">IFSC Code:</span>
                  <div className="flex items-center gap-2">
                    <strong className="font-mono text-sm">SBIN0001234</strong>
                    <button
                      type="button"
                      onClick={() => copyText('SBIN0001234', 'IFSC Code copied!')}
                      className="text-forest-700 hover:text-forest-900 cursor-pointer"
                      title="Copy"
                    >
                      <i className="far fa-copy"></i>
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">Branch:</span>
                  <span>Tambaram Main Branch, Chennai - 600045</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">Official UPI ID:</span>
                  <div className="flex items-center gap-2">
                    <strong className="font-mono text-xs text-forest-800">sezhiyamfoundation@sbi</strong>
                    <button
                      type="button"
                      onClick={() => copyText('sezhiyamfoundation@sbi', 'UPI ID copied!')}
                      className="text-forest-700 hover:text-forest-900 cursor-pointer"
                      title="Copy"
                    >
                      <i className="far fa-copy"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-forest-50 border border-forest-200 text-xs text-forest-800 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <i className="fas fa-envelope-open-text text-forest-600"></i> Receiving Your 80G Tax Exemption Receipt:
              </p>
              <p className="text-gray-600">
                After completing NEFT/IMPS or UPI transfer, kindly email transaction reference / screenshot with your PAN &amp; Name to <strong>sezhiyamfoundation@gmail.com</strong>.
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setActiveView('online')}
                className="w-full py-3 rounded-2xl bg-cream-200 hover:bg-cream-300 text-forest-900 font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <i className="fas fa-arrow-left"></i> Return to Instant Online Razorpay Checkout
              </button>
            </div>
          </div>
        )}

        {/* VIEW 3: OFFICIAL 80G DIGITAL RECEIPT */}
        {activeView === 'receipt' && receipt && (
          <div className="space-y-4 pt-3 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center mx-auto text-2xl shadow-sm">
              <i className="fas fa-check"></i>
            </div>

            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-forest-950">
                Thank You For Your Generous Support!
              </h3>
              <p className="text-xs text-forest-700">
                Your payment was processed successfully via Razorpay. An official 80G tax receipt has been generated.
              </p>
            </div>

            <div className="text-left bg-[#FAF8F5] rounded-2xl border border-cream-300 p-4 space-y-2 text-xs">
              <div className="flex justify-between border-b border-cream-200 pb-2">
                <span className="text-gray-500">Receipt No</span>
                <strong className="font-mono text-forest-950">{receipt.receiptNo}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Donor</span>
                <strong className="text-forest-950">{receipt.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Amount</span>
                <strong className="text-emerald-800">₹{receipt.amount.toLocaleString('en-IN')}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Purpose</span>
                <span className="text-forest-900 font-medium">{receipt.cause}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment ID</span>
                <span className="font-mono text-forest-800">{receipt.paymentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Date</span>
                <span className="text-forest-800">{receipt.formattedDate}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-700 text-gold-400 font-bold text-xs uppercase tracking-wider shadow transition flex items-center justify-center gap-2 border border-gold-500 cursor-pointer"
              >
                <i className="fas fa-print"></i> Print / Download 80G Receipt
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-cream-200 hover:bg-cream-300 text-forest-900 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Done &amp; Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
