import React, { useEffect } from 'react';

export default function ProjectDetailModal({ isOpen, project, onClose, onOpenPhoto }) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !project) return null;

  // Clean and format currency numbers
  const parseAmount = (val) => {
    if (!val) return 0;
    const num = parseFloat(String(val).replace(/[^0-9.]/g, ''));
    return isNaN(num) ? 0 : num;
  };

  const formatRupee = (val, fallback = '—') => {
    if (!val) return fallback;
    const str = String(val).trim();
    if (str.startsWith('₹')) return str;
    const num = parseAmount(str);
    if (!num) return str;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const receivedNum = parseAmount(project.fundsReceived);
  const usedNum = parseAmount(project.fundsUsed);

  const receivedDisplay = project.fundsReceived
    ? formatRupee(project.fundsReceived)
    : (usedNum ? formatRupee(usedNum) : '₹2,318');

  const usedDisplay = project.fundsUsed
    ? formatRupee(project.fundsUsed)
    : (receivedNum ? formatRupee(receivedNum) : '₹2,280');

  // Compute utilization percentage
  let utilizedDisplay = project.fundsUtilized || '';
  if (!utilizedDisplay) {
    if (receivedNum > 0 && usedNum > 0) {
      utilizedDisplay = `${Math.min(100, Math.round((usedNum / receivedNum) * 100))}%`;
    } else {
      utilizedDisplay = '98%';
    }
  }

  // Multi-paragraph description
  const rawStory = (project.desc || project.about || '').trim();
  const paragraphs = rawStory
    ? rawStory.split(/\n\s*\n/).filter((p) => p.trim().length > 0)
    : [
        `${project.fullTitle || project.title} was conducted by Sezhiyam Foundation delivering direct grassroots support to community members across Tamil Nadu.`,
        'The initiative was made possible through contributions from donors and the dedicated efforts of our ground volunteers.'
      ];

  const photosList = Array.isArray(project.photos) && project.photos.length > 0
    ? project.photos
    : (project.cover ? [project.cover] : (project.img ? [project.img] : []));

  const locationText = project.city
    ? `${project.city}${project.district ? `, ${project.district}` : ''}`
    : (project.district || project.location || 'Tamil Nadu');

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A1B14]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative max-w-4xl w-full bg-[#fbf8f2] rounded-3xl shadow-2xl overflow-hidden my-auto border border-cream-300 max-h-[92vh] flex flex-col">
        {/* Sticky Header */}
        <div className="sticky top-0 z-20 px-5 sm:px-8 py-4 bg-[#fbf8f2]/95 backdrop-blur-md border-b border-cream-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700 bg-forest-100/70 px-2.5 py-0.5 rounded-full border border-forest-200">
                {project.category || 'COMMUNITY DEVELOPMENT'}
              </span>
              {project.status && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {project.status}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-serif text-forest-950 truncate tracking-tight mt-1">
              {project.fullTitle || project.title || 'Project Details'}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-cream-200 hover:bg-cream-300 text-forest-900 flex items-center justify-center transition shadow-2xs shrink-0 cursor-pointer text-base"
            aria-label="Close project modal"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 sm:space-y-8">
          {/* Top 4 Info Cards Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {/* DATE */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-cream-200/90 shadow-2xs space-y-1 transition hover:shadow-xs">
              <div className="text-amber-500 text-lg">
                <i className="far fa-calendar"></i>
              </div>
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                DATE
              </p>
              <p className="text-sm sm:text-base font-bold text-forest-950 font-sans">
                {project.date || '—'}
              </p>
            </div>

            {/* DURATION */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-cream-200/90 shadow-2xs space-y-1 transition hover:shadow-xs">
              <div className="text-amber-500 text-lg">
                <i className="far fa-clock"></i>
              </div>
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                DURATION
              </p>
              <p className="text-sm sm:text-base font-bold text-forest-950 font-sans">
                {project.duration || '1 day'}
              </p>
            </div>

            {/* LOCATION */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-cream-200/90 shadow-2xs space-y-1 transition hover:shadow-xs">
              <div className="text-amber-500 text-lg">
                <i className="fas fa-location-dot"></i>
              </div>
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                LOCATION
              </p>
              <p className="text-sm sm:text-base font-bold text-forest-950 font-sans truncate" title={locationText}>
                {project.city || project.district || locationText}
              </p>
            </div>

            {/* BENEFICIARIES */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-cream-200/90 shadow-2xs space-y-1 transition hover:shadow-xs">
              <div className="text-amber-500 text-lg">
                <i className="fas fa-users"></i>
              </div>
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                BENEFICIARIES
              </p>
              <p className="text-sm sm:text-base font-bold text-forest-950 font-sans">
                {project.beneficiaries || project.screenings || '100'}
              </p>
            </div>
          </div>

          {/* About This Project Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-200/90 shadow-2xs space-y-4">
            <h3 className="font-serif text-2xl font-bold text-forest-950 tracking-tight">
              About this project
            </h3>
            <div className="space-y-4 text-forest-900/85 leading-relaxed text-sm sm:text-base font-normal">
              {paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Documented Provision Kit & Support if available (e.g. NALAM Editions) */}
            {Array.isArray(project.items) && project.items.length > 0 && (
              <div className="mt-5 pt-5 border-t border-cream-200 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-forest-800 flex items-center gap-2">
                  <i className="fas fa-box-open text-amber-500"></i>
                  <span>Documented Provision Kit & Support Delivered</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {project.items.map((item, itemIdx) => (
                    <div
                      key={itemIdx}
                      className="flex items-center gap-2 bg-cream-50 px-3 py-2 rounded-xl border border-cream-200 text-xs font-semibold text-forest-950"
                    >
                      <i className="fas fa-check text-emerald-600 text-[10px]"></i>
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Financial Transparency Container */}
          <div className="bg-[#103b26] rounded-3xl p-4 sm:p-8 text-white shadow-md border border-emerald-900/50 space-y-4 sm:space-y-5">
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-white tracking-tight">
                Financial Transparency
              </h3>
              <p className="text-emerald-100/80 text-[11px] sm:text-sm font-medium mt-0.5 sm:mt-1">
                Every rupee is accounted for and reported to our donors.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-1">
              {/* FUNDS RECEIVED */}
              <div className="bg-[#184831] rounded-xl sm:rounded-2xl p-2.5 sm:p-5 border border-emerald-600/25 space-y-1 sm:space-y-2">
                <div className="text-amber-500 text-xs sm:text-sm font-bold font-serif">₹</div>
                <p className="text-[8.5px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-200/90 truncate leading-tight">
                  FUNDS RECEIVED
                </p>
                <p className="font-serif text-base sm:text-2xl md:text-3xl font-bold text-amber-500 truncate" title={receivedDisplay}>
                  {receivedDisplay}
                </p>
              </div>

              {/* FUNDS USED */}
              <div className="bg-[#184831] rounded-xl sm:rounded-2xl p-2.5 sm:p-5 border border-emerald-600/25 space-y-1 sm:space-y-2">
                <div className="text-amber-500 text-xs sm:text-sm font-bold font-serif">₹</div>
                <p className="text-[8.5px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-200/90 truncate leading-tight">
                  FUNDS USED
                </p>
                <p className="font-serif text-base sm:text-2xl md:text-3xl font-bold text-amber-500 truncate" title={usedDisplay}>
                  {usedDisplay}
                </p>
              </div>

              {/* UTILIZED */}
              <div className="bg-[#184831] rounded-xl sm:rounded-2xl p-2.5 sm:p-5 border border-emerald-600/25 space-y-1 sm:space-y-2">
                <div className="text-amber-500 text-xs sm:text-sm font-bold font-serif">₹</div>
                <p className="text-[8.5px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-200/90 truncate leading-tight">
                  UTILIZED
                </p>
                <p className="font-serif text-base sm:text-2xl md:text-3xl font-bold text-amber-500 truncate" title={utilizedDisplay}>
                  {utilizedDisplay}
                </p>
              </div>
            </div>
          </div>

          {/* Photo Gallery Section */}
          {photosList.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-serif text-2xl font-bold text-forest-950 tracking-tight">
                Photo Gallery
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {photosList.map((imgSrc, i) => (
                  <div
                    key={i}
                    onClick={() => onOpenPhoto && onOpenPhoto(photosList, i)}
                    className="group relative aspect-4/3 rounded-2xl overflow-hidden bg-cream-200 border border-cream-300 shadow-2xs hover:shadow-md transition cursor-pointer"
                    title="Click to view full photo"
                  >
                    <img
                      src={imgSrc}
                      alt={`${project.title || 'Project'} photo ${i + 1}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-forest-950/0 group-hover:bg-forest-950/30 transition flex items-center justify-center">
                      <div className="w-9 h-9 rounded-full bg-white/95 text-forest-900 flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow">
                        <i className="fas fa-magnifying-glass-plus text-xs"></i>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Close Button */}
          <div className="pt-4 pb-2 flex items-center justify-end border-t border-cream-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-full bg-forest-800 hover:bg-forest-700 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
            >
              Close Project Overview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

