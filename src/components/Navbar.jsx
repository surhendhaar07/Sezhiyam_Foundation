import React, { useState } from 'react';

export default function Navbar({ onOpenDonation, currentPage = 'home' }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#133024] backdrop-blur-md border-b border-forest-800 transition-all duration-300 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Logo */}
        <div className="flex items-center gap-3">
          <a href="#hero" className="flex items-center gap-3 group">
            <div className="w-12 h-12 rounded-xl bg-forest-800 border border-forest-700 p-1.5 flex items-center justify-center shadow-md">
              <img src="/images/logo.png" alt="Sezhiyam Foundation Logo" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold font-serif tracking-wide text-white group-hover:text-gold-400 transition">
                SEZHIYAM
              </span>
              <span className="text-[10px] tracking-widest text-gold-400 uppercase font-bold">
                FOUNDATION
              </span>
            </div>
          </a>
        </div>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-[13px] font-bold text-gold-400">
          <a href="#hero" className="nav-link hover:text-white transition">Home</a>
          <a href="#about" className="nav-link hover:text-white transition">About</a>
          <a href="#reach" className="nav-link hover:text-white transition">Where We Work</a>
          <a href="#timeline" className="nav-link hover:text-white transition">Timeline</a>
          <a href="#impact" className="nav-link hover:text-white transition">Journey & Impact</a>
          <a href="gallery.html" className="nav-link hover:text-white transition">Gallery</a>
          <a href="#wings" className="nav-link hover:text-white transition">Wings</a>
          <a href="#team" className="nav-link hover:text-white transition">Team</a>
          <a href="#nalam" className="nav-link hover:text-white transition">NALAM</a>
          <a href="#contact" className="nav-link hover:text-white transition">Contact</a>
        </nav>

        {/* Right: Donate Button */}
        <div className="hidden lg:flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenDonation}
            className="px-4 py-2.5 rounded-full bg-forest-800 hover:bg-forest-700 text-gold-400 text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition transform active:scale-95 flex items-center gap-2 border-2 border-gold-500 cursor-pointer"
          >
            <i className="fas fa-heart text-rose-500 text-xs"></i> <span>Donate Now</span>
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden p-2 rounded-xl text-gold-400 hover:bg-forest-800 transition"
          aria-label="Toggle Navigation Menu"
        >
          <i className={`fas ${isMobileMenuOpen ? 'fa-times' : 'fa-bars'} text-xl`}></i>
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-forest-800 bg-[#133024] px-6 pt-4 pb-6 space-y-3 shadow-xl">
          <a href="#hero" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Home</a>
          <a href="#about" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">About Us</a>
          <a href="#reach" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Where We Work</a>
          <a href="#timeline" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Timeline</a>
          <a href="#impact" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Journey & Impact</a>
          <a href="gallery.html" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Gallery</a>
          <a href="#wings" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Our Wings</a>
          <a href="#team" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Our Team</a>
          <a href="#nalam" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">NALAM Fest</a>
          <a href="#contact" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800">Contact Us</a>
          <div className="pt-3">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenDonation();
              }}
              className="w-full py-3 rounded-full bg-forest-800 hover:bg-forest-700 text-gold-400 font-bold text-center flex items-center justify-center gap-2 shadow-md uppercase text-xs tracking-wider border border-gold-500"
            >
              <i className="fas fa-heart text-rose-500"></i> Donate Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

