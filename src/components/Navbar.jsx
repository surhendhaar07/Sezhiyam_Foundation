import React, { useState } from 'react';

export default function Navbar({ onOpenDonation, currentPage = 'home' }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-[9999] w-full transition-all duration-300 bg-cream shadow-sm">
      {/* Top Value Banner */}
      <div className="hidden md:block bg-forest text-cream/90 text-xs">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12 py-2 text-center">
          <p className="tracking-[0.2em] uppercase font-semibold">Compassion · Integrity · Respect</p>
        </div>
      </div>

      {/* Main Nav Bar */}
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-12">
        <div className="flex h-20 items-center justify-between gap-6">
          {/* Brand Logo & Wordmark */}
          <a className="flex items-center gap-3 shrink-0 min-w-0" href="#hero">
            <span className="relative h-12 w-12 shrink-0 rounded-full overflow-hidden bg-white ring-1 ring-forest/10 flex items-center justify-center p-1">
              <img
                alt="SEZHIYAM FOUNDATION"
                className="object-contain w-full h-full"
                src="/images/logo.png"
              />
            </span>
            <span className="font-serif font-bold text-forest text-lg sm:text-2xl leading-tight">
              sezhiyam
              <span className="block text-[10px] sm:text-[12px] font-sans font-semibold text-gold tracking-[0.25em] uppercase mt-0.5">
                Foundation
              </span>
            </span>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-8">
            <a
              className="relative text-sm font-semibold transition-colors text-charcoal-muted hover:text-forest"
              href="#hero"
            >
              Home
            </a>
            <a
              className="relative text-sm font-semibold transition-colors text-charcoal-muted hover:text-forest"
              href="#about"
            >
              About
            </a>
            <a
              className="relative text-sm font-semibold transition-colors text-charcoal-muted hover:text-forest"
              href="#projects"
            >
              Projects
            </a>
            <a
              className="relative text-sm font-semibold transition-colors text-charcoal-muted hover:text-forest"
              href="#nalam"
            >
              NALAM
            </a>
            <a
              className="relative text-sm font-semibold transition-colors text-charcoal-muted hover:text-forest"
              href="#wings"
            >
              Wings
            </a>
            <a
              className="relative text-sm font-semibold transition-colors text-charcoal-muted hover:text-forest"
              href="#team"
            >
              Team
            </a>
            <a
              className="relative text-sm font-semibold transition-colors text-charcoal-muted hover:text-forest"
              href="#contact"
            >
              Contact
            </a>
          </nav>

          {/* Action / Donate Button */}
          <div className="hidden lg:flex items-center gap-3">
            <button
              onClick={onOpenDonation}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gold text-forest-dark text-sm font-bold rounded-full hover:bg-gold-dark hover:text-cream transition-colors shadow-sm cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"></path>
              </svg>
              Donate Now
            </button>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden grid place-items-center h-10 w-10 shrink-0 rounded-lg text-forest hover:bg-forest-soft cursor-pointer transition-colors"
            aria-label="Toggle menu"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
            >
              {isMobileMenuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </>
              ) : (
                <>
                  <line x1="4" y1="6" x2="20" y2="6"></line>
                  <line x1="4" y1="12" x2="20" y2="12"></line>
                  <line x1="4" y1="18" x2="20" y2="18"></line>
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-forest/10 bg-cream px-6 py-6 space-y-4 shadow-xl">
          <nav className="flex flex-col space-y-3 font-semibold text-charcoal">
            <a
              href="#hero"
              onClick={() => setIsMobileMenuOpen(false)}
              className="py-1 hover:text-forest"
            >
              Home
            </a>
            <a
              href="#about"
              onClick={() => setIsMobileMenuOpen(false)}
              className="py-1 hover:text-forest"
            >
              About
            </a>
            <a
              href="#projects"
              onClick={() => setIsMobileMenuOpen(false)}
              className="py-1 hover:text-forest"
            >
              Projects
            </a>
            <a
              href="#nalam"
              onClick={() => setIsMobileMenuOpen(false)}
              className="py-1 hover:text-forest"
            >
              NALAM
            </a>
            <a
              href="#wings"
              onClick={() => setIsMobileMenuOpen(false)}
              className="py-1 hover:text-forest"
            >
              Wings
            </a>
            <a
              href="#team"
              onClick={() => setIsMobileMenuOpen(false)}
              className="py-1 hover:text-forest"
            >
              Team
            </a>
            <a
              href="#contact"
              onClick={() => setIsMobileMenuOpen(false)}
              className="py-1 hover:text-forest"
            >
              Contact
            </a>
          </nav>
          <div className="pt-2">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenDonation();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gold text-forest-dark text-sm font-bold rounded-full hover:bg-gold-dark hover:text-cream shadow-md cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"></path>
              </svg>
              Donate Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
