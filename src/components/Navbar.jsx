import React, { useState, useEffect, useRef } from 'react';
import { DEFAULT_SECTIONS, fetchCollection } from '../data/store';

export default function Navbar({ onOpenDonation, sections: propSections, activePage }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState(() => {
    if (activePage) return activePage;
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    const path = typeof window !== 'undefined' ? window.location.pathname : '';
    if (hash === '#timeline' || path.includes('timeline')) return 'timeline';
    if (hash === '#nalam-projects' || path.includes('nalam-projects')) return 'nalam';
    return 'hero';
  });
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

  const navLinks = visibleNavSections.map((s) => {
    const rawHref = s.href === 'gallery.html' ? 'projects.html' : (s.href || `#${s.id}`);
    const rawLabel = s.navLabel || s.name || '';
    const isLegacyGallery = s.id === 'gallery' && /^(gallery|impact gallery)$/i.test(rawLabel.trim());
    return {
      href: rawHref,
      label: isLegacyGallery ? 'Our Projects' : rawLabel,
      id: s.id,
      isExternal: s.isExternal || (rawHref && !rawHref.startsWith('#'))
    };
  });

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

      // Skip ScrollSpy when an explicit standalone page is active (e.g. Timeline, All NALAM Projects)
      if (activePage) {
        setActiveSection((prev) => (prev !== activePage ? activePage : prev));
        ticking = false;
        return;
      }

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
  }, [visibleNavSections, activePage]);

  return (
    <header
      id="navbar"
      className={`fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none transition-all duration-300 ${
        isScrolled ? 'is-scrolled' : ''
      }`}
    >
      <div className="floating-nav-pill pointer-events-auto relative max-w-[1400px] w-full mx-auto px-4 sm:px-6 h-14 sm:h-16 rounded-full flex items-center justify-between gap-2 lg:gap-4 overflow-hidden">
        {/* Scroll Progress Bar tucked along bottom of pill */}
        <div
          id="scrollProgressBar"
          ref={progressRef}
          style={{ transform: 'scaleX(0)' }}
        />

        {/* Left: Brand Logo */}
        <div className="flex items-center shrink-0">
          <a href="#hero" className="flex items-center gap-2 lg:gap-2.5 group">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white p-1 flex items-center justify-center border border-cream-300 group-hover:border-forest-600 transition duration-300 shrink-0 shadow-xs">
              <img src="/images/logo.png" alt="Sezhiyam Foundation Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-base lg:text-[15px] xl:text-lg font-bold font-serif text-[#133024] tracking-tight block leading-none">
                SEZHIYAM
              </span>
              <span className="text-[8px] xl:text-[8.5px] font-bold tracking-[0.2em] text-gold-600 uppercase block mt-0.5">
                Foundation
              </span>
            </div>
          </a>
        </div>

        {/* Center: Navigation Links */}
        <nav className="hidden lg:flex items-center justify-center flex-1 mx-1 xl:mx-3 min-w-0">
          <div className="flex items-center gap-1 xl:gap-1.5 2xl:gap-2 font-bold shrink-0">
            {navLinks.map((link) => {
              const targetId = link.href && link.href.startsWith('#') ? link.href.substring(1) : link.id;
              const isActive = activeSection === link.id || activeSection === targetId;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  className={`nav-link transition ${isActive ? 'active' : ''}`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
        </nav>

        {/* Right: Donate Now CTA */}
        <div className="hidden lg:flex items-center shrink-0">
          <button
            type="button"
            id="desktopDonateBtn"
            onClick={onOpenDonation}
            className="px-5 py-2.5 rounded-full bg-[#133024] hover:bg-[#1B4332] text-gold-300 text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition transform active:scale-95 flex items-center gap-2 border border-[#133024] cursor-pointer whitespace-nowrap"
          >
            <i className="fas fa-heart text-rose-400 text-xs"></i> <span>Donate Now</span>
          </button>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          id="mobileMenuBtn"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden w-10 h-10 rounded-full text-[#133024] hover:bg-forest-50 transition focus:outline-none flex items-center justify-center cursor-pointer"
          aria-label="Toggle Navigation Menu"
        >
          <i className={`fas ${isMobileMenuOpen ? 'fa-times' : 'fa-bars'} text-lg`} id="menuIcon"></i>
        </button>
      </div>

      {/* Mobile Floating Drawer Card */}
      {isMobileMenuOpen && (
        <div
          id="mobileDrawer"
          className="pointer-events-auto lg:hidden w-60 max-w-[75vw] ml-auto mr-0 mt-2 rounded-3xl border border-cream-300 px-3.5 pt-3 pb-3.5 space-y-1 shadow-2xl max-h-[calc(100vh-5.5rem)] overflow-y-auto"
        >
          {navLinks.map((link) => {
            const targetId = link.href && link.href.startsWith('#') ? link.href.substring(1) : link.id;
            const isActive = activeSection === link.id || activeSection === targetId;
            return (
              <a
                key={link.id}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`block py-2.5 text-sm font-bold transition ${isActive ? 'active' : ''}`}
              >
                {link.label}
              </a>
            );
          })}
          <div className="pt-3">
            <button
              type="button"
              id="mobileDonateBtn"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenDonation();
              }}
              className="w-full py-3 rounded-full bg-[#133024] hover:bg-[#1B4332] text-gold-300 font-bold text-center flex items-center justify-center gap-2 shadow-md uppercase text-xs tracking-wider cursor-pointer"
            >
              <i className="fas fa-heart text-rose-400"></i> Donate Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
