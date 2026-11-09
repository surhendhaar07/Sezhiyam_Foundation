import React from 'react';

export default function Footer({ onNavigateAdmin, onOpenDonation }) {
  return (
    <footer className="bg-forest-dark text-cream mt-auto">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-12 py-16 md:py-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="relative h-14 w-14 rounded-full overflow-hidden bg-cream flex items-center justify-center p-1.5 shadow-sm">
                <img
                  alt="SEZHIYAM FOUNDATION"
                  className="object-contain w-full h-full"
                  src="/images/logo.png"
                />
              </span>
              <div>
                <p className="font-serif font-bold text-2xl leading-none">sezhiyam</p>
                <p className="text-[10px] font-semibold text-gold tracking-[0.3em] uppercase mt-1">
                  Foundation
                </p>
              </div>
            </div>
            <p className="mt-6 text-cream/70 leading-relaxed max-w-sm text-sm">
              Sezhiyam Foundation is a community-driven organization committed to creating meaningful social change through compassion, education, healthcare, livelihood development, and community empowerment. We believe every individual deserves dignity, opportunity, and a chance to build a better future.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
              <a
                href="https://www.instagram.com/sezhiyam_foundation"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs uppercase tracking-widest text-cream/60 hover:text-gold transition-colors font-semibold"
              >
                Instagram
              </a>
              <a
                href="https://www.linkedin.com/in/sezhiyam-foundation-1bb672337"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs uppercase tracking-widest text-cream/60 hover:text-gold transition-colors font-semibold"
              >
                LinkedIn
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-3 lg:col-start-7">
            <h3 className="font-serif text-lg text-gold mb-5">Quick Links</h3>
            <ul className="space-y-3">
              <li>
                <a className="text-sm text-cream/70 hover:text-gold transition-colors" href="#hero">
                  Home
                </a>
              </li>
              <li>
                <a className="text-sm text-cream/70 hover:text-gold transition-colors" href="#about">
                  About Us
                </a>
              </li>
              <li>
                <a className="text-sm text-cream/70 hover:text-gold transition-colors" href="#projects">
                  Projects
                </a>
              </li>
              <li>
                <a className="text-sm text-cream/70 hover:text-gold transition-colors" href="#nalam">
                  NALAM
                </a>
              </li>
              <li>
                <a className="text-sm text-cream/70 hover:text-gold transition-colors" href="#wings">
                  Specialised Wings
                </a>
              </li>
              <li>
                <a className="text-sm text-cream/70 hover:text-gold transition-colors" href="#contact">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Get in Touch */}
          <div className="lg:col-span-3 lg:col-start-10">
            <h3 className="font-serif text-lg text-gold mb-5">Get in Touch</h3>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3 text-cream/70">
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
                  className="h-4 w-4 mt-1 shrink-0 text-gold"
                >
                  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>No.6, Jothi Nagar, 9th Street, West Tambaram, Chennai-600 045</span>
              </li>
              <li className="flex items-start gap-3">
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
                  className="h-4 w-4 mt-0.5 shrink-0 text-gold"
                >
                  <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"></path>
                </svg>
                <a href="tel:+916382560775" className="text-cream/70 hover:text-gold transition-colors">
                  +91 63825 60775
                </a>
              </li>
              <li className="flex items-start gap-3">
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
                  className="h-4 w-4 mt-0.5 shrink-0 text-gold"
                >
                  <path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"></path>
                  <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                </svg>
                <a
                  href="mailto:sezhiyamfoundation@gmail.com"
                  className="text-cream/70 hover:text-gold transition-colors break-all"
                >
                  sezhiyamfoundation@gmail.com
                </a>
              </li>
            </ul>

            <button
              onClick={onOpenDonation}
              className="mt-6 inline-flex items-center gap-2 px-5 py-3 bg-gold text-forest-dark text-xs uppercase tracking-widest font-semibold rounded-full hover:bg-cream transition-colors cursor-pointer"
            >
              Donate Now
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
                className="h-3.5 w-3.5"
              >
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Sub Footer */}
      <div className="border-t border-cream/10">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream/50">
          <p>© {new Date().getFullYear()} SEZHIYAM FOUNDATION. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a className="hover:text-gold transition-colors" href="#hero">
              Privacy Policy
            </a>
            <a className="hover:text-gold transition-colors" href="#hero">
              Terms & 80G Tax Exemption
            </a>
            <span className="text-cream/20">·</span>
            <button
              onClick={onNavigateAdmin}
              className="text-cream/35 hover:text-gold transition-colors cursor-pointer"
              title="Staff Portal"
            >
              Staff Login
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
