import React, { useState, useEffect } from 'react';
import { DEFAULT_SECTIONS, fetchCollection } from '../data/store';

export default function Footer({ onNavigateAdmin, onOpenDonation, sections: propSections }) {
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

  useEffect(() => {
    if (propSections && propSections.length > 0) {
      setLocalSections(propSections);
      return;
    }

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
  const quickNavLinks = effectiveSections
    .filter((s) => s.visible !== false && s.showInNav === true)
    .map((s) => {
      const rawHref = s.href === 'gallery.html' ? 'projects.html' : (s.href || `#${s.id}`);
      const rawLabel = s.navLabel || s.name || '';
      const isLegacyGallery = s.id === 'gallery' && /^(gallery|impact gallery)$/i.test(rawLabel.trim());
      return {
        id: s.id,
        href: rawHref,
        label: isLegacyGallery ? 'Our Projects' : rawLabel,
      };
    });

  return (
    <footer className="bg-[#133024] text-cream-200 border-t border-forest-800 pt-8 pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Col 1: Brand & Mission */}
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-white/80 p-1 flex items-center justify-center shadow">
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
          </div>

          {/* Col 2: Quick Navigation (synced with Navbar & Admin Sections & Layout) */}
          <div className="md:col-span-3">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2.5 border-b border-forest-800 pb-1.5">Quick Navigation</h4>
            <ul className="space-y-1.5 text-xs text-cream-300">
              {quickNavLinks.map((link) => (
                <li key={link.id}>
                  <a href={link.href} className="hover:text-gold-400 transition">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Contact Info */}
          <div className="md:col-span-4">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2.5 border-b border-forest-800 pb-1.5">Contact Info</h4>
            <ul className="space-y-2 text-xs text-cream-300">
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
            <div className="flex items-center gap-2.5 pt-2.5">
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
        </div>

        {/* Discreet Hidden Admin Link In Copyright Text */}
        <div className="border-t border-forest-900/80 pt-4 flex flex-col sm:flex-row justify-between items-center text-xs text-cream-400/80 gap-2">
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
