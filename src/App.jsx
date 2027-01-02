import React, { useState, useEffect } from 'react';
import Home from './pages/Home';
import Admin from './pages/Admin';
import Timeline from './pages/Timeline';
import NalamProjects from './pages/NalamProjects';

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
    if (pathname.includes('nalam-projects') || search.includes('nalam-projects') || hash === '#nalam-projects') {
      return 'nalam-projects';
    }
    return 'home';
  });

  useEffect(() => {
    const scrollToHash = (hash) => {
      if (!hash || hash === '#' || hash === '#hero') return;
      let attempts = 0;
      const tryScroll = () => {
        try {
          const el = document.querySelector(hash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
            return;
          }
        } catch {
          return;
        }
        attempts += 1;
        if (attempts < 12) {
          setTimeout(tryScroll, 80);
        }
      };
      setTimeout(tryScroll, 60);
    };

    const handleRoute = () => {
      const hash = window.location.hash;
      const pathname = window.location.pathname;
      if (hash === '#admin' || pathname.includes('admin')) {
        setCurrentView('admin');
      } else if (hash === '#timeline' || pathname.includes('timeline')) {
        setCurrentView('timeline');
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else if (hash === '#nalam-projects' || pathname.includes('nalam-projects')) {
        setCurrentView('nalam-projects');
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        setCurrentView('home');
        scrollToHash(hash);
      }
    };

    // Also scroll on initial load (e.g. arriving from /stayconnected or projects.html)
    if (
      window.location.hash &&
      !['#admin', '#timeline', '#nalam-projects', '#hero', '#'].includes(window.location.hash)
    ) {
      scrollToHash(window.location.hash);
    }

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

  const navigateToNalamProjects = () => {
    window.location.hash = 'nalam-projects';
    setCurrentView('nalam-projects');
    window.scrollTo({ top: 0, behavior: 'instant' });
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

  if (currentView === 'nalam-projects') {
    return (
      <NalamProjects
        onNavigateHome={navigateToHome}
        onNavigateAdmin={navigateToAdmin}
      />
    );
  }

  return (
    <Home
      onNavigateAdmin={navigateToAdmin}
      onNavigateTimeline={navigateToTimeline}
      onNavigateNalamProjects={navigateToNalamProjects}
    />
  );
}

