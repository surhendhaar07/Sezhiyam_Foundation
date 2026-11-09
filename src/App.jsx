import React, { useState, useEffect } from 'react';
import Home from './pages/Home';
import Admin from './pages/Admin';

export default function App() {
  const [currentView, setCurrentView] = useState(() => {
    // Check if URL has hash or parameter for admin
    if (window.location.pathname.includes('admin') || window.location.search.includes('admin') || window.location.hash === '#admin') {
      return 'admin';
    }
    return 'home';
  });

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.hash === '#admin') {
        setCurrentView('admin');
      } else {
        setCurrentView('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToAdmin = () => {
    window.location.hash = 'admin';
    setCurrentView('admin');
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

  return <Home onNavigateAdmin={navigateToAdmin} />;
}

