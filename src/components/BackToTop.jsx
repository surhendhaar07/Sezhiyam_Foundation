import React, { useState, useEffect } from 'react';

export default function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
      setShow(winScroll > 400);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      id="backToTopBtn"
      onClick={scrollToTop}
      className={`fixed bottom-24 right-6 z-40 w-12 h-12 rounded-full bg-forest-800 text-white border border-forest-600 shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-110 hover:bg-forest-700 cursor-pointer ${
        show
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-10 pointer-events-none'
      }`}
      title="Back to Top"
      aria-label="Back to Top"
    >
      <i className="fas fa-arrow-up"></i>
    </button>
  );
}

