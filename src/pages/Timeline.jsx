import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationModal from '../components/DonationModal';
import VolunteerModal from '../components/VolunteerModal';
import LightboxModal from '../components/LightboxModal';
import ProjectDetailModal from '../components/ProjectDetailModal';
import BackToTop from '../components/BackToTop';
import {
  DEFAULT_PROJECTS,
  DEFAULT_NALAM,
  DEFAULT_SECTIONS,
  fetchCollection,
  parseProjectDate,
  sortProjectsDescending
} from '../data/store';

export default function Timeline({ onNavigateHome, onNavigateAdmin }) {
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem('sezhiyam_admin_projects');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return sortProjectsDescending(parsed);
      }
    } catch (e) {}
    return sortProjectsDescending(DEFAULT_PROJECTS);
  });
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
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [isVolunteerOpen, setIsVolunteerOpen] = useState(false);
  const [selectedProjectDetail, setSelectedProjectDetail] = useState(null);
  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    items: [],
    currentIndex: 0
  });

  // Load live data from storage/API
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });

    const loadTimelineData = async () => {
      try {
        const [proj, nalam, sections] = await Promise.all([
          fetchCollection('projects', DEFAULT_PROJECTS),
          fetchCollection('nalam', DEFAULT_NALAM),
          fetchCollection('site_sections', DEFAULT_SECTIONS)
        ]);
        if (Array.isArray(proj)) setProjects(sortProjectsDescending(proj));
        if (Array.isArray(nalam)) setNalamList(nalam);
        if (sections && Array.isArray(sections) && sections.length > 0) setSiteSections(sections);
      } catch (e) {
        setProjects(sortProjectsDescending(DEFAULT_PROJECTS));
        setNalamList(DEFAULT_NALAM);
      }
    };

    loadTimelineData();

    const handleStorage = () => {
      loadTimelineData();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Parse initiative date to extract year and timestamp
  const parseInitiativeDate = (dateStr) => {
    if (!dateStr) return { year: '2026', timestamp: Date.now() };
    const str = String(dateStr).trim();
    const yearMatch = str.match(/\b(202\d)\b/);
    const year = yearMatch ? yearMatch[1] : '2026';

    const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmyMatch) {
      const [, d, m, y] = dmyMatch;
      const time = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10)).getTime();
      return { year: y, timestamp: isNaN(time) ? 0 : time };
    }

    const parsedTime = Date.parse(str);
    if (!isNaN(parsedTime)) {
      return { year, timestamp: parsedTime };
    }

    return { year, timestamp: new Date(parseInt(year, 10), 0, 1).getTime() };
  };

  // Compile full set of milestones
  const allMilestones = (() => {
    const itemsMap = new Map();

    // 1. Foundational baseline milestones
    const baselineMilestones = [
      {
        title: 'Good Life Centre Orphanage Visit & Special Dinner',
        date: '04/08/2024',
        category: 'Community Care',
        location: 'Mannivakkam, Chennai',
        desc: 'Special dinner and recreational engagement bringing joy and companionship to children at Good Life Centre Orphanage, Mannivakkam.',
        img: 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
        photos: ['projects/orphanage-visit-and-special-dinner/images/impact-01.png']
      },
      {
        title: 'Distribution of Essentials to Families',
        date: '05/08/2024',
        category: 'Relief Aid',
        location: 'Thiruvenkaranai, Kanchipuram',
        desc: 'Groceries, rice, wheat flour, and cooking provisions distributed directly to families facing economic hardship in Thiruvenkaranai Village.',
        img: 'projects/distribution-of-essentials-to-families/images/impact-04.jpg',
        photos: ['projects/distribution-of-essentials-to-families/images/impact-04.jpg']
      },
      {
        title: 'Roadside Food Drive & Direct Relief',
        date: '14/09/2024',
        category: 'Food Relief',
        location: 'Tambaram Transit Points, Chennai',
        desc: 'Freshly prepared meal packets, idly sets, and water bottles provided to individuals and daily-wage workers in Tambaram.',
        img: 'projects/roadside-food-drive-and-direct-relief/images/impact-02.png',
        photos: ['projects/roadside-food-drive-and-direct-relief/images/impact-02.png']
      },
      {
        title: 'Fizz Event with Rotaract Club',
        date: '22/09/2024',
        category: 'Education',
        location: 'Good Shepherd School, Nungambakkam',
        desc: 'Youth educational awareness drive in collaboration with Rotaract Club of Madras at Good Shepherd School.',
        img: 'projects/fizz-event-with-rotaract-club/images/impact-03.jpg',
        photos: ['projects/fizz-event-with-rotaract-club/images/impact-03.jpg']
      },
      {
        title: 'Diwali Celebration & Slum Welfare Drive',
        date: '31/10/2024',
        category: 'Festival Relief',
        location: 'Pallavaram Slums, Chennai',
        desc: 'In partnership with Seyal Foundation, celebrated Diwali with residents of Pallavaram Slums distributing essential supplies and sweets.',
        img: 'projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png',
        photos: ['projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png']
      },
      {
        title: 'Pre-New Year Celebration & Warmth Drive',
        date: '28/12/2024',
        category: 'Community Care',
        location: 'Kaliyanoor, Kanchipuram',
        desc: 'New dresses, bed sheets, rice, and grocery supplies bringing smiles and warmth for the year ahead at St. Francis Orphanage.',
        img: 'projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg',
        photos: ['projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg']
      },
      {
        title: 'Pongal Community Welfare & Ration Drive',
        date: '11/01/2025',
        category: 'Festival Relief',
        location: 'Puligundram, Chengalpattu',
        desc: 'Special Pongal welfare kits, provisions, and sugarcane distributed to rural families in Puligundram.',
        img: 'projects/pongal-community-welfare-and-ration-drive/images/impact-08.png',
        photos: ['projects/pongal-community-welfare-and-ration-drive/images/impact-08.png']
      },
      {
        title: 'Suburban Transit Food Relief Drive',
        date: '16/02/2025',
        category: 'Food Relief',
        location: 'Tambaram & Sanatorium, Chennai',
        desc: 'Freshly prepared meal packets, idly sets, and water bottles distributed across Tambaram and Sanatorium transit points.',
        img: 'projects/suburban-transit-food-relief-drive/images/impact-09.png',
        photos: ['projects/suburban-transit-food-relief-drive/images/impact-09.png']
      },
      {
        title: 'Labour Day Workers Care Drive',
        date: '01/05/2025',
        category: 'Workers Welfare',
        location: 'Tambaram & Sanatorium, Chennai',
        desc: 'Distributed food packets, water bottles, biscuits, and juice to sanitation and transit workers at Tambaram and Sanatorium.',
        img: 'projects/labour-day-workers-care-drive/images/impact-10.jpg',
        photos: ['projects/labour-day-workers-care-drive/images/impact-10.jpg']
      },
      {
        title: 'Education Support — Merlin',
        date: '14/06/2025',
        category: 'Education Support',
        location: 'Velankanni, Nagapattinam',
        desc: 'Student Merlin — 11th Standard school fees assistance, school supplies, and uniform support at Our Lady of Health Higher Secondary School.',
        img: 'projects/education-support-merlin/images/education-merlin.png',
        photos: ['projects/education-support-merlin/images/education-merlin.png']
      },
      {
        title: 'Menstrual Health and Hygiene Awareness Program',
        date: '23/06/2025',
        category: 'Health & Hygiene',
        location: 'Boaz Public School, Sembakkam',
        desc: 'Women’s Empowerment Wing Nangai — 200 organic sanitary pads sponsored by Mahinsure Pvt. Ltd. with interactive awareness.',
        img: 'projects/menstrual-health-and-hygiene-awareness-program/images/impact-11.jpg',
        photos: ['projects/menstrual-health-and-hygiene-awareness-program/images/impact-11.jpg']
      },
      {
        title: 'Old Age Home Visit & Care Day',
        date: '07/09/2025',
        category: 'Elderly Care',
        location: 'Akshaya Trust, Mudichur, Chennai',
        desc: 'Akshaya Trust — Warm breakfast, health checkups, and a joyful day spent with elders creating cherished togetherness.',
        img: 'projects/old-age-home-visit-and-care-day/images/impact-12.png',
        photos: ['projects/old-age-home-visit-and-care-day/images/impact-12.png']
      },
      {
        title: 'Annual Labour Day Food Relief',
        date: '01/05/2026',
        category: 'Workers Welfare',
        location: 'Tambaram & Sanatorium, Chennai',
        desc: 'Distributed food packets, water bottles, biscuits, and juice to workers at Tambaram and Sanatorium transit hubs.',
        img: 'projects/annual-labour-day-food-relief/images/impact-13.png',
        photos: ['projects/annual-labour-day-food-relief/images/impact-13.png']
      },
      {
        title: 'Education Support — B. Farhaana',
        date: '24/05/2026',
        category: 'Education Support',
        location: 'P. Velur, Namakkal',
        desc: 'Student B. Farhaana — ₹20,000 assistance towards Term-I school fees, school bag, and stationery kit for academic excellence.',
        img: 'projects/education-support-b-farhaana/images/education-farhaana.png',
        photos: ['projects/education-support-b-farhaana/images/education-farhaana.png']
      },
      {
        title: 'Orphanage Care Day & Celebration',
        date: '09/07/2026',
        category: 'Community Care',
        location: 'Good Life Centre, Mannivakkam',
        desc: 'Dinner, cake, and a joyful day spent with children at Good Life Center creating moments of warmth and togetherness.',
        img: 'projects/orphanage-care-day-and-celebration/images/impact-14.png',
        photos: ['projects/orphanage-care-day-and-celebration/images/impact-14.png']
      },
      {
        title: 'International Youth Day Conference',
        date: '12/08/2026',
        category: 'Youth Leadership',
        location: 'Sri Sairam Engineering College, Sriperumbudur',
        desc: 'In association with Sri Sairam Engineering College, youth leadership and social change conference.',
        img: 'projects/international-youth-day-conference/images/impact-15.png',
        photos: ['projects/international-youth-day-conference/images/impact-15.png']
      }
    ];

    // Always reflect the authoritative live Projects & NALAM lists from Admin / Supabase
    // (no hardcoded baseline milestones so deleted or edited items stay accurately synced).
    const currentProjects = Array.isArray(projects) ? projects : [];
    currentProjects.forEach((p) => {
      const fullTitle = (p.fullTitle || p.title || 'Community Project').trim();
      const { year, timestamp } = parseInitiativeDate(p.date);
      const locText = p.city ? `${p.city}, ${p.district || 'Tamil Nadu'}` : (p.district || 'Tamil Nadu');
      const descText =
        p.desc ||
        `${p.category || 'Welfare'} initiative catering to ${p.beneficiaries ? p.beneficiaries + ' beneficiaries' : 'local families'
        } with ₹${p.fundsUsed || 'funded'} relief.`;
      const photos = p.photos && p.photos.length > 0 ? p.photos : (p.cover ? [p.cover] : []);

      itemsMap.set(`proj-${fullTitle.toLowerCase()}-${p.date || ''}`, {
        title: fullTitle,
        fullTitle,
        date: p.date || 'Active Initiative',
        duration: p.duration || '1 day',
        category: p.category || 'Field Project',
        status: p.status || 'Completed',
        location: locText,
        city: p.city || '',
        district: p.district || '',
        beneficiaries: p.beneficiaries || '100',
        fundsReceived: p.fundsReceived || '',
        fundsUsed: p.fundsUsed || '',
        desc: p.desc || descText,
        about: p.about || p.desc || descText,
        img: p.cover || photos[0] || 'images/logo.png',
        cover: p.cover || photos[0] || '',
        photos,
        reportPdf: p.reportPdf || null,
        reportPdfName: p.reportPdfName || '',
        year,
        timestamp: timestamp || new Date(2025, 5, 1).getTime(),
        rawProject: p
      });
    });

    const currentNalam = Array.isArray(nalamList) ? nalamList : [];
    currentNalam.forEach((n) => {
      const title = (n.fullTitle || n.title || 'NALAM Community Welfare').trim();
      const { year, timestamp } = parseInitiativeDate(n.date || '18/10/2025');
      const locText = n.location || (n.city ? `${n.city}, ${n.district || 'Tamil Nadu'}` : (n.district || 'Tamil Nadu'));
      const photos = Array.isArray(n.photos) && n.photos.length > 0
        ? n.photos
        : (n.img || n.cover ? [n.img || n.cover] : []);
      itemsMap.set(`nalam-${title.toLowerCase()}-${n.date || ''}`, {
        title,
        fullTitle: title,
        date: n.date || '18/10/2025',
        duration: n.duration || '1 day',
        category: n.badge || 'NALAM Fest',
        status: n.status || 'Completed',
        location: locText,
        city: n.city || '',
        district: n.district || '',
        beneficiaries: n.beneficiaries || n.screenings || '—',
        fundsReceived: n.fundsReceived || '',
        fundsUsed: n.fundsUsed || '',
        desc: n.desc || 'Comprehensive festive welfare initiative distributing essential provisions, clothes, and food.',
        about: n.about || n.desc || '',
        img: n.cover || n.img || photos[0] || 'images/logo.png',
        cover: n.cover || n.img || photos[0] || '',
        photos,
        reportPdf: n.reportPdf || null,
        reportPdfName: n.reportPdfName || '',
        items: Array.isArray(n.items) ? n.items : [],
        year,
        timestamp: timestamp || new Date(2025, 9, 18).getTime(),
        rawProject: n
      });
    });

    return Array.from(itemsMap.values()).sort((a, b) => b.timestamp - a.timestamp);
  })();

  // Unique years and categories for filtering
  const allYears = Array.from(new Set(allMilestones.map((m) => m.year))).sort((a, b) => b - a);
  const allCategories = ['all', ...Array.from(new Set(allMilestones.map((m) => m.category).filter(Boolean)))];

  // Filtered milestones
  const filteredMilestones = allMilestones.filter((m) => {
    const matchesYear = selectedYear === 'all' || m.year === selectedYear;
    const matchesCategory = selectedCategory === 'all' || m.category.toLowerCase() === selectedCategory.toLowerCase();
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      m.title.toLowerCase().includes(query) ||
      m.location.toLowerCase().includes(query) ||
      m.desc.toLowerCase().includes(query) ||
      m.date.toLowerCase().includes(query) ||
      m.category.toLowerCase().includes(query);

    return matchesYear && matchesCategory && matchesSearch;
  });

  // Group milestones by year for display
  const milestonesByYear = allYears.reduce((acc, y) => {
    const matchingInYear = filteredMilestones.filter((m) => m.year === y);
    if (matchingInYear.length > 0) {
      acc[y] = matchingInYear;
    }
    return acc;
  }, {});

  const displayedYears = Object.keys(milestonesByYear).sort((a, b) => b - a);

  // Lightbox handler
  const triggerEventLightbox = (item) => {
    const photos = item.photos && item.photos.length > 0 ? item.photos : (item.img ? [item.img] : []);
    if (photos.length > 0) {
      const items = photos.map((src) => ({
        src,
        title: item.title,
        caption: `${item.date} • ${item.location}`
      }));
      setLightboxState({
        isOpen: true,
        items,
        currentIndex: 0
      });
    }
  };

  const closeLightbox = () => {
    setLightboxState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleLightboxNavigate = (dir) => {
    setLightboxState((prev) => {
      const len = prev.items.length;
      if (len <= 1) return prev;
      let nextIndex = prev.currentIndex + dir;
      if (nextIndex < 0) nextIndex = len - 1;
      if (nextIndex >= len) nextIndex = 0;
      return { ...prev, currentIndex: nextIndex };
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-forest-950 font-sans antialiased flex flex-col selection:bg-forest-700 selection:text-white">
      {/* 1. Global Navigation Bar */}
      <Navbar onOpenDonation={() => setIsDonationOpen(true)} sections={siteSections} />

      {/* 2. Page Hero Header */}
      <section className="relative bg-[#133024] text-white pt-28 pb-16 lg:pt-32 lg:pb-20 border-b border-[#1B4332] overflow-hidden">
        {/* Ambient subtle glow background */}
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gold-400/40 via-forest-700/20 to-transparent"></div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
          {/* Breadcrumb / Back Navigation */}
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 text-xs font-bold text-gold-400 hover:text-white transition uppercase tracking-wider bg-forest-800/80 px-4 py-2 rounded-full border border-gold-400/30 hover:border-gold-400 cursor-pointer shadow-xs"
            >
              <i className="fas fa-arrow-left text-[11px]"></i>
              <span>Back to Home</span>
            </button>

            <span className="text-[11px] font-bold text-cream-200/60 uppercase tracking-widest hidden sm:inline">
              Sezhiyam Foundation Archives
            </span>
          </div>

          <div className="space-y-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-forest-800 text-gold-400 border border-gold-400/40 shadow-xs">
              <i className="fas fa-clock-rotate-left text-xs"></i>
              <span>Chronological Progression • 2024 — Present</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-white tracking-tight leading-tight">
              Our Journey Through Time
            </h1>

            <p className="text-cream-100/90 text-base sm:text-lg font-serif italic leading-relaxed">
              "From our foundational meal distributions and orphanage visits to statewide educational sponsorships, health
              fests, and sustainable community empowerment across Tamil Nadu."
            </p>
          </div>

          {/* Key Statistics Strip (100% live from Admin / Supabase projects & NALAM) */}
          {(() => {
            const parseNum = (val) => {
              if (!val) return 0;
              const num = parseInt(String(val).replace(/[^0-9]/g, ''), 10);
              return isNaN(num) ? 0 : num;
            };

            const totalLives = allMilestones.reduce(
              (sum, m) => sum + parseNum(m.beneficiaries),
              0
            );

            // Foundation started on 21 July 2024 — auto-updates every anniversary (21 July)
            const now = new Date();
            const startYear = 2024;
            const startMonth = 6; // July (0-indexed)
            const startDay = 21;
            let completedYears = now.getFullYear() - startYear;
            if (
              now.getMonth() < startMonth ||
              (now.getMonth() === startMonth && now.getDate() < startDay)
            ) {
              completedYears -= 1;
            }
            const activeYears = Math.max(1, completedYears);
            const yearsLabel = `${activeYears}+ ${activeYears === 1 ? 'Year' : 'Years'}`;

            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-4 border-t border-forest-800/80">
                <div className="bg-forest-900/80 p-3.5 rounded-2xl border border-forest-800">
                  <span className="block text-2xl font-bold font-serif text-gold-400">{allMilestones.length}</span>
                  <span className="text-[11px] font-semibold text-cream-200/70 uppercase tracking-wider">Documented Milestones</span>
                </div>
                <div className="bg-forest-900/80 p-3.5 rounded-2xl border border-forest-800">
                  <span className="block text-2xl font-bold font-serif text-gold-400">{yearsLabel}</span>
                  <span className="text-[11px] font-semibold text-cream-200/70 uppercase tracking-wider">Active Community Action</span>
                </div>
                <div className="bg-forest-900/80 p-3.5 rounded-2xl border border-forest-800">
                  <span className="block text-2xl font-bold font-serif text-gold-400">{totalLives.toLocaleString('en-IN')}</span>
                  <span className="text-[11px] font-semibold text-cream-200/70 uppercase tracking-wider">Lives Touched</span>
                </div>
                <div className="bg-forest-900/80 p-3.5 rounded-2xl border border-forest-800">
                  <span className="block text-2xl font-bold font-serif text-gold-400">100%</span>
                  <span className="text-[11px] font-semibold text-cream-200/70 uppercase tracking-wider">Verified Grassroots Aid</span>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* 3. Sticky Filter Toolbar */}
      <section className="sticky top-20 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-cream-300 py-3 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Year selector pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            <span className="text-[11px] font-bold text-forest-800 uppercase tracking-wider mr-1 hidden sm:inline">
              Year:
            </span>
            <button
              onClick={() => setSelectedYear('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer ${selectedYear === 'all'
                  ? 'bg-forest-800 text-gold-400 shadow-xs'
                  : 'bg-white border border-cream-300 text-forest-800 hover:bg-cream-100'
                }`}
            >
              All Years ({allMilestones.length})
            </button>
            {allYears.map((yr) => {
              const count = allMilestones.filter((m) => m.year === yr).length;
              return (
                <button
                  key={yr}
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer ${selectedYear === yr
                      ? 'bg-forest-800 text-gold-400 shadow-xs'
                      : 'bg-white border border-cream-300 text-forest-800 hover:bg-cream-100'
                    }`}
                >
                  {yr} <span className="text-[10px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Search box & active count */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <i className="fas fa-search absolute left-3 top-2.5 text-xs text-forest-600"></i>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search milestones..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white border border-cream-300 text-xs text-forest-950 placeholder:text-forest-400 focus:outline-none focus:border-forest-600 shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-xs text-forest-400 hover:text-forest-800"
                >
                  <i className="fas fa-times-circle"></i>
                </button>
              )}
            </div>

            <span className="text-xs font-bold text-forest-800 bg-forest-50 border border-forest-200 px-3 py-1.5 rounded-full whitespace-nowrap">
              {filteredMilestones.length} Milestone{filteredMilestones.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </section>

      {/* 4. Chronological Timeline Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        {filteredMilestones.length === 0 ? (
          <div className="text-center py-16 space-y-4 bg-white rounded-3xl border border-cream-300 p-8 shadow-xs max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-forest-50 text-forest-700 mx-auto flex items-center justify-center text-2xl">
              <i className="fas fa-calendar-xmark"></i>
            </div>
            <h3 className="text-lg font-bold font-serif text-forest-950">No Milestones Found</h3>
            <p className="text-xs text-forest-800/80">
              No documented initiatives match your selected year or search criteria.
            </p>
            <button
              onClick={() => {
                setSelectedYear('all');
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-5 py-2 rounded-full bg-forest-800 text-gold-400 text-xs font-bold uppercase tracking-wider hover:bg-forest-700 transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="timeline-track relative pt-4 pb-2">
            {displayedYears.map((year) => {
              const yearBadgeSubtitle =
                year === '2024'
                  ? 'Beginning of Documented Impact'
                  : year === '2025'
                    ? 'Expanding Regional Wings & Reach'
                    : year === '2026'
                      ? 'Systematic Youth & Education Expansion'
                      : 'Statewide Sustainable Community Empowerment';

              const itemsInThisYear = milestonesByYear[year] || [];

              return (
                <React.Fragment key={year}>
                  {/* Year Marker */}
                  <div className="timeline-year-marker flex items-center justify-start lg:justify-center my-8 first:mt-0">
                    <div className="timeline-year-badge px-6 py-2 rounded-full font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center gap-2 shadow-md">
                      <i className="fas fa-calendar-check text-gold-400"></i>
                      <span>{year}</span>
                      <span className="text-cream-200/80 text-[11px] font-medium hidden sm:inline">
                        • {yearBadgeSubtitle}
                      </span>
                      <span className="text-[10px] bg-gold-400/20 text-gold-300 px-2 py-0.5 rounded-full ml-1">
                        {itemsInThisYear.length}
                      </span>
                    </div>
                  </div>

                  {/* Milestone Nodes for this year */}
                  {itemsInThisYear.map((item, idx) => {
                    const isLeft = idx % 2 === 0;
                    const hasPhotos = item.photos && item.photos.length > 0;

                    return (
                      <div
                        key={`${item.title}-${idx}`}
                        className="timeline-story-node lg:grid lg:grid-cols-2 lg:gap-12 items-center mb-8"
                      >
                        {isLeft ? (
                          <>
                            {/* Left Side Content Card */}
                            <div className="timeline-card-content lg:pr-8">
                              <div
                                className="editorial-card p-5 sm:p-6 bg-white border border-cream-300 rounded-2xl space-y-3 cursor-pointer hover:shadow-lg hover:border-forest-600 transition duration-300 group"
                                onClick={() => setSelectedProjectDetail(item.rawProject || item)}
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-[11px] font-bold text-forest-800 bg-cream-100 px-2.5 py-0.5 rounded-full border border-cream-300 inline-flex items-center gap-1.5">
                                    <i className="fas fa-calendar text-gold-600 text-xs"></i> {item.date}
                                  </span>
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700 bg-forest-50 px-2.5 py-0.5 rounded-full border border-forest-200">
                                    {item.category}
                                  </span>
                                </div>

                                <h3 className="text-base sm:text-lg font-bold font-serif text-forest-950 group-hover:text-forest-700 transition">
                                  {item.title}
                                </h3>

                                <p className="text-xs font-semibold text-forest-700 flex items-center gap-1.5">
                                  <i className="fas fa-location-dot text-forest-600 shrink-0"></i> {item.location}
                                </p>

                                <p className="text-xs text-forest-800/80 leading-relaxed font-normal">
                                  {item.desc}
                                </p>

                                {hasPhotos && (
                                  <div className="pt-2 flex items-center justify-between border-t border-cream-200/80">
                                    <span className="text-[11px] font-bold text-forest-700 group-hover:text-forest-900 inline-flex items-center gap-1">
                                      <i className="fas fa-images text-gold-600"></i> View Photo Archive
                                    </span>
                                    <span className="text-[10px] font-semibold text-forest-600 bg-forest-50 px-2 py-0.5 rounded-md">
                                      {item.photos.length} Photo{item.photos.length !== 1 ? 's' : ''}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="timeline-marker-dot"></div>
                            <div className="hidden lg:block"></div>
                          </>
                        ) : (
                          <>
                            {/* Right Side Content Card */}
                            <div className="hidden lg:block"></div>
                            <div className="timeline-marker-dot"></div>
                            <div className="timeline-card-content lg:pl-8">
                              <div
                                className="editorial-card p-5 sm:p-6 bg-white border border-cream-300 rounded-2xl space-y-3 cursor-pointer hover:shadow-lg hover:border-forest-600 transition duration-300 group"
                                onClick={() => setSelectedProjectDetail(item.rawProject || item)}
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-[11px] font-bold text-forest-800 bg-cream-100 px-2.5 py-0.5 rounded-full border border-cream-300 inline-flex items-center gap-1.5">
                                    <i className="fas fa-calendar text-gold-600 text-xs"></i> {item.date}
                                  </span>
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700 bg-forest-50 px-2.5 py-0.5 rounded-full border border-forest-200">
                                    {item.category}
                                  </span>
                                </div>

                                <h3 className="text-base sm:text-lg font-bold font-serif text-forest-950 group-hover:text-forest-700 transition">
                                  {item.title}
                                </h3>

                                <p className="text-xs font-semibold text-forest-700 flex items-center gap-1.5">
                                  <i className="fas fa-location-dot text-forest-600 shrink-0"></i> {item.location}
                                </p>

                                <p className="text-xs text-forest-800/80 leading-relaxed font-normal">
                                  {item.desc}
                                </p>

                                {hasPhotos && (
                                  <div className="pt-2 flex items-center justify-between border-t border-cream-200/80">
                                    <span className="text-[11px] font-bold text-forest-700 group-hover:text-forest-900 inline-flex items-center gap-1">
                                      <i className="fas fa-images text-gold-600"></i> View Photo Archive
                                    </span>
                                    <span className="text-[10px] font-semibold text-forest-600 bg-forest-50 px-2 py-0.5 rounded-md">
                                      {item.photos.length} Photo{item.photos.length !== 1 ? 's' : ''}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* 5. Bottom Call to Action */}
        <section className="bg-white rounded-3xl border border-cream-300 p-8 sm:p-12 text-center space-y-6 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-forest-50 border border-forest-200 text-forest-800 mx-auto flex items-center justify-center text-2xl shadow-xs">
            <i className="fas fa-hand-holding-heart"></i>
          </div>

          <div className="space-y-2 max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold font-serif text-forest-950">
              Be Part of Our Next Milestone
            </h2>
            <p className="text-xs sm:text-sm text-forest-800/80 leading-relaxed">
              Every initiative you see above was made possible by dedicated volunteers and generous supporters. Join us to
              create lasting change for families across Tamil Nadu.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setIsVolunteerOpen(true)}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-forest-800 hover:bg-forest-700 text-gold-400 font-bold text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fas fa-user-plus"></i> Join as Volunteer
            </button>
            <button
              onClick={() => setIsDonationOpen(true)}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fas fa-heart text-white"></i> Support Our Work
            </button>
          </div>
        </section>
      </main>

      {/* 6. Global Modals & Footers */}
      <Footer onOpenDonation={() => setIsDonationOpen(true)} sections={siteSections} />
      <BackToTop />

      <DonationModal isOpen={isDonationOpen} onClose={() => setIsDonationOpen(false)} />
      <VolunteerModal isOpen={isVolunteerOpen} onClose={() => setIsVolunteerOpen(false)} />

      {/* 7. PROJECT DETAILS OVERLAY MODAL */}
      <ProjectDetailModal
        isOpen={!!selectedProjectDetail}
        project={selectedProjectDetail}
        onClose={() => setSelectedProjectDetail(null)}
        onOpenPhoto={(photos, idx) => {
          setLightboxState({
            isOpen: true,
            items: photos.map((src) => ({
              src,
              title: selectedProjectDetail.title,
              caption: `${selectedProjectDetail.date} • ${selectedProjectDetail.location}`
            })),
            currentIndex: idx
          });
        }}
      />

      {/* 8. FULLSCREEN LIGHTBOX MODAL (Topmost z-index) */}
      <LightboxModal
        isOpen={lightboxState.isOpen}
        items={lightboxState.items}
        currentIndex={lightboxState.currentIndex}
        onClose={closeLightbox}
        onNavigate={handleLightboxNavigate}
      />
    </div>
  );
}

