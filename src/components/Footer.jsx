import React from 'react';

export default function Footer({ onNavigateAdmin, onOpenDonation }) {
  return (
    <footer className="bg-[#133024] text-cream-200 border-t border-forest-800 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Col 1: Brand & Mission */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-forest-800 border border-forest-700 p-1 flex items-center justify-center shadow">
                <img src="/images/logo.png" alt="Sezhiyam Logo" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="text-lg font-bold font-serif text-white block leading-tight">SEZHIYAM</span>
                <span className="text-[9px] tracking-widest text-gold-400 uppercase font-bold block">FOUNDATION</span>
              </div>
            </div>
            <p className="text-xs text-cream-300 leading-relaxed max-w-sm">
              Sezhiyam Foundation is an official social-impact organization dedicated to serving, empowering and creating brighter futures through transparent community action.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://www.instagram.com/sezhiyam_foundation/"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-forest-800 text-gold-400 flex items-center justify-center hover:bg-forest-700 hover:text-white transition"
                aria-label="Instagram"
                title="Instagram"
              >
                <i className="fab fa-instagram text-xs"></i>
              </a>
              <a
                href="https://www.linkedin.com/in/sezhiyam-foundation-1bb672337/"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-forest-800 text-gold-400 flex items-center justify-center hover:bg-forest-700 hover:text-white transition"
                aria-label="LinkedIn"
                title="LinkedIn"
              >
                <i className="fab fa-linkedin-in text-xs"></i>
              </a>
            </div>
          </div>

          {/* Col 2: Quick Navigation */}
          <div className="md:col-span-3">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-forest-800 pb-2">Quick Navigation</h4>
            <ul className="space-y-2 text-xs text-cream-300">
              <li><a href="#hero" className="hover:text-gold-400 transition">Home</a></li>
              <li><a href="#about" className="hover:text-gold-400 transition">About Sezhiyam</a></li>
              <li><a href="#reach" className="hover:text-gold-400 transition">Where We Work</a></li>
              <li><a href="#impact" className="hover:text-gold-400 transition">Journey & Impact</a></li>
              <li><a href="#wings" className="hover:text-gold-400 transition">Our Wings</a></li>
              <li><a href="#team" className="hover:text-gold-400 transition">Our Team</a></li>
              <li><a href="#nalam" className="hover:text-gold-400 transition">NALAM Fest</a></li>
              <li><a href="gallery.html" className="hover:text-gold-400 transition">Impact Gallery</a></li>
            </ul>
          </div>

          {/* Col 3: Contact Info */}
          <div className="md:col-span-4">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4 border-b border-forest-800 pb-2">Contact Info</h4>
            <ul className="space-y-3 text-xs text-cream-300">
              <li className="flex items-center gap-2.5">
                <i className="fas fa-phone text-gold-400 text-xs shrink-0"></i>
                <a href="tel:+916382560775" className="hover:text-gold-400 transition">+91 63825 60775</a>
              </li>
              <li className="flex items-center gap-2.5">
                <i className="fas fa-envelope text-gold-400 text-xs shrink-0"></i>
                <a href="mailto:sezhiyamfoundation@gmail.com" className="hover:text-gold-400 transition">sezhiyamfoundation@gmail.com</a>
              </li>
              <li className="flex items-center gap-2.5">
                <i className="fas fa-location-dot text-forest-400 text-xs shrink-0"></i>
                <span>Chennai, Tamil Nadu, India</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Discreet Hidden Admin Link In Copyright Text */}
        <div className="border-t border-forest-900/80 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-cream-400/80 gap-4">
          <p>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="text-inherit hover:text-white transition-colors cursor-pointer text-left"
              title="Sezhiyam Foundation"
            >
              &copy; 2026 Sezhiyam Foundation. All Rights Reserved.
            </button>
          </p>
          <p className="text-gold-400 font-serif italic text-xs">Building a better world, together as one.</p>
          <div className="flex items-center gap-6">
            <a href="#hero" className="hover:text-white">Privacy & Ethics</a>
            <a href="#hero" className="hover:text-white">Terms of Governance</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
