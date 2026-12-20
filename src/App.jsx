import React, { useState, useEffect } from 'react';
import Home from './pages/Home';
import Admin from './pages/Admin';
import Timeline from './pages/Timeline';

export default function App() {
  const [currentView, setCurrentView] = useState(() => {
    const hash = window.location.hash;
    const pathname = window.location.pathname;
    const search = window.location.search;
    if (pathname.includes('admin') || search.includes('admin') || hash === '#admin') {
      return 'admin';
    }
    if (pathname.includes('timeline') || search.includes('timeline') || hash === '#timeline') {
      return 'timeline';
    }
    return 'home';
  });

  useEffect(() => {
    const handleRoute = () => {
      const hash = window.location.hash;
      const pathname = window.location.pathname;
      if (hash === '#admin' || pathname.includes('admin')) {
        setCurrentView('admin');
      } else if (hash === '#timeline' || pathname.includes('timeline')) {
        setCurrentView('timeline');
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        setCurrentView('home');
        if (hash && hash !== '#' && hash !== '#hero') {
          setTimeout(() => {
            const el = document.querySelector(hash);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 50);
        }
      }
    };

    window.addEventListener('popstate', handleRoute);
    window.addEventListener('hashchange', handleRoute);
    return () => {
      window.removeEventListener('popstate', handleRoute);
      window.removeEventListener('hashchange', handleRoute);
    };
  }, []);

  const navigateToAdmin = () => {
    window.location.hash = 'admin';
    setCurrentView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToTimeline = () => {
    window.location.hash = 'timeline';
    setCurrentView('timeline');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToHome = () => {
    window.location.hash = '';
    setCurrentView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentView === 'admin') {
    return <Admin onBackToPublic={navigateToHome} />;
  }

  if (currentView === 'timeline') {
    return (
      <Timeline
        onNavigateHome={navigateToHome}
        onNavigateAdmin={navigateToAdmin}
      />
    );
  }

  return (
    <Home
      onNavigateAdmin={navigateToAdmin}
      onNavigateTimeline={navigateToTimeline}
    />
  );
}

