import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationModal from '../components/DonationModal';
import VolunteerModal from '../components/VolunteerModal';
import LightboxModal from '../components/LightboxModal';
import ProjectDetailModal from '../components/ProjectDetailModal';
import BackToTop from '../components/BackToTop';
import {
  DEFAULT_NALAM,
  DEFAULT_SECTIONS,
  fetchCollection,
  parseProjectDate
} from '../data/store';

function NalamCardSlideshow({ photos = [], cover = '', useCoverOnly = false, title = 'NALAM Event' }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const validPhotos = (Array.isArray(photos) ? photos : []).filter(Boolean);
  const displayPhotos = useCoverOnly
    ? [cover || validPhotos[0]].filter(Boolean)
    : (validPhotos.length > 0 ? validPhotos : [cover].filter(Boolean));

  useEffect(() => {
    setPhotoIndex(0);
  }, [displayPhotos.length, useCoverOnly, cover]);

  useEffect(() => {
    if (useCoverOnly || displayPhotos.length <= 1) return;
    const timer = setInterval(() => {
      setPhotoIndex((prev) => (prev + 1) % displayPhotos.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [useCoverOnly, displayPhotos.length]);

  if (displayPhotos.length === 0) return null;

  const activeSlideIdx = photoIndex % displayPhotos.length;
  const handlePrev = (e) => {
    e.stopPropagation();
    setPhotoIndex((prev) => (prev - 1 + displayPhotos.length) % displayPhotos.length);
  };
  const handleNext = (e) => {
    e.stopPropagation();
    setPhotoIndex((prev) => (prev + 1) % displayPhotos.length);
  };

  return (
    <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-forest-950/60 border border-forest-600/30 shadow-inner group/slide">
      <div
        className="flex w-full h-full transition-transform duration-700 ease-in-out will-change-transform"
        style={{ transform: `translate3d(-${activeSlideIdx * 100}%, 0, 0)` }}
      >
        {displayPhotos.map((src, i) => (
          <img
            key={`${src}-${i}`}
            src={src}
            alt={`${title} photo ${i + 1}`}
            className="w-full h-full shrink-0 object-cover object-center"
            loading="eager"
            decoding="async"
          />
        ))}
      </div>
      {!useCoverOnly && displayPhotos.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous photo"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer"
          >
            <i className="fas fa-chevron-left text-xs"></i>
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next photo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer"
          >
            <i className="fas fa-chevron-right text-xs"></i>
          </button>
          <div
            className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-xs z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {displayPhotos.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoIndex(dotIdx);
                }}
                aria-label={`Show image ${dotIdx + 1} of ${displayPhotos.length}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  dotIdx === activeSlideIdx ? 'w-3.5 bg-amber-400' : 'w-1.5 bg-white/55 hover:bg-white'
                }`}
              />
            ))}
          </div>
          <div className="absolute bottom-2.5 right-3 bg-black/60 backdrop-blur-xs text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full z-10">
            {photoIndex + 1} / {displayPhotos.length}
          </div>
        </>
      )}
    </div>
  );
}

export default function NalamProjects({ onNavigateHome, onNavigateAdmin }) {
  const [nalamList, setNalamList] = useState(() => {
    try {
      const saved = localStorage.getItem('sezhiyam_admin_nalam');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return DEFAULT_NALAM;
  });

  const [siteSections, setSiteSections] = useState(() => {
    try {
      const saved = localStorage.getItem('sezhiyam_admin_site_sections');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_SECTIONS;
  });

  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [isVolunteerOpen, setIsVolunteerOpen] = useState(false);
  const [selectedProjectDetail, setSelectedProjectDetail] = useState(null);
  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    items: [],
    currentIndex: 0
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });

    const loadData = async () => {
      try {
        const [nalam, sections] = await Promise.all([
          fetchCollection('nalam', DEFAULT_NALAM),
          fetchCollection('site_sections', DEFAULT_SECTIONS)
        ]);
        if (Array.isArray(nalam)) setNalamList(nalam);
        if (Array.isArray(sections) && sections.length > 0) setSiteSections(sections);
      } catch (e) {}
    };

    loadData();

    const handleStorage = () => {
      loadData();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Sort chronologically from starting (oldest) to latest (newest)
  const chronologicalNalam = [...nalamList]
    .map((item, idx) => ({ item, idx, time: parseProjectDate(item.date) }))
    .sort((a, b) => {
      if (a.time && b.time && a.time !== b.time) return a.time - b.time;
      return a.idx - b.idx;
    })
    .map(({ item }) => item);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-forest-950 font-sans">
      <Navbar
        sections={siteSections}
        activePage="nalam"
        onOpenDonation={() => setIsDonationOpen(true)}
        onOpenVolunteer={() => setIsVolunteerOpen(true)}
        onNavigateAdmin={onNavigateAdmin}
      />

      <main className="flex-grow">
        {/* Hero Header */}
        <section className="relative pt-24 pb-8 sm:pt-28 sm:pb-10 bg-[#1B4332] text-white border-b border-emerald-900/50 overflow-hidden">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[700px] h-[320px] bg-gradient-to-b from-gold-400/15 via-emerald-500/10 to-transparent rounded-full blur-3xl pointer-events-none"></div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3 relative z-10">
            <div className="flex items-center justify-center">
              <span className="ngo-badge-gold">
                <i className="fas fa-hand-holding-heart text-xs"></i> All NALAM Editions ({chronologicalNalam.length})
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold font-serif text-white tracking-tight">
              NALAM — Community Welfare Initiatives
            </h1>

            <p className="text-cream-200 text-sm sm:text-base max-w-2xl mx-auto font-serif italic">
              Complete journey of our flagship NALAM welfare drives from the very first edition to the latest.
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-2 text-xs font-bold text-forest-950 hover:bg-gold-300 uppercase tracking-wider bg-gold-400 px-5 py-2.5 rounded-full shadow-sm transition cursor-pointer"
              >
                <i className="fas fa-arrow-left"></i> Back to Homepage
              </button>
            </div>
          </div>
        </section>

        {/* All NALAM Projects Grid (Starting -> Latest) */}
        <section className="py-8 sm:py-12 bg-[#133024] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
              <p className="text-xs sm:text-sm font-semibold text-emerald-200/90 uppercase tracking-wider flex items-center gap-2">
                <i className="fas fa-arrow-right-long text-gold-400"></i>
                Showing from earliest edition to latest
              </p>
              <span className="text-xs font-bold text-gold-300 bg-forest-900/70 border border-gold-400/30 px-3 py-1 rounded-full">
                {chronologicalNalam.length} {chronologicalNalam.length === 1 ? 'Project' : 'Projects'}
              </span>
            </div>

            <div className="grid lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
              {chronologicalNalam.map((edition, idx) => {
                const badge = edition.badge || `NALAM ${idx + 1}.0`;
                const locationText = edition.location || `${edition.city || ''}${edition.district ? (edition.city ? ', ' : '') + edition.district : ''}`;
                const photosList = Array.isArray(edition.photos) && edition.photos.length > 0
                  ? edition.photos
                  : (edition.img ? [edition.img] : []);
                const rawReach = edition.beneficiaries || edition.screenings || '—';
                const reachFormatted = rawReach === '—' || String(rawReach).toLowerCase().includes('beneficiar')
                  ? rawReach
                  : `${rawReach} Beneficiaries`;

                const nalamProject = {
                  ...edition,
                  fullTitle: edition.fullTitle || edition.title,
                  title: edition.title,
                  category: edition.category || 'Flagship Community Welfare',
                  location: locationText,
                  cover: edition.img || edition.cover,
                  photos: photosList,
                  beneficiaries: reachFormatted,
                  duration: edition.duration || '1 day',
                  date: edition.date || '—'
                };

                const shortDesc = (edition.desc || '').split(/\n\s*\n/)[0];

                return (
                  <div
                    key={edition.id || `${edition.title}-${idx}`}
                    className="forest-cinema-card p-6 sm:p-7 rounded-3xl space-y-4 flex flex-col justify-between group cursor-pointer transition hover:border-gold-400/80 hover:shadow-2xl"
                    onClick={() => setSelectedProjectDetail(nalamProject)}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ngo-badge-white">{badge}</span>
                        {edition.status && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200 bg-emerald-900/60 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                            {edition.status}
                          </span>
                        )}
                      </div>

                      <h2 className="text-2xl sm:text-3xl font-bold font-serif text-white group-hover:text-gold-200 transition-colors">
                        {edition.title}
                      </h2>

                      <div className="grid grid-cols-3 items-center gap-2 text-[11px] sm:text-xs pt-0.5">
                        <div className="text-left flex items-center gap-1.5 min-w-0">
                          <i className="fas fa-location-dot text-[#D4AF37] shrink-0 text-[10px]"></i>
                          <span className="font-bold text-[#D4AF37] shrink-0">Location:</span>
                          <span className="text-cream-100 font-medium truncate" title={locationText}>
                            {locationText || 'Tamil Nadu'}
                          </span>
                        </div>
                        <div className="text-center flex items-center justify-center gap-1.5 min-w-0">
                          <i className="fas fa-calendar text-[#D4AF37] shrink-0 text-[10px]"></i>
                          <span className="font-bold text-[#D4AF37] shrink-0">Date:</span>
                          <span className="text-cream-100 font-medium whitespace-nowrap">
                            {edition.date || '—'}
                          </span>
                        </div>
                        <div className="text-right flex items-center justify-end gap-1.5 min-w-0">
                          <i className="fas fa-users text-[#D4AF37] shrink-0 text-[10px]"></i>
                          <span className="font-bold text-[#D4AF37] shrink-0">Reach:</span>
                          <span className="text-cream-100 font-medium whitespace-nowrap">
                            {reachFormatted}
                          </span>
                        </div>
                      </div>
                    </div>

                    <NalamCardSlideshow
                      photos={photosList}
                      cover={edition.cover || edition.img}
                      useCoverOnly={Boolean(edition.useCoverOnly)}
                      title={edition.title}
                    />

                    {shortDesc && (
                      <p className="text-cream-200/85 text-xs sm:text-sm leading-relaxed line-clamp-3">
                        {shortDesc}
                      </p>
                    )}

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProjectDetail(nalamProject);
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition active:scale-98 cursor-pointer"
                      >
                        <i className="fas fa-file-invoice text-sm"></i>
                        <span>View Project Details & Financial Transparency &rarr;</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer
        sections={siteSections}
        onOpenDonation={() => setIsDonationOpen(true)}
        onOpenVolunteer={() => setIsVolunteerOpen(true)}
        onNavigateAdmin={onNavigateAdmin}
      />

      <DonationModal isOpen={isDonationOpen} onClose={() => setIsDonationOpen(false)} />
      <VolunteerModal isOpen={isVolunteerOpen} onClose={() => setIsVolunteerOpen(false)} />
      <ProjectDetailModal
        isOpen={Boolean(selectedProjectDetail)}
        project={selectedProjectDetail}
        onClose={() => setSelectedProjectDetail(null)}
        onOpenPhoto={(photos, idx) => {
          setLightboxState({
            isOpen: true,
            items: photos.map((src, i) => ({
              img: src,
              title: selectedProjectDetail?.title || 'NALAM Project',
              subtitle: `Photo ${i + 1} of ${photos.length}`
            })),
            currentIndex: idx
          });
        }}
      />
      <LightboxModal
        isOpen={lightboxState.isOpen}
        items={lightboxState.items}
        currentIndex={lightboxState.currentIndex}
        onClose={() => setLightboxState((prev) => ({ ...prev, isOpen: false }))}
        onChangeIndex={(nextIdx) => setLightboxState((prev) => ({ ...prev, currentIndex: nextIdx }))}
      />
      <BackToTop />
    </div>
  );
}
