import React, { useState, useEffect } from 'react';

export default function Preloader() {
  const [isVisible, setIsVisible] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        return sessionStorage.getItem('sezhiyam_splash_seen') !== 'true';
      }
    } catch (e) {
      // ignore
    }
    return false;
  });

  const [fadeClass, setFadeClass] = useState('');

  useEffect(() => {
    if (!isVisible) return;

    try {
      if (window.sessionStorage) {
        sessionStorage.setItem('sezhiyam_splash_seen', 'true');
      }
    } catch (e) {}

    const timer1 = setTimeout(() => {
      setFadeClass('preloader-fade-out');
    }, 1600);

    const timer2 = setTimeout(() => {
      setFadeClass('preloader-hidden');
      setIsVisible(false);
    }, 2250);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div id="sezhiyamPreloader" className={fadeClass}>
      <div className="preloader-ambient-glow"></div>
      <div className="preloader-inner-content">
        <div className="preloader-anim-logo">
          <img src="/images/logo.png" alt="Sezhiyam Foundation Logo" className="preloader-logo-img" />
        </div>
        <h1 className="preloader-anim-title">SEZHIYAM</h1>
        <div className="preloader-anim-foundation">
          <span className="preloader-line preloader-line-left"></span>
          <span className="preloader-foundation-text">FOUNDATION</span>
          <span className="preloader-line preloader-line-right"></span>
        </div>
        <p className="preloader-anim-tagline">Building a better world, together as one.</p>
        <div className="preloader-anim-bar">
          <div id="preloaderProgressBar" className="preloader-progress-bar"></div>
        </div>
        <div className="preloader-scroll-indicator" aria-hidden="true">
          <i className="fas fa-chevron-down"></i>
        </div>
      </div>
    </div>
  );
}

