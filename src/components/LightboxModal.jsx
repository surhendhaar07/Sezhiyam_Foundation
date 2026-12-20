import React, { useEffect } from 'react';

export default function LightboxModal({ isOpen, items = [], currentIndex = 0, onClose, onNavigate }) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onNavigate(-1);
      if (e.key === 'ArrowRight') onNavigate(1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onNavigate]);

  if (!isOpen || items.length === 0) return null;

  const currentItem = items[currentIndex] || items[0];

  return (
    <div
      id="lightbox"
      className="fixed inset-0 bg-[#0A1B14]/95 backdrop-blur-md z-[100] flex items-center justify-center p-4 sm:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-6 right-6 text-white text-3xl font-bold w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition z-50 shadow-lg cursor-pointer"
        aria-label="Close Lightbox"
      >
        &times;
      </button>

      {/* Prev Button */}
      {items.length > 1 && (
        <button
          onClick={() => onNavigate(-1)}
          className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 text-white text-xl sm:text-2xl font-bold w-12 h-12 rounded-full bg-[#133024]/90 hover:bg-forest-700 hover:text-white flex items-center justify-center transition z-50 shadow-2xl border border-forest-600 cursor-pointer"
          title="Previous Photo (Left Arrow)"
          aria-label="Previous"
        >
          <i className="fas fa-chevron-left"></i>
        </button>
      )}

      {/* Next Button */}
      {items.length > 1 && (
        <button
          onClick={() => onNavigate(1)}
          className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 text-white text-xl sm:text-2xl font-bold w-12 h-12 rounded-full bg-[#133024]/90 hover:bg-forest-700 hover:text-white flex items-center justify-center transition z-50 shadow-2xl border border-forest-600 cursor-pointer"
          title="Next Photo (Right Arrow)"
          aria-label="Next"
        >
          <i className="fas fa-chevron-right"></i>
        </button>
      )}

      {/* Content Container */}
      <div className="max-w-5xl w-full space-y-4 text-center px-4">
        <div className="relative max-h-[72vh] flex items-center justify-center overflow-hidden rounded-2xl border border-forest-700 shadow-2xl bg-black/60">
          <img
            id="lightboxImg"
            src={currentItem.src}
            alt={currentItem.title || 'Gallery View'}
            className="max-h-[72vh] max-w-full object-contain mx-auto rounded-2xl"
          />
        </div>
        <div className="space-y-1.5 bg-[#133024]/90 p-4 rounded-2xl border border-forest-700 max-w-2xl mx-auto backdrop-blur-md shadow-2xl text-white">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 id="lightboxTitle" className="text-white font-bold text-base sm:text-xl font-serif tracking-tight text-left">
              {currentItem.title || 'Documented Initiative'}
            </h3>
            {items.length > 1 && (
              <span className="text-[11px] font-bold text-gold-400 bg-forest-900/90 px-3 py-1 rounded-full border border-forest-600/80 shrink-0">
                <i className="fas fa-camera text-xs mr-1 text-gold-500"></i> Photo {currentIndex + 1} of {items.length}
              </span>
            )}
          </div>
          <div className="flex flex-wrap justify-start items-center gap-4 text-xs font-semibold text-cream-200 pt-1">
            {currentItem.location && (
              <span id="lightboxLoc">
                <i className="fas fa-location-dot text-gold-400 mr-1"></i> {currentItem.location}
              </span>
            )}
            {currentItem.date && (
              <span id="lightboxDate">
                <i className="fas fa-calendar text-forest-300 mr-1"></i> {currentItem.date}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

