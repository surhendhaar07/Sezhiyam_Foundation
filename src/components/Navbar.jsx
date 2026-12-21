import React, { useState, useEffect, useRef } from 'react';
import { DEFAULT_SECTIONS, fetchCollection } from '../data/store';

export default function Navbar({ onOpenDonation, sections: propSections }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [localSections, setLocalSections] = useState(() => {
    if (propSections && propSections.length > 0) return propSections;
    try {
      const saved = localStorage.getItem('sezhiyam_admin_site_sections');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_SECTIONS;
  });
  const progressRef = useRef(null);

  // Sync with propSections if provided, otherwise fetch and listen for storage updates
  useEffect(() => {
    if (propSections && propSections.length > 0) {
      setLocalSections(propSections);
    }
  }, [propSections]);

  useEffect(() => {
    if (propSections && propSections.length > 0) return;

    const loadSections = async () => {
      const data = await fetchCollection('site_sections', DEFAULT_SECTIONS);
      if (data && Array.isArray(data) && data.length > 0) {
        setLocalSections(data);
      }
    };
    loadSections();

    const handleStorage = () => {
      loadSections();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [propSections]);

  const effectiveSections = (propSections && propSections.length > 0) ? propSections : localSections;
  const visibleNavSections = effectiveSections.filter(
    (s) => s.visible !== false && s.showInNav === true
  );

  const navLinks = visibleNavSections.map((s) => ({
    href: s.href || `#${s.id}`,
    label: s.navLabel || s.name,
    id: s.id,
    isExternal: s.isExternal || (s.href && !s.href.startsWith('#'))
  }));

  // High-performance scroll tracking: GPU-accelerated requestAnimationFrame with direct DOM transform
  useEffect(() => {
    let ticking = false;

    const updateScrollMetrics = () => {
      const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const ratio = height > 0 ? Math.min(Math.max(winScroll / height, 0), 1) : 0;

      // Update progress bar scale directly on GPU thread (zero reflow, instantaneous tracking)
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }

      // Update scrolled state only when changed
      const scrolled = winScroll > 30;
      setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));

      // ScrollSpy logic matching currently visible on-page section targets
      const spyTargets = visibleNavSections
        .map((s) => (s.href && s.href.startsWith('#') ? s.href.substring(1) : s.id))
        .filter(Boolean);

      for (let i = spyTargets.length - 1; i >= 0; i--) {
        const el = document.getElementById(spyTargets[i]);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) {
            setActiveSection((prev) => (prev !== spyTargets[i] ? spyTargets[i] : prev));
            break;
          }
        }
      }

      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollMetrics);
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateScrollMetrics();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [visibleNavSections]);

  return (
    <header
      id="navbar"
      className={`sticky top-0 z-40 transition-all duration-300 shadow-md ${
        isScrolled ? 'is-scrolled' : ''
      }`}
      style={{ backgroundColor: '#133024' }}
    >
      {/* Scroll Progress Bar (Instant GPU scaleX without CSS transition delay) */}
      <div
        id="scrollProgressBar"
        ref={progressRef}
        style={{ transform: 'scaleX(0)' }}
      />

      <div className="max-w-[1500px] w-full mx-auto px-3 sm:px-5 lg:px-6 xl:px-8 h-16 sm:h-[68px] flex items-center justify-between gap-2 lg:gap-3 xl:gap-4">
        {/* Left: Brand Logo */}
        <div className="flex items-center shrink-0">
          <a href="#hero" className="flex items-center gap-2 lg:gap-2.5 group">
            <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-9 lg:h-9 xl:w-10 xl:h-10 2xl:w-11 2xl:h-11 rounded-xl bg-forest-50 p-1 flex items-center justify-center border border-forest-200 group-hover:border-forest-600 transition duration-300 shrink-0 shadow-sm">
              <img src="/images/logo.png" alt="Sezhiyam Foundation Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-base lg:text-[15px] xl:text-lg 2xl:text-xl font-bold font-serif text-white tracking-tight block leading-none">
                SEZHIYAM
              </span>
              <span className="text-[8px] lg:text-[7.5px] xl:text-[8.5px] 2xl:text-[9.5px] font-bold tracking-[0.2em] text-gold-400 uppercase block mt-0.5">
                Foundation
              </span>
            </div>
          </a>
        </div>

        {/* Center: Navigation Links */}
        <nav className="hidden lg:flex items-center justify-center flex-1 mx-1 xl:mx-3 2xl:mx-5 min-w-0">
          <div className="flex items-center gap-0.5 xl:gap-1.5 2xl:gap-3 font-bold uppercase text-gold-400 shrink-0 text-xs xl:text-[13px]">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                className={`nav-link transition ${
                  activeSection === link.id ? 'text-white' : 'text-gold-400 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>

        {/* Right: Donate Now CTA */}
        <div className="hidden lg:flex items-center shrink-0">
          <button
            type="button"
            id="desktopDonateBtn"
            onClick={onOpenDonation}
            className="px-3.5 xl:px-4.5 2xl:px-5 py-2 xl:py-2.2 2xl:py-2.5 rounded-full bg-forest-800 hover:bg-forest-700 text-gold-400 text-[11px] xl:text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition transform active:scale-95 flex items-center gap-1.5 xl:gap-2 border-2 border-gold-500 cursor-pointer whitespace-nowrap"
          >
            <i className="fas fa-heart text-rose-500 text-xs"></i> <span>Donate Now</span>
          </button>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          id="mobileMenuBtn"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden p-2.5 rounded-xl text-gold-400 hover:bg-forest-800 transition focus:outline-none"
          aria-label="Toggle Navigation Menu"
        >
          <i className={`fas ${isMobileMenuOpen ? 'fa-times' : 'fa-bars'} text-xl`} id="menuIcon"></i>
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div
          id="mobileDrawer"
          className="lg:hidden border-t border-forest-800 bg-[#133024]/98 backdrop-blur-lg px-6 pt-4 pb-6 space-y-3 shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto"
        >
          {navLinks.map((link) => (
            <a
              key={link.id}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="block py-2 text-gold-400 font-bold hover:text-white border-b border-forest-800"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-4">
            <button
              type="button"
              id="mobileDonateBtn"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenDonation();
              }}
              className="w-full py-3 rounded-full bg-forest-800 hover:bg-forest-700 text-gold-400 font-bold text-center flex items-center justify-center gap-2 shadow-md uppercase text-xs tracking-wider border border-gold-500 cursor-pointer"
            >
              <i className="fas fa-heart text-rose-500"></i> Donate Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
