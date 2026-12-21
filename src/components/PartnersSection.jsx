import React, { useEffect, useRef, useState } from 'react';

export default function PartnersSection({ partners = [] }) {
  const containerRef = useRef(null);
  const measureRef = useRef(null);
  const [shouldScroll, setShouldScroll] = useState(false);

  const validPartners = Array.isArray(partners)
    ? partners.filter((p) => p && (p.logo || p.name))
    : [];

  useEffect(() => {
    if (validPartners.length === 0) {
      setShouldScroll(false);
      return;
    }

    const checkFit = () => {
      const container = containerRef.current;
      const measureEl = measureRef.current;
      if (!container || !measureEl) return;
      const containerWidth = container.clientWidth;
      const contentWidth = measureEl.scrollWidth;
      setShouldScroll(contentWidth > containerWidth + 2);
    };

    const raf = requestAnimationFrame(checkFit);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(checkFit);
      if (containerRef.current) ro.observe(containerRef.current);
      if (measureRef.current) ro.observe(measureRef.current);
    }
    window.addEventListener('resize', checkFit);

    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', checkFit);
    };
  }, [validPartners.length, partners]);

  if (validPartners.length === 0) return null;

  const durationSec = Math.max(16, validPartners.length * 4);

  const renderPartnerCard = (partner, key, isClone = false) => {
    const inner = (
      <div
        className="h-20 sm:h-24 min-w-[150px] sm:min-w-[175px] px-5 sm:px-6 bg-white rounded-2xl border border-cream-300/90 shadow-xs hover:shadow-md hover:border-gold-400/60 transition flex items-center justify-center shrink-0"
        title={partner.name || 'Partner'}
      >
        {partner.logo ? (
          <img
            src={partner.logo}
            alt={isClone ? '' : (partner.name || 'Partner logo')}
            className="max-h-12 sm:max-h-14 max-w-[140px] w-auto object-contain"
            loading="lazy"
            onLoad={() => {
              const container = containerRef.current;
              const measureEl = measureRef.current;
              if (container && measureEl) {
                setShouldScroll(measureEl.scrollWidth > container.clientWidth + 2);
              }
            }}
          />
        ) : (
          <span className="text-sm font-serif font-bold text-forest-900 whitespace-nowrap">
            {partner.name}
          </span>
        )}
      </div>
    );

    if (partner.website) {
      return (
        <a
          key={key}
          href={partner.website}
          target="_blank"
          rel="noopener noreferrer"
          aria-hidden={isClone || undefined}
          tabIndex={isClone ? -1 : undefined}
          className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded-2xl"
        >
          {inner}
        </a>
      );
    }

    return (
      <div key={key} aria-hidden={isClone || undefined} className="shrink-0">
        {inner}
      </div>
    );
  };

  return (
    <section
      key="partners"
      id="partners"
      aria-label="Our Partners"
      className="py-12 sm:py-16 bg-[#FAF8F5] border-b border-cream-300/80 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full bg-forest-50 text-forest-800 border border-forest-200">
            <i className="fas fa-handshake text-gold-600"></i>
            <span>Our Partners</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif text-forest-950 tracking-tight">
            Collaborating for Greater Impact
          </h2>
        </div>

        {/* Viewport container used to decide whether logos fit still or scroll LTR */}
        <div ref={containerRef} className="relative w-full overflow-hidden">
          {/* Hidden single-row measurement track (always reflects exact natural width) */}
          <div
            ref={measureRef}
            aria-hidden="true"
            className="invisible pointer-events-none absolute top-0 left-0 inline-flex items-center gap-5 sm:gap-7 w-max"
          >
            {validPartners.map((p, idx) => renderPartnerCard(p, `measure-${idx}`, true))}
          </div>

          {shouldScroll ? (
            <>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 bg-gradient-to-r from-[#FAF8F5] to-transparent z-10" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 bg-gradient-to-l from-[#FAF8F5] to-transparent z-10" />
              <div
                className="partners-marquee-track flex w-max items-center"
                style={{ '--partners-duration': `${durationSec}s` }}
              >
                <div className="flex items-center gap-5 sm:gap-7 pr-5 sm:pr-7 shrink-0">
                  {validPartners.map((p, idx) => renderPartnerCard(p, `p1-${idx}`, false))}
                </div>
                <div className="flex items-center gap-5 sm:gap-7 pr-5 sm:pr-7 shrink-0" aria-hidden="true">
                  {validPartners.map((p, idx) => renderPartnerCard(p, `p2-${idx}`, true))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center gap-5 sm:gap-7 py-1">
              {validPartners.map((p, idx) => renderPartnerCard(p, `static-${idx}`, false))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
