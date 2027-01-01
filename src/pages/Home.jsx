import React, { useState, useEffect, useRef, useMemo } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationModal from '../components/DonationModal';
import Preloader from '../components/Preloader';
import BackToTop from '../components/BackToTop';
import LightboxModal from '../components/LightboxModal';
import VolunteerModal from '../components/VolunteerModal';
import ProjectDetailModal from '../components/ProjectDetailModal';
import PartnersSection from '../components/PartnersSection';
import { initialData, DEFAULT_LOCATIONS, DEFAULT_PROJECTS, DEFAULT_NALAM, DEFAULT_TEAM, DEFAULT_PARTNERS, DEFAULT_NEWS, DEFAULT_SECTIONS, DEFAULT_SITE_CONTENT, fetchCollection, parseProjectDate, sortProjectsDescending } from '../data/store';
import { computeNonOverlappingMapLayout } from '../utils/mapLayout';
import { sendFormNotification } from '../utils/email';

// Smooth Animated Stat Counter with Indian locale & live target updates
function StatCounter({ target, suffix = '', prefix = '', isYear = false }) {
  const [count, setCount] = useState(isYear ? target : 0);
  const ref = useRef(null);
  const animatedRef = useRef(false);

  useEffect(() => {
    if (animatedRef.current) {
      setCount(target);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !animatedRef.current) {
          animatedRef.current = true;
          const duration = isYear ? 1200 : 1800;
          let startTime = null;

          const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            const current = target * easeProgress;
            setCount(Math.floor(current));

            if (progress < 1) {
              requestAnimationFrame(animate);
            } else {
              setCount(target);
            }
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.25 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, isYear]);

  return (
    <span ref={ref}>
      {prefix}{isYear ? count : count.toLocaleString('en-IN')}{suffix}
    </span>
  );
}



// Reusable continuous slideshow for project cards (module scope so Home re-renders never reset it)
function AutoSlideshowImg({ photos = [], cover = '', useCoverOnly = false, alt = 'Project photo', className = '' }) {
  const valid = (Array.isArray(photos) ? photos : []).filter(Boolean);
  const list = useCoverOnly
    ? [cover || valid[0]].filter(Boolean)
    : (valid.length > 0 ? valid : [cover].filter(Boolean));
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [list.length, useCoverOnly, cover]);

  useEffect(() => {
    if (useCoverOnly || list.length <= 1) return;
    const t = setInterval(() => {
      setIdx((prev) => (prev + 1) % list.length);
    }, 3000);
    return () => clearInterval(t);
  }, [useCoverOnly, list.length]);

  const activeIdx = idx % Math.max(1, list.length);
  return (
    <div className="relative w-full h-full overflow-hidden">
      <div
        className="flex w-full h-full transition-transform duration-700 ease-in-out will-change-transform"
        style={{ transform: `translate3d(-${activeIdx * 100}%, 0, 0)` }}
      >
        {list.map((src, i) => (
          <img
            key={`${src}-${i}`}
            src={src}
            alt={alt}
            className="w-full h-full shrink-0 object-cover object-center"
            loading="eager"
            decoding="async"
          />
        ))}
      </div>
      {!useCoverOnly && list.length > 1 && (
        <div
          className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 px-2 py-1 rounded-full bg-black/45 backdrop-blur-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {list.map((_, dotIdx) => (
            <button
              key={dotIdx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIdx(dotIdx);
              }}
              aria-label={`Show image ${dotIdx + 1} of ${list.length}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${dotIdx === activeIdx ? 'w-3.5 bg-amber-400' : 'w-1.5 bg-white/60 hover:bg-white'
                }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Photo Slideshow component for NALAM Events (module scope so Home re-renders never reset it)
function NalamPhotoSlideshow({ photos = [], cover = '', useCoverOnly = false, title = 'NALAM Event' }) {
  const validPhotos = (Array.isArray(photos) ? photos : []).filter(Boolean);
  const displayList = useCoverOnly
    ? [cover || validPhotos[0]].filter(Boolean)
    : (validPhotos.length > 0 ? validPhotos : [cover].filter(Boolean));
  const [photoIndex, setPhotoIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const count = displayList.length;

  useEffect(() => {
    setPhotoIndex(0);
  }, [count, useCoverOnly, cover]);

  useEffect(() => {
    if (useCoverOnly || isPaused || count <= 1) return;
    const timer = setInterval(() => {
      setPhotoIndex((prev) => (prev + 1) % count);
    }, 3000);
    return () => clearInterval(timer);
  }, [useCoverOnly, isPaused, count]);

  if (!count) return null;

  const activeSlideIdx = photoIndex % count;

  const handlePrev = (e) => {
    e.stopPropagation();
    setPhotoIndex((prev) => (prev - 1 + count) % count);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setPhotoIndex((prev) => (prev + 1) % count);
  };

  return (
    <div
      className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-forest-950/70 border border-forest-500/30 shadow-inner group/slideshow select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className="flex w-full h-full transition-transform duration-700 ease-in-out will-change-transform"
        style={{ transform: `translate3d(-${activeSlideIdx * 100}%, 0, 0)` }}
      >
        {displayList.map((src, i) => (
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

      <div className="absolute inset-0 bg-gradient-to-t from-forest-950/80 via-transparent to-transparent pointer-events-none z-[2]" />

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-forest-950/80 hover:bg-forest-900 text-white flex items-center justify-center transition shadow-md opacity-80 hover:opacity-100 hover:scale-105 active:scale-95 cursor-pointer z-10 border border-forest-500/40"
            aria-label="Previous photo"
          >
            <i className="fas fa-chevron-left text-xs"></i>
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-forest-950/80 hover:bg-forest-900 text-white flex items-center justify-center transition shadow-md opacity-80 hover:opacity-100 hover:scale-105 active:scale-95 cursor-pointer z-10 border border-forest-500/40"
            aria-label="Next photo"
          >
            <i className="fas fa-chevron-right text-xs"></i>
          </button>

          <div className="absolute bottom-3 right-3 flex items-center gap-2 bg-forest-950/85 backdrop-blur-xs px-2.5 py-1 rounded-full border border-forest-500/40 z-10">
            <span className="text-[10px] font-mono font-bold text-cream-200">
              {photoIndex + 1} / {count}
            </span>
            <div className="flex items-center gap-1">
              {displayList.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhotoIndex(dotIdx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${dotIdx === photoIndex ? 'w-3.5 bg-amber-400' : 'w-1.5 bg-white/40 hover:bg-white/75'
                    }`}
                  aria-label={`Go to slide ${dotIdx + 1}`}
                />
              ))}
            </div>
          </div>
        </>
      )}

      <div className="absolute bottom-3 left-3 z-10 pointer-events-none">
        <span className="text-[11px] font-semibold text-cream-100 bg-forest-950/80 backdrop-blur-xs px-3 py-1 rounded-lg border border-forest-600/40 flex items-center gap-1.5">
          <i className="fas fa-magnifying-glass-plus text-gold-400"></i>
          <span>Click to view details</span>
        </span>
      </div>
    </div>
  );
}

export default function Home({ onNavigateAdmin, onNavigateNalamProjects }) {
  // Modals state
  const [isDonationOpen, setIsDonationOpen] = useState(false);
  const [isVolunteerOpen, setIsVolunteerOpen] = useState(false);
  const [isSopModalOpen, setIsSopModalOpen] = useState(false);
  const [selectedProjectDetail, setSelectedProjectDetail] = useState(null);
  const [teamIndex, setTeamIndex] = useState(0);
  const [isTeamPaused, setIsTeamPaused] = useState(false);
  const teamTouchStartXRef = useRef(null);
  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    items: [],
    currentIndex: 0,
  });

  const ensurePartnersSection = (list) => {
    if (!Array.isArray(list) || list.length === 0) return DEFAULT_SECTIONS;
    if (list.some((s) => s && s.id === 'partners')) return list;
    const copy = [...list];
    const partnerSec = DEFAULT_SECTIONS.find((s) => s.id === 'partners');
    if (!partnerSec) return list;
    const aboutIdx = copy.findIndex((s) => s && s.id === 'about');
    if (aboutIdx >= 0) copy.splice(aboutIdx, 0, partnerSec);
    else copy.push(partnerSec);
    return copy;
  };

  // Dynamic layout & editable content state
  const [siteSections, setSiteSections] = useState(() => {
    try {
      const saved = localStorage.getItem('sezhiyam_admin_site_sections');
      if (saved) return ensurePartnersSection(JSON.parse(saved));
    } catch (e) { }
    return DEFAULT_SECTIONS;
  });

  const [siteContent, setSiteContent] = useState(() => {
    try {
      const saved = localStorage.getItem('sezhiyam_admin_site_content');
      if (saved) return JSON.parse(saved);
    } catch (e) { }
    return DEFAULT_SITE_CONTENT;
  });

  // Data from store / local storage (always overlay per-collection admin keys so latest images render immediately on refresh)
  const [data, setData] = useState(() => {
    let base = { ...initialData };
    try {
      const stored = localStorage.getItem('sezhiyam_store');
      if (stored) base = { ...base, ...JSON.parse(stored) };
    } catch (e) { }
    try {
      const projects = localStorage.getItem('sezhiyam_admin_projects');
      const nalam = localStorage.getItem('sezhiyam_admin_nalam');
      const locations = localStorage.getItem('sezhiyam_admin_locations');
      const team = localStorage.getItem('sezhiyam_admin_team');
      const partners = localStorage.getItem('sezhiyam_admin_partners');
      const news = localStorage.getItem('sezhiyam_admin_news');
      base = {
        ...base,
        ...(projects ? { projects: JSON.parse(projects) } : {}),
        ...(nalam ? { nalam: JSON.parse(nalam) } : {}),
        ...(locations ? { locations: JSON.parse(locations) } : {}),
        ...(team ? { team: JSON.parse(team) } : {}),
        ...(partners ? { partners: JSON.parse(partners) } : {}),
        ...(news ? { news: JSON.parse(news) } : {})
      };
    } catch (e) { }
    return base;
  });

  // Where We Work Location selection (dynamic from admin)
  // Normalize known coastal regions slightly inland so pins stay strictly inside the TN outline on all viewports
  const locationsList = ((data.locations && data.locations.length > 0) ? data.locations : DEFAULT_LOCATIONS).map((loc) => {
    const idKey = String(loc.id || loc.name || '').toLowerCase();
    if (idKey.includes('chennai')) return { ...loc, left: 85.2, top: 13.2, labelPos: 'top' };
    if (idKey.includes('sriperumbudur')) return { ...loc, left: 80.5, top: 15.2, labelPos: 'left' };
    if (idKey.includes('kanchipuram')) return { ...loc, left: 75.8, top: 17.4, labelPos: 'left' };
    if (idKey.includes('chengalpattu')) return { ...loc, left: 81.2, top: 20.2, labelPos: 'bottom' };
    if (idKey.includes('nagapattinam')) return { ...loc, left: 77.2, top: 50.9, labelPos: 'left' };
    return loc;
  });
  const [selectedLocId, setSelectedLocId] = useState('chennai');
  const mapWrapperRef = useRef(null);
  const [mapSize, setMapSize] = useState({ width: 500, height: 580 });

  useEffect(() => {
    const el = mapWrapperRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setMapSize((prev) =>
          Math.abs(prev.width - rect.width) > 2 || Math.abs(prev.height - rect.height) > 2
            ? { width: Math.round(rect.width), height: Math.round(rect.height) }
            : prev
        );
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const resolvedMapLayout = useMemo(
    () => computeNonOverlappingMapLayout(locationsList, mapSize.width, mapSize.height),
    [locationsList, mapSize.width, mapSize.height]
  );

  // Measure actual rendered pin & label pill centers so dotted lines always reach the pill with zero gap
  const [leaderSegments, setLeaderSegments] = useState([]);
  useEffect(() => {
    const el = mapWrapperRef.current;
    if (!el || typeof el.querySelectorAll !== 'function') return;

    const updateSegments = () => {
      const wrapRect = el.getBoundingClientRect();
      if (wrapRect.width <= 0 || wrapRect.height <= 0) return;
      const buttons = el.querySelectorAll('.map-marker-btn');
      const segs = Array.from(buttons).map((btn) => {
        const pinEl = btn.querySelector('.map-pin-icon-box') || btn;
        const labelEl = btn.querySelector('.map-marker-label');
        const pRect = pinEl.getBoundingClientRect();
        const x1 = pRect.left + pRect.width / 2 - wrapRect.left;
        const y1 = pRect.top + pRect.height / 2 - wrapRect.top;
        if (!labelEl) return { x1, y1, x2: x1, y2: y1 };
        const lRect = labelEl.getBoundingClientRect();
        return {
          x1,
          y1,
          x2: lRect.left + lRect.width / 2 - wrapRect.left,
          y2: lRect.top + lRect.height / 2 - wrapRect.top,
        };
      });
      setLeaderSegments(segs);
    };

    const raf = requestAnimationFrame(updateSegments);
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) updateSegments();
      });
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [resolvedMapLayout, mapSize.width, mapSize.height, locationsList]);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Synchronize store data continuously
  useEffect(() => {
    const handleStorage = () => {
      try {
        const stored = localStorage.getItem('sezhiyam_store');
        if (stored) {
          setData(JSON.parse(stored));
        }
      } catch (e) { }
      try {
        const projects = localStorage.getItem('sezhiyam_admin_projects');
        const nalam = localStorage.getItem('sezhiyam_admin_nalam');
        const locations = localStorage.getItem('sezhiyam_admin_locations');
        const team = localStorage.getItem('sezhiyam_admin_team');
        const partners = localStorage.getItem('sezhiyam_admin_partners');
        const news = localStorage.getItem('sezhiyam_admin_news');
        setData((prev) => ({
          ...prev,
          ...(projects ? { projects: JSON.parse(projects) } : {}),
          ...(nalam ? { nalam: JSON.parse(nalam) } : {}),
          ...(locations ? { locations: JSON.parse(locations) } : {}),
          ...(team ? { team: JSON.parse(team) } : {}),
          ...(partners ? { partners: JSON.parse(partners) } : {}),
          ...(news ? { news: JSON.parse(news) } : {})
        }));
      } catch (e) { }
      try {
        const s = localStorage.getItem('sezhiyam_admin_site_sections');
        if (s) setSiteSections(ensurePartnersSection(JSON.parse(s)));
        const c = localStorage.getItem('sezhiyam_admin_site_content');
        if (c) setSiteContent(JSON.parse(c));
      } catch (e) { }
    };
    window.addEventListener('storage', handleStorage);

    // Fetch latest collections from server
    (async () => {
      try {
        const [projects, nalam, locations, team, partners, news, sections, content] = await Promise.all([
          fetchCollection('projects', DEFAULT_PROJECTS),
          fetchCollection('nalam', DEFAULT_NALAM),
          fetchCollection('locations', DEFAULT_LOCATIONS),
          fetchCollection('team', DEFAULT_TEAM),
          fetchCollection('partners', DEFAULT_PARTNERS),
          fetchCollection('news', DEFAULT_NEWS),
          fetchCollection('site_sections', DEFAULT_SECTIONS),
          fetchCollection('site_content', DEFAULT_SITE_CONTENT)
        ]);
        setData((prev) => ({
          ...prev,
          projects: Array.isArray(projects) ? projects : prev.projects,
          nalam: Array.isArray(nalam) ? nalam : prev.nalam,
          locations: Array.isArray(locations) ? locations : prev.locations,
          team: Array.isArray(team) ? team : prev.team,
          partners: Array.isArray(partners) ? partners : prev.partners,
          news: Array.isArray(news) ? news : prev.news,
        }));
        if (sections && Array.isArray(sections) && sections.length > 0) {
          setSiteSections(ensurePartnersSection(sections));
        }
        if (content && typeof content === 'object') {
          setSiteContent((prev) => ({ ...prev, ...content }));
        }
      } catch (e) { }
    })();

    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Helper for parsing clean numbers
  const parseCleanNumber = (val) => {
    if (!val) return 0;
    const cleaned = String(val).replace(/[^0-9]/g, '');
    const parsed = parseInt(cleaned, 10);
    return isNaN(parsed) ? 0 : parsed;
  };

  const currentProjects = sortProjectsDescending(Array.isArray(data.projects) ? data.projects : DEFAULT_PROJECTS);
  const currentNalam = Array.isArray(data.nalam) ? data.nalam : DEFAULT_NALAM;
  const currentTeam = Array.isArray(data.team) ? data.team : DEFAULT_TEAM;

  // Auto-advance team carousel slowly ("it should change one by one slowly")
  useEffect(() => {
    if (isTeamPaused || !currentTeam || currentTeam.length <= 1) return;
    const timer = setInterval(() => {
      setTeamIndex((prev) => (prev + 1) % currentTeam.length);
    }, 5500); // 5.5 seconds: smooth, slow, readable pace
    return () => clearInterval(timer);
  }, [isTeamPaused, currentTeam.length]);

  const handlePrevTeam = () => {
    setTeamIndex((prev) => (prev - 1 + currentTeam.length) % currentTeam.length);
  };
  const handleNextTeam = () => {
    setTeamIndex((prev) => (prev + 1) % currentTeam.length);
  };

  // Exact calculations from live initiative records
  const rawBeneficiaries = currentProjects.reduce((acc, p) => acc + parseCleanNumber(p.beneficiaries), 0) +
    currentNalam.reduce((acc, n) => acc + parseCleanNumber(n.screenings || n.beneficiaries), 0);

  // Real-time Funds Mobilized: sum funds across BOTH Projects and NALAM editions (prefer fundsReceived, fallback to fundsUsed)
  const rawFunds =
    currentProjects.reduce((acc, p) => acc + parseCleanNumber(p.fundsReceived || p.fundsUsed), 0) +
    currentNalam.reduce((acc, n) => acc + parseCleanNumber(n.fundsReceived || n.fundsUsed), 0);

  const rawCompletedProjects = currentProjects.length;
  const rawNalamCompleted = currentNalam.filter(n => (n.status || '').toLowerCase() === 'completed' || n.status === 'Active' || !n.status).length;
  const totalCompletedProjects = rawCompletedProjects + rawNalamCompleted;

  // Fixed Active Volunteers count set directly by Admin in Page Content & Media (Metric 05)
  const fixedVolunteersCount = parseCleanNumber(siteContent.stats?.metric5?.number) || 80;

  // Public Site Rounded Calculations with "+" symbol (exact raw numbers stay only in admin overview)
  // 1. Beneficiaries: approximate floor value to nearest 100 (never rounds up) — e.g. 1,833 -> 1,800+
  const roundedBeneficiaries = (() => {
    if (rawBeneficiaries <= 0) return 0;
    if (rawBeneficiaries >= 100) return Math.floor(rawBeneficiaries / 100) * 100;
    return rawBeneficiaries;
  })();

  // 2. Funds Mobilized: approximate floor value (never rounds up) — e.g. 2,38,550 -> ₹2,30,000+
  const roundedFunds = (() => {
    if (rawFunds <= 0) return 0;
    if (rawFunds >= 10000) return Math.floor(rawFunds / 10000) * 10000;
    if (rawFunds >= 1000) return Math.floor(rawFunds / 1000) * 1000;
    return rawFunds;
  })();

  // 3. Projects Completed: round off with "+" (e.g. 6 -> 5+, 23 -> 20+)
  const roundedProjects = (() => {
    if (totalCompletedProjects <= 0) return 5;
    if (totalCompletedProjects >= 5) {
      return Math.floor(totalCompletedProjects / 5) * 5;
    }
    return totalCompletedProjects;
  })();

  // 4. Active Volunteers: approximate floor value of fixed admin count (never rounds up) — e.g. 61 -> 60+
  const roundedVolunteers =
    fixedVolunteersCount >= 10
      ? Math.floor(fixedVolunteersCount / 10) * 10
      : fixedVolunteersCount;

  // Open Lightbox helper
  const openLightboxWith = (itemOrList, index = 0) => {
    if (Array.isArray(itemOrList)) {
      setLightboxState({
        isOpen: true,
        items: itemOrList,
        currentIndex: index,
      });
    } else {
      setLightboxState({
        isOpen: true,
        items: [itemOrList],
        currentIndex: 0,
      });
    }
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

  const closeLightbox = () => {
    setLightboxState((prev) => ({ ...prev, isOpen: false }));
  };

  // Contact form submission
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      alert('Please fill in your name, email, and message.');
      return;
    }

    const cleanPhone = contactForm.phone.replace(/\D/g, '');
    const newEnquiry = {
      id: `enq_${Date.now()}`,
      name: contactForm.name.trim(),
      email: contactForm.email.trim(),
      phone: cleanPhone ? `+91 ${cleanPhone}` : '',
      subject: contactForm.subject.trim() || 'General Inquiry',
      message: contactForm.message.trim(),
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Pending',
    };

    try {
      const stored = localStorage.getItem('sezhiyam_store');
      const storeData = stored ? JSON.parse(stored) : data;
      const enquiries = storeData.enquiries || [];
      storeData.enquiries = [newEnquiry, ...enquiries];
      localStorage.setItem('sezhiyam_store', JSON.stringify(storeData));
      setData(storeData);
    } catch (err) {
      console.warn('Error saving enquiry', err);
    }

    setContactSubmitted(true);

    // Fire email + Supabase save in the background (with keepalive) for instant UI response
    sendFormNotification({
      type: 'contact',
      ...newEnquiry,
    });

    setTimeout(() => {
      setContactSubmitted(false);
      setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
      alert('Thank you! Your message has been received by Sezhiyam Foundation. We will respond promptly.');
    }, 350);
  };

  const activeRegionData =
    locationsList.find((l) => l.id === selectedLocId || l.name === selectedLocId) ||
    locationsList[0] ||
    DEFAULT_LOCATIONS[0];

  // Merge regional activities with matching dynamic projects and NALAM editions (deduplicated)
  const regionActivities = (() => {
    const acts = [...(activeRegionData.activities || [])];

    const normalizeTitle = (str) =>
      String(str || '')
        .toLowerCase()
        .replace(/[—–\-&.,:;()/]+/g, ' ')
        .replace(/\b(mr|ms|mrs|dr)\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const normalizeDate = (str) => String(str || '').trim().toLowerCase();

    const getImgKey = (src) => {
      if (!src || typeof src !== 'string') return '';
      const clean = src.split('?')[0].split('#')[0].trim().toLowerCase();
      const parts = clean.split('/');
      return parts[parts.length - 1] || '';
    };

    const getWords = (str) =>
      normalizeTitle(str)
        .split(' ')
        .filter((w) => w.length >= 3);

    const findDuplicateIndex = (candidate) => {
      const cTitle = normalizeTitle(candidate.title);
      const cDate = normalizeDate(candidate.date);
      const cImg = getImgKey(candidate.img);
      const cWords = new Set(getWords(candidate.title));

      return acts.findIndex((existing) => {
        const eTitle = normalizeTitle(existing.title);
        if (!cTitle || !eTitle) return false;
        if (cTitle === eTitle) return true;

        const eDate = normalizeDate(existing.date);
        const eImg = getImgKey(existing.img);
        const sameDate = /^\d{2}\/\d{2}\/\d{4}$/.test(cDate) && cDate === eDate;

        // Same photo on the same date or with matching title words means it is the same event
        if (cImg && eImg && cImg === eImg) {
          if (sameDate) return true;
          const overlapCount = getWords(existing.title).filter((w) => cWords.has(w)).length;
          if (overlapCount >= 2) return true;
        }

        // Same exact date with overlapping meaningful title words
        if (sameDate) {
          const eWords = getWords(existing.title);
          const overlapCount = eWords.filter((w) => cWords.has(w)).length;
          if (overlapCount >= 2 || eTitle.includes(cTitle) || cTitle.includes(eTitle)) {
            return true;
          }
        }

        return false;
      });
    };

    currentProjects.forEach((p) => {
      const fullTitle = (p.fullTitle || p.title || '').trim();
      const pDist = (p.district || '').toLowerCase();
      const pCity = (p.city || '').toLowerCase();
      const locName = (activeRegionData.name || '').toLowerCase();
      const locId = (activeRegionData.id || '').toLowerCase();
      const localities = (activeRegionData.localities || '').toLowerCase();

      const matches =
        (pDist && (locName.includes(pDist) || locId.includes(pDist))) ||
        (pCity && localities.includes(pCity));

      if (matches && fullTitle) {
        const photos = p.photos && p.photos.length > 0 ? p.photos : (p.cover ? [p.cover] : []);
        const entry = {
          title: fullTitle,
          fullTitle,
          location: p.city ? `${p.city}, ${p.district || activeRegionData.name}` : (p.district || activeRegionData.name),
          date: p.date || 'Active Initiative',
          duration: p.duration || '1 day',
          beneficiaries: p.beneficiaries || '100',
          fundsReceived: p.fundsReceived || '',
          fundsUsed: p.fundsUsed || '',
          fundsUtilized: p.fundsUtilized || '',
          desc: p.desc || p.about || `${p.category || 'Welfare'} Initiative • ₹${p.fundsUsed || 'Funded'}`,
          about: p.about || p.desc || '',
          img: p.cover || photos[0] || 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
          cover: p.cover || photos[0] || '',
          photos,
          rawProject: p
        };

        const dupIdx = findDuplicateIndex(entry);
        if (dupIdx !== -1) {
          acts[dupIdx] = entry;
        } else {
          acts.unshift(entry);
        }
      }
    });

    currentNalam.forEach((n) => {
      const title = (n.title || '').trim();
      const nDist = (n.district || '').toLowerCase();
      const nLoc = (n.location || '').toLowerCase();
      const locName = (activeRegionData.name || '').toLowerCase();
      const locId = (activeRegionData.id || '').toLowerCase();

      const matches =
        (nDist && (locName.includes(nDist) || locId.includes(nDist))) ||
        (nLoc && locName.includes(nLoc));

      if (matches && title) {
        const entry = {
          title: title,
          location: n.location || activeRegionData.name,
          date: n.date || 'Festive Initiative',
          desc: n.desc || 'NALAM Community Welfare Initiative',
          img: n.img || 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
          photos: n.img ? [n.img] : []
        };

        const dupIdx = findDuplicateIndex(entry);
        if (dupIdx !== -1) {
          acts[dupIdx] = entry;
        } else {
          acts.unshift(entry);
        }
      }
    });

    return acts;
  })();

  // Parse date string into year and timestamp for accurate chronological sorting
  const parseInitiativeDate = (dateStr) => {
    if (!dateStr) return { year: '2026', timestamp: Date.now() };
    const str = String(dateStr).trim();

    // Check for 4-digit year e.g. 2024, 2025, 2026
    const yearMatch = str.match(/\b(202\d)\b/);
    const year = yearMatch ? yearMatch[1] : '2026';

    // Parse DD/MM/YYYY or DD-MM-YYYY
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



  // Combine all verified projects and NALAM editions for the Journey & Impact showcase
  const allImpactShowcase = (() => {
    const list = [];
    const seen = new Set();

    // Prioritize newest projects
    currentProjects.forEach((p, idx) => {
      const title = (p.fullTitle || p.title || '').trim();
      if (title && !seen.has(title.toLowerCase())) {
        seen.add(title.toLowerCase());
        const photos = p.photos && p.photos.length > 0 ? p.photos : (p.cover ? [p.cover] : []);
        list.push({
          id: `project-${idx}`,
          title: title,
          fullTitle: p.fullTitle || p.title,
          date: p.date || 'Recent Initiative',
          duration: p.duration || '1 day',
          category: p.category || 'Field Project',
          location: p.city ? `${p.city}, ${p.district || 'Tamil Nadu'}` : (p.district || 'Tamil Nadu'),
          district: p.district || '',
          city: p.city || '',
          beneficiaries: p.beneficiaries || '100',
          fundsReceived: p.fundsReceived || '',
          fundsUsed: p.fundsUsed || '',
          fundsUtilized: p.fundsUtilized || '',
          desc: p.desc || p.about || `${title} delivering direct grassroots support to ${p.beneficiaries ? p.beneficiaries + ' beneficiaries' : 'village families'} across Tamil Nadu.`,
          about: p.about || p.desc || '',
          img: p.cover || photos[0] || 'projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg',
          cover: p.cover || photos[0] || '',
          photos,
          useCoverOnly: Boolean(p.useCoverOnly),
          badge: `Featured ${p.category || 'Project'}`,
          reportPdf: p.reportPdf || null,
          rawProject: p
        });
      }
    });

    // NALAM editions
    currentNalam.forEach((n, idx) => {
      const title = (n.title || '').trim();
      if (title && !seen.has(title.toLowerCase())) {
        seen.add(title.toLowerCase());
        list.push({
          id: `nalam-${idx}`,
          title: title,
          fullTitle: n.title,
          date: n.date || 'Festive Welfare',
          duration: n.duration || 'Full Day',
          category: 'Community Care',
          location: n.location || (n.city ? `${n.city}, ${n.district || 'Tamil Nadu'}` : (n.district || 'Tamil Nadu')),
          district: n.district || '',
          city: n.city || '',
          beneficiaries: n.screenings || n.beneficiaries || '500+',
          fundsReceived: n.fundsReceived || '₹1,50,000',
          fundsUsed: n.fundsUsed || '₹1,50,000',
          fundsUtilized: '100%',
          desc: n.desc || 'Comprehensive community provision kit and welfare drive supporting families.',
          about: n.desc || '',
          img: n.img || 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
          cover: n.img || '',
          photos: n.photos && n.photos.length > 0 ? n.photos : (n.img ? [n.img] : []),
          badge: n.badge || `NALAM ${idx + 1}.0`,
          rawProject: n
        });
      }
    });

    if (list.length === 0) {
      list.push({
        id: 'fallback-0',
        title: 'Education Support — Merlin',
        date: '14/06/2025',
        category: 'Education Support',
        location: 'Our Lady of Health Higher Secondary School, Velankanni',
        desc: 'Student Merlin — 11th Standard school fees assistance, school supplies, and uniform support. Direct grassroots educational empowerment ensuring uninterrupted schooling.',
        img: 'projects/education-support-merlin/images/education-merlin.png',
        photos: ['projects/education-support-merlin/images/education-merlin.png'],
        badge: 'Featured Education Story'
      });
    }

    return list;
  })();

  const dominantStory = allImpactShowcase[0];
  const supportingStories = allImpactShowcase.slice(1, 4);

  // Helper to open lightbox with single or multiple photos of an event
  const triggerEventLightbox = (item) => {
    if (!item) return;
    const photos = item.photos && item.photos.length > 0 ? item.photos : (item.img ? [item.img] : []);
    if (photos.length > 1) {
      openLightboxWith(
        photos.map((src) => ({
          src,
          title: item.title,
          location: item.location,
          date: item.date
        }))
      );
    } else {
      openLightboxWith({
        src: item.img || photos[0] || 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
        title: item.title,
        location: item.location,
        date: item.date
      });
    }
  };


  // Render functions for dynamic layout reordering and visibility
  const renderHeroSection = () => (
    <section
      key="hero"
      id="hero"
      className="relative overflow-hidden bg-[#133024]"
    >
      {/* Background image with deep forest green gradient overlay */}
      <div className="absolute inset-0">
        <img
          src={siteContent.hero?.bgImage || "/images/uploads/hero-bg.jpg"}
          alt="Sezhiyam Foundation Community Action"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d281c]/95 via-[#133024]/85 to-[#1b4332]/65"></div>
      </div>

      <div className="relative mx-auto max-w-[1400px] px-6 lg:px-12 pt-28 pb-16 md:pt-32 md:pb-20 lg:pt-36 lg:pb-24">
        <div className="max-w-3xl">
          {/* Top welcome pill */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gold-400/20 backdrop-blur border border-gold-400/40 rounded-full text-gold-400 text-xs font-semibold tracking-wider uppercase mb-6">
            <span className="h-2 w-2 rounded-full bg-gold-400 animate-pulse"></span>
            {siteContent.hero?.welcomeBadge || "WELCOME TO SEZHIYAM FOUNDATION"}
          </div>

          {/* Main Headline */}
          <h1 className="mt-2 font-serif font-bold text-white text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.05]">
            {siteContent.hero?.headlinePart1 || 'Shaping Tamil Nadu with'}{' '}
            <span className="text-gold-400 italic">
              {siteContent.hero?.headlineHighlight || 'Heart'}
            </span>{' '}
            {siteContent.hero?.headlinePart2 || '& Purpose'}
          </h1>

          {/* Tagline */}
          <p className="mt-6 text-cream-100/90 text-base md:text-lg leading-relaxed max-w-2xl font-normal">
            {siteContent.hero?.tagline || "Together, We Can Create a Better Tomorrow"}
          </p>

          {/* Action Buttons */}
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setIsDonationOpen(true)}
              className="group inline-flex items-center gap-2 px-7 py-4 bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold rounded-full transition-all shadow-lg hover:shadow-xl transform active:scale-95 cursor-pointer text-sm sm:text-base"
            >
              <i className="far fa-heart text-base"></i>
              <span>{siteContent.hero?.primaryBtnText || "Donate Now"}</span>
              <i className="fas fa-arrow-right text-xs group-hover:translate-x-1 transition-transform"></i>
            </button>
            <a
              href={siteContent.hero?.secondaryBtnLink || "#about"}
              className="group inline-flex items-center gap-3 px-7 py-4 bg-white/10 backdrop-blur border border-white/30 text-white font-semibold rounded-full hover:bg-white hover:text-forest-950 transition-colors text-sm sm:text-base"
            >
              <i className="fas fa-play text-xs"></i>
              <span>{siteContent.hero?.secondaryBtnText || "Explore Our Work"}</span>
            </a>
          </div>

          {/* Sub Trust Markers */}
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-cream-200/75 uppercase tracking-widest font-semibold">
            {(siteContent.hero?.trustMarkers || ['✓ Registered NGO', '✓ Transparent Financials']).map((tm, tmIdx) => (
              <span key={tmIdx}>{tm}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );

  const renderStatsSection = () => (
    <section key="stats" id="stats" className="bg-[#FAF8F5] py-6 md:py-8 border-b border-cream-300">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 md:gap-8">
          {/* Metric 1: Established */}
          <div className="text-center">
            <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-100 text-forest-700 mb-4 border border-forest-200">
              <i className="far fa-heart text-2xl"></i>
            </div>
            <p className="font-serif font-bold text-forest-950 text-3xl md:text-4xl leading-none">
              <StatCounter target={2024} isYear={true} />
            </p>
            <p className="mt-2 text-xs uppercase tracking-widest text-forest-700 font-bold leading-snug">
              {siteContent.stats?.metric1?.label || "Established Year"}
            </p>
          </div>

          {/* Metric 2: Beneficiaries */}
          <div className="text-center">
            <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-100 text-forest-700 mb-4 border border-forest-200">
              <i className="fas fa-users text-xl"></i>
            </div>
            <p className="font-serif font-bold text-forest-950 text-3xl md:text-4xl leading-none">
              <StatCounter target={roundedBeneficiaries} suffix="+" />
            </p>
            <p className="mt-2 text-xs uppercase tracking-widest text-forest-700 font-bold leading-snug">
              {siteContent.stats?.metric2?.label || "Beneficiaries Reached"}
            </p>
          </div>

          {/* Metric 3: {siteContent.stats?.metric3?.label || "Funds Mobilized"} */}
          <div className="text-center">
            <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-100 text-forest-700 mb-4 border border-forest-200">
              <i className="fas fa-indian-rupee-sign text-xl"></i>
            </div>
            <p className="font-serif font-bold text-forest-950 text-3xl md:text-4xl leading-none">
              <StatCounter target={roundedFunds} suffix="+" prefix="₹" />
            </p>
            <p className="mt-2 text-xs uppercase tracking-widest text-forest-700 font-bold leading-snug">
              Funds Mobilized
            </p>
          </div>

          {/* Metric 4: {siteContent.stats?.metric4?.label || "Projects Completed"} */}
          <div className="text-center">
            <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-100 text-forest-700 mb-4 border border-forest-200">
              <i className="fas fa-building text-xl"></i>
            </div>
            <p className="font-serif font-bold text-forest-950 text-3xl md:text-4xl leading-none">
              <StatCounter target={roundedProjects} suffix="+" />
            </p>
            <p className="mt-2 text-xs uppercase tracking-widest text-forest-700 font-bold leading-snug">
              Projects Completed
            </p>
          </div>

          {/* Metric 5: {siteContent.stats?.metric5?.label || "Active Volunteers"} */}
          <div className="text-center col-span-2 sm:col-span-1 md:col-span-1 lg:col-span-1">
            <div className="mx-auto grid place-items-center h-14 w-14 rounded-full bg-forest-100 text-forest-700 mb-4 border border-forest-200">
              <i className="fas fa-user-group text-xl"></i>
            </div>
            <p className="font-serif font-bold text-forest-950 text-3xl md:text-4xl leading-none">
              <StatCounter target={roundedVolunteers} suffix="+" />
            </p>
            <p className="mt-2 text-xs uppercase tracking-widest text-forest-700 font-bold leading-snug">
              {siteContent.stats?.metric5?.label || "Active Volunteers"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );

  const renderAboutSection = () => (
    <section
      key="about"
      id="about"
      className="bg-white py-6 md:py-8 border-b border-cream-300 relative overflow-hidden"
    >
      <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left Column: Photos with overlapping badge & moment */}
          <div className="relative">
            {/* Main Volunteer Team Photo */}
            <div className="relative aspect-[4/3] max-h-[440px] w-full rounded-3xl overflow-hidden shadow-xl bg-cream-100 border border-cream-200">
              <img
                src={siteContent.about?.mainImage || "/images/uploads/about-volunteers.png"}
                alt="Sezhiyam Foundation Volunteers Team"
                className="w-full h-full object-cover object-top"
              />
            </div>

            {/* Overlapping Bottom-Right Accent Image */}
            <div className="absolute -bottom-4 -right-2 md:-right-4 w-28 md:w-36 aspect-square rounded-2xl overflow-hidden shadow-xl border-4 border-white bg-cream-100">
              <img
                src={siteContent.about?.accentImage || "/images/uploads/about-moment.jpg"}
                alt="Sezhiyam Community Moment"
                className="w-full h-full object-cover"
              />
            </div>

            {/* 2+ Years Badge Top-Left */}
            <div className="absolute -top-3 -left-3 bg-gold-500 text-forest-950 rounded-2xl px-4 py-2 shadow-lg max-w-[130px] border border-gold-400">
              <p className="font-serif text-base md:text-lg font-bold leading-tight text-center">{siteContent.about?.badge || "2+ Years"}</p>
            </div>
          </div>

          {/* Right Column: Editorial Text & Checklist */}
          <div>
            <span className="inline-block px-3.5 py-1 bg-forest-50 text-forest-800 text-xs font-semibold tracking-widest uppercase rounded-full border border-forest-200">
              {siteContent.about?.tag || "About Us"}
            </span>

            <h2 className="mt-3 font-serif font-bold text-forest-950 text-2xl md:text-3xl lg:text-4xl leading-tight">
              {siteContent.about?.titlePart1 || 'Building a Better Future Through'}{' '}
              <em className="text-gold-600 not-italic font-serif italic">
                {siteContent.about?.titleHighlight || 'Compassion'}
              </em>
            </h2>

            {(siteContent.about?.paragraphs || [
              'Sezhiyam Foundation is a social service organization dedicated to uplifting underserved communities and creating opportunities for a better tomorrow. What began as Makkalil Oruvan Foundation continues its journey as Sezhiyam Foundation, carrying forward the same commitment to compassion, service, and meaningful change.',
              'Through community welfare initiatives, educational support, health-related activities, livelihood development, and youth participation, we strive to address real community needs with care and responsibility. We believe that even a small act of kindness can create a lasting difference when people come together for a common purpose.',
              'Our mission is not just to provide immediate support, but to encourage self-reliance, strengthen communities, and create sustainable positive change.'
            ]).map((pText, pIdx) => (
              <p key={pIdx} className="mt-2.5 text-forest-800/85 leading-relaxed text-sm font-normal">
                {pText}
              </p>
            ))}

            {/* Values Checklist */}
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
              {(siteContent.about?.pillars || [
                'Community Empowerment',
                'Education for All',
                'Health and Well-being',
                'Sustainable Livelihoods',
                'Youth Volunteering',
              ]).map((item, idx) => (
                <li key={idx} className="flex items-center gap-2.5">
                  <span className="grid place-items-center h-5 w-5 rounded-full bg-forest-100 text-forest-700 shrink-0 border border-forest-200">
                    <i className="fas fa-check text-[10px]"></i>
                  </span>
                  <span className="text-forest-900 font-medium text-sm">{item}</span>
                </li>
              ))}
            </ul>

            {/* Learn More & Our SOP Buttons (side-by-side on mobile too) */}
            <div className="mt-5 flex flex-nowrap items-center gap-2 sm:gap-3">
              <a
                href={siteContent.about?.ctaLink || "#reach"}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 px-3.5 sm:px-6 bg-forest-800 hover:bg-forest-700 text-white text-xs sm:text-sm font-semibold rounded-full transition-colors shadow-md whitespace-nowrap"
              >
                <span>{siteContent.about?.ctaText || "Learn More About Us"}</span>
                <i className="fas fa-arrow-right text-[10px] sm:text-xs"></i>
              </a>
              {(siteContent.about?.sopPdf || '/documents/Sezhiyam_Foundation_SOP.pdf') && (
                <button
                  type="button"
                  onClick={() => setIsSopModalOpen(true)}
                  className="group inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 pl-1.5 pr-3 sm:pl-2 sm:pr-5 bg-gradient-to-r from-[#D4AF37] via-[#E5C158] to-[#C59B27] hover:brightness-105 text-[#133024] border border-amber-200/80 text-xs sm:text-sm font-bold tracking-wide rounded-full shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/30 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span className="w-6 h-6 rounded-full bg-[#133024] text-[#E5C158] flex items-center justify-center shadow-inner shrink-0 group-hover:scale-105 transition-transform">
                    <i className="fas fa-file-shield text-[10px]"></i>
                  </span>
                  <span>Our SOP</span>
                  <i className="fas fa-arrow-up-right-from-square text-[9px] sm:text-[10px] opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"></i>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  const renderPillarsSection = () => {
    const pillarsContent = siteContent.pillars || DEFAULT_SITE_CONTENT.pillars;
    const pillarItems =
      Array.isArray(pillarsContent.items) && pillarsContent.items.length > 0
        ? pillarsContent.items
        : DEFAULT_SITE_CONTENT.pillars.items;

    const getPillarTheme = (theme) => {
      switch (theme) {
        case 'gold':
          return {
            iconBox: 'bg-gold-100 border-gold-300 text-gold-600',
            codeText: 'text-gold-700',
          };
        case 'emerald':
          return {
            iconBox: 'bg-emerald-100 border-emerald-300 text-emerald-700',
            codeText: 'text-emerald-700',
          };
        default:
          return {
            iconBox: 'bg-forest-100 border-forest-300 text-forest-700',
            codeText: 'text-forest-700',
          };
      }
    };

    return (
      <section key="pillars" id="pillars" className="py-8 md:py-10 bg-[#FAF8F5] border-b border-cream-300 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-8">
          {/* Vision & Mission */}
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-2 md:gap-6">
            <div className="editorial-card p-5 sm:p-8 rounded-2xl bg-white border border-cream-300 space-y-3 w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gold-100 border border-gold-300 text-gold-600 flex items-center justify-center text-lg shadow-xs shrink-0">
                  <i className="fas fa-eye"></i>
                </div>
                <h3 className="text-2xl font-bold font-serif text-forest-950">
                  {pillarsContent.visionTitle || DEFAULT_SITE_CONTENT.pillars.visionTitle}
                </h3>
              </div>
              <p className="text-forest-800/85 text-sm sm:text-base leading-relaxed">
                {pillarsContent.visionText || DEFAULT_SITE_CONTENT.pillars.visionText}
              </p>
            </div>

            <div className="editorial-card p-5 sm:p-8 rounded-2xl bg-white border border-cream-300 space-y-3 w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-forest-100 border border-forest-300 text-forest-700 flex items-center justify-center text-lg shadow-xs shrink-0">
                  <i className="fas fa-bullseye"></i>
                </div>
                <h3 className="text-2xl font-bold font-serif text-forest-950">
                  {pillarsContent.missionTitle || DEFAULT_SITE_CONTENT.pillars.missionTitle}
                </h3>
              </div>
              <p className="text-forest-800/85 text-sm sm:text-base leading-relaxed">
                {pillarsContent.missionText || DEFAULT_SITE_CONTENT.pillars.missionText}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-5 sm:mb-8 space-y-2 text-center sm:text-left">
              <span className="ngo-badge-forest">
                <i className="fas fa-heart text-xs"></i> {pillarsContent.badge || 'Guiding Principles'}
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-forest-950 tracking-tight">
                {pillarsContent.title || 'Ethical Pillars'}
              </h2>
              <p className="text-forest-800/80 text-base max-w-xl">
                {pillarsContent.subtitle || 'Core humanitarian values anchoring every field drive we undertake.'}
              </p>
              <p className="md:hidden text-[11px] font-bold uppercase tracking-wider text-forest-600/80 flex items-center justify-center sm:justify-start gap-1.5 pt-1">
                <span>Swipe to explore</span>
                <i className="fas fa-arrow-right text-[10px] text-gold-600"></i>
              </p>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-3 md:gap-8">
              {pillarItems.map((pillar, idx) => {
                const style = getPillarTheme(pillar.theme);
                return (
                  <div key={idx} className="editorial-card p-5 sm:p-8 rounded-2xl bg-white border border-cream-300 space-y-3 sm:space-y-4 w-[80vw] max-w-[300px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink">
                    <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center text-xl shadow-sm ${style.iconBox}`}>
                      <i className={pillar.icon || 'fas fa-heart'}></i>
                    </div>
                    <span className={`text-xs font-bold uppercase tracking-wider block ${style.codeText}`}>
                      {pillar.code || `Pillar ${String(idx + 1).padStart(2, '0')}`}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold font-serif text-forest-950">{pillar.title}</h3>
                    <p className="text-forest-800/80 text-sm leading-relaxed">{pillar.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  };

  const renderReachSection = () => (
    <section
      key="reach"
      id="reach"
      className="scroll-mt-24 py-8 md:py-10 bg-[#FAF8F5] border-b border-cream-300 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-8">
        <div className="space-y-3 text-center sm:text-left max-w-3xl">
          <span className="ngo-badge-forest">
            <i className="fas fa-map-location-dot text-xs"></i> Ground Footprint
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-forest-950 tracking-tight">
            Where We Work
          </h2>
          <p className="text-forest-800/80 text-base font-serif italic leading-relaxed">
            "Our journey has taken us across communities, bringing support, care, education and opportunities
            where they are needed."
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left: Interactive Tamil Nadu Vector Map */}
          <div className="lg:col-span-7 map-container-card p-6 sm:p-8 flex flex-col justify-between relative bg-white border border-cream-300 rounded-3xl shadow-sm">
            <div className="flex items-center justify-between border-b border-cream-300 pb-4 mb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700 block">
                  Statewide Presence
                </span>
                <h3 className="text-2xl font-bold font-serif text-forest-950">TAMIL NADU</h3>
              </div>
              <span className="ngo-badge-forest text-[10px]">
                <i className="fas fa-hand-pointer text-gold-600"></i> Click Location to View
              </span>
            </div>

            {/* Vector Map Wrapper locked to exact SVG 500:580 aspect ratio so pins always land accurately */}
            <div ref={mapWrapperRef} className="map-svg-wrapper my-auto relative w-full max-w-[520px] aspect-[500/580] mx-auto">
              <svg
                viewBox="0 0 500 580"
                className="w-full h-full drop-shadow-sm"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="tnGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#EBF7EE" />
                    <stop offset="50%" stopColor="#DEF0E3" />
                    <stop offset="100%" stopColor="#CBE5D3" />
                  </linearGradient>
                  <filter id="mapGlow" x="-10%" y="-10%" width="120%" height="120%">
                    <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#1B4332" floodOpacity="0.12" />
                  </filter>
                </defs>

                {/* Geographically Complete & Accurate Tamil Nadu State Boundary */}
                <path
                  d="M 159.2 545.2 L 151.4 541.1 L 137.1 529.6 L 139.1 526.9 L 142.8 526.2 L 144.4 524.1 L 142.9 522.4 L 146.5 517.5 L 148.0 512.7 L 152.7 509.3 L 154.7 505.5 L 151.6 498.5 L 148.1 495.8 L 144.8 488.0 L 152.8 477.5 L 152.0 474.0 L 148.7 471.6 L 144.2 463.3 L 141.9 461.6 L 143.6 458.2 L 146.0 458.4 L 147.3 454.6 L 153.2 447.9 L 152.1 443.8 L 154.6 434.8 L 159.8 427.6 L 159.9 422.7 L 162.5 418.9 L 165.0 418.9 L 165.9 412.7 L 164.3 413.3 L 162.4 410.2 L 156.6 405.7 L 153.3 408.2 L 150.0 407.4 L 146.6 404.3 L 143.7 404.2 L 151.2 386.8 L 149.3 384.6 L 150.2 381.0 L 148.6 380.5 L 148.5 376.7 L 153.6 369.9 L 152.0 366.6 L 152.6 364.5 L 147.1 359.3 L 146.9 357.6 L 150.9 355.2 L 153.2 356.1 L 155.1 345.7 L 152.9 345.4 L 152.8 342.7 L 149.4 337.8 L 150.1 334.3 L 144.5 333.7 L 139.2 337.6 L 136.4 337.9 L 133.1 340.5 L 132.7 342.7 L 126.3 346.6 L 119.3 345.4 L 118.0 342.8 L 111.7 338.9 L 113.4 332.9 L 110.3 327.6 L 111.5 325.1 L 112.5 311.2 L 110.5 310.6 L 110.2 307.5 L 116.6 307.1 L 115.1 302.9 L 118.7 295.4 L 118.4 291.1 L 115.5 291.0 L 111.8 285.2 L 95.5 279.5 L 96.2 275.9 L 100.9 269.1 L 103.7 267.6 L 103.9 260.1 L 99.9 259.4 L 98.9 257.1 L 102.2 254.5 L 102.7 252.5 L 99.9 250.1 L 92.6 254.5 L 83.6 255.3 L 80.3 252.9 L 75.6 253.4 L 76.0 250.2 L 82.4 247.2 L 84.4 244.8 L 84.9 238.9 L 76.6 236.0 L 67.9 229.6 L 63.9 229.9 L 59.9 227.1 L 58.1 227.3 L 55.1 219.1 L 59.4 215.9 L 61.6 218.8 L 64.8 216.4 L 68.8 215.8 L 69.8 213.2 L 73.5 212.8 L 81.5 206.1 L 84.1 207.6 L 87.0 214.3 L 91.1 215.3 L 111.0 215.2 L 113.3 216.6 L 112.1 212.3 L 119.1 197.5 L 124.9 199.2 L 126.2 197.0 L 129.0 195.7 L 135.6 202.8 L 138.4 202.6 L 138.3 199.6 L 150.4 197.6 L 151.4 195.8 L 155.6 196.2 L 159.6 199.8 L 165.3 198.4 L 168.3 200.2 L 170.4 197.4 L 174.5 183.7 L 178.8 184.5 L 191.8 182.7 L 193.8 176.6 L 201.3 166.9 L 197.1 161.1 L 185.9 158.6 L 177.0 159.7 L 172.5 158.2 L 172.4 155.0 L 174.1 151.6 L 177.7 151.7 L 185.9 143.9 L 187.2 134.7 L 185.4 133.1 L 186.1 130.4 L 183.4 129.3 L 182.7 123.8 L 185.2 118.6 L 184.5 114.9 L 190.3 113.3 L 192.1 115.5 L 198.0 114.2 L 199.9 112.1 L 199.9 109.2 L 203.1 106.3 L 203.6 97.4 L 207.0 95.6 L 212.2 95.7 L 215.9 93.7 L 216.8 95.4 L 214.7 98.7 L 216.9 100.1 L 219.2 99.2 L 221.6 100.2 L 224.3 99.3 L 225.5 97.3 L 229.8 98.5 L 235.3 104.0 L 244.4 106.0 L 245.3 111.5 L 248.8 111.6 L 250.7 114.5 L 258.5 118.9 L 267.3 118.2 L 266.9 114.0 L 270.3 113.5 L 270.4 109.4 L 275.2 111.8 L 275.4 106.4 L 278.8 104.0 L 282.6 89.8 L 281.4 84.2 L 284.7 81.9 L 289.4 81.9 L 290.3 76.8 L 293.8 78.1 L 297.2 77.2 L 299.7 74.9 L 302.4 75.9 L 307.1 74.1 L 307.1 80.2 L 310.1 75.8 L 315.7 75.2 L 320.7 76.7 L 325.0 80.9 L 327.7 79.6 L 332.8 81.4 L 335.6 78.7 L 335.2 75.0 L 339.6 73.4 L 339.1 68.4 L 346.7 72.7 L 348.6 71.0 L 352.0 71.0 L 351.1 67.8 L 354.5 65.1 L 358.3 65.4 L 360.4 62.8 L 360.3 60.7 L 357.0 60.3 L 356.6 54.9 L 355.1 52.0 L 364.3 50.6 L 368.3 51.2 L 368.6 57.5 L 371.8 58.8 L 374.8 56.0 L 381.0 56.8 L 382.2 60.2 L 385.5 62.8 L 386.8 60.9 L 389.4 63.6 L 392.7 60.4 L 387.0 57.2 L 390.2 53.6 L 392.4 55.5 L 394.8 53.1 L 405.6 50.0 L 408.2 47.4 L 406.4 43.1 L 409.6 42.6 L 409.5 38.9 L 412.9 38.0 L 414.9 32.2 L 419.5 33.4 L 419.6 37.0 L 433.6 37.4 L 435.1 38.5 L 437.2 30.0 L 443.1 41.1 L 444.9 56.8 L 440.7 69.8 L 436.8 89.3 L 436.3 103.9 L 428.1 127.2 L 427.0 134.5 L 425.2 139.2 L 417.5 147.2 L 401.2 172.0 L 397.9 173.2 L 397.0 176.8 L 398.6 177.5 L 397.0 182.3 L 393.8 181.2 L 391.7 181.9 L 388.4 185.5 L 387.8 180.2 L 385.6 178.8 L 383.4 183.6 L 387.6 187.1 L 382.3 189.4 L 387.5 191.0 L 390.3 190.0 L 393.0 194.4 L 387.2 193.1 L 387.1 196.2 L 385.6 198.5 L 392.8 199.6 L 389.1 220.1 L 397.3 239.6 L 396.5 242.4 L 398.5 256.2 L 398.5 272.8 L 388.3 273.3 L 389.3 276.6 L 385.7 275.8 L 386.0 279.6 L 391.0 282.7 L 395.5 283.9 L 395.2 287.5 L 398.0 289.3 L 398.2 307.4 L 401.0 337.1 L 398.9 340.9 L 390.2 341.9 L 362.1 337.8 L 353.4 337.8 L 352.1 339.9 L 345.9 342.6 L 342.6 346.0 L 343.8 347.3 L 340.7 349.9 L 338.9 354.7 L 338.8 358.1 L 341.2 362.9 L 340.5 365.1 L 331.8 374.5 L 328.9 379.0 L 328.7 381.7 L 315.5 397.1 L 313.6 402.6 L 310.8 406.0 L 308.2 418.6 L 311.1 423.5 L 318.9 431.1 L 323.7 434.2 L 337.5 435.6 L 342.5 434.8 L 346.9 431.4 L 349.1 433.2 L 347.1 436.1 L 350.2 441.6 L 345.8 439.2 L 338.6 438.0 L 335.4 435.8 L 326.0 437.8 L 315.5 436.5 L 310.3 437.2 L 308.7 438.8 L 305.5 438.1 L 291.5 442.7 L 290.4 444.6 L 287.6 444.0 L 283.9 445.0 L 284.2 447.2 L 277.5 450.1 L 273.4 449.4 L 261.9 451.7 L 244.0 465.2 L 238.9 473.5 L 237.8 480.9 L 238.6 483.8 L 241.1 486.0 L 235.7 492.8 L 236.3 500.6 L 234.9 505.4 L 236.2 509.7 L 228.6 518.2 L 228.8 522.0 L 221.8 524.1 L 212.2 531.7 L 207.5 533.4 L 204.0 538.1 L 203.0 541.9 L 199.6 543.5 L 197.3 541.7 L 183.7 544.0 L 181.5 546.1 L 180.5 550.0 L 159.2 545.2 Z M 383.1 179.1 L 383.0 174.8 L 379.6 178.9 L 383.1 179.1 Z M 378.7 182.6 L 377.9 179.4 L 376.0 185.1 L 376.6 187.3 L 379.6 186.9 L 380.8 184.0 L 378.7 182.6 Z"
                  fill="url(#tnGradient)"
                  stroke="#2D6A4F"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  filter="url(#mapGlow)"
                />
              </svg>

              {/* Dotted leader lines connecting every pin all the way to its label pill */}
              {resolvedMapLayout.length > 0 && (
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox={`0 0 ${mapSize.width} ${mapSize.height}`}
                  preserveAspectRatio="none"
                  style={{ zIndex: 15 }}
                >
                  {resolvedMapLayout.map((layout, idx) => {
                    const seg = leaderSegments[idx];
                    return (
                      <line
                        key={`leader-${idx}`}
                        x1={seg ? seg.x1 : layout.pinPx.x}
                        y1={seg ? seg.y1 : layout.pinPx.y}
                        x2={seg ? seg.x2 : layout.labelCenterPx.x}
                        y2={seg ? seg.y2 : layout.labelCenterPx.y}
                        stroke="#2D6A4F"
                        strokeOpacity="0.6"
                        strokeWidth="1.25"
                        strokeDasharray="3 2"
                      />
                    );
                  })}
                </svg>
              )}

              {/* Dynamic Map Pin Markers with Auto Collision-Free Layout */}
              {locationsList.map((loc, idx) => {
                const isSelected = selectedLocId === (loc.id || loc.name);
                const layout = resolvedMapLayout[idx];
                const markerLeft = layout ? layout.leftPct : loc.left;
                const markerTop = layout ? layout.topPct : loc.top;
                const labelPos = (layout && layout.labelPos) || loc.labelPos || 'right';
                const labelInlineStyle = layout
                  ? {
                    left: `${layout.relLeft}px`,
                    top: `${layout.relTop}px`,
                    right: 'auto',
                    bottom: 'auto',
                    transform: 'none',
                  }
                  : undefined;

                return (
                  <button
                    key={loc.id || idx}
                    className={`map-marker-btn ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setSelectedLocId(loc.id || loc.name)}
                    style={{ left: `${markerLeft}%`, top: `${markerTop}%` }}
                    aria-label={loc.name}
                  >
                    <span className="map-marker-pulse"></span>
                    <div className="map-pin-icon-box">
                      <i className="fas fa-location-dot"></i>
                    </div>
                    <span
                      className={`map-marker-label label-pos-${labelPos}`}
                      style={labelInlineStyle}
                    >
                      {loc.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compass & Caption Footer */}
            <div className="pt-4 mt-4 border-t border-cream-300 flex items-center justify-between text-xs text-forest-700">
              <div className="flex items-center gap-2 font-bold">
                <i className="fas fa-compass text-forest-600 text-base"></i>
                <span>TAMIL NADU, INDIA</span>
              </div>
              <span className="text-[11px] font-medium text-forest-600">
                {locationsList.length} Active Operational Regions
              </span>
            </div>
          </div>

          {/* Right: Location Details & Documented Initiatives Panel */}
          <div
            className="lg:col-span-5 editorial-card p-6 sm:p-7 bg-white border border-cream-300 shadow-md flex flex-col justify-between"
            id="whereWeWorkPanel"
          >
            <div className="space-y-4">
              {/* Panel Header */}
              <div className="border-b border-cream-200 pb-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700">
                    {activeRegionData.tag || activeRegionData.status}
                  </span>
                  <span className="ngo-badge-forest text-[10px]">
                    <i className="fas fa-layer-group text-gold-600 mr-1"></i> {regionActivities.length} Documented {regionActivities.length === 1 ? 'Initiative' : 'Initiatives'}
                  </span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold font-serif text-forest-950">
                  {activeRegionData.name}
                </h3>
                <p className="text-xs text-forest-700 font-medium leading-relaxed">
                  {activeRegionData.localities || activeRegionData.desc}
                </p>
              </div>

              {/* Activities List */}
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {regionActivities && regionActivities.length > 0 ? (
                  regionActivities.map((act, idx) => (
                    <div
                      key={idx}
                      className="region-activity-item cursor-pointer"
                      onClick={() => {
                        if (act.rawProject) {
                          setSelectedProjectDetail(act.rawProject);
                        } else {
                          setSelectedProjectDetail(act);
                        }
                      }}
                    >
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-cream-100 shrink-0 border border-cream-200">
                        <img
                          src={act.img}
                          alt={act.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-forest-700 bg-cream-100 px-2 py-0.5 rounded-full border border-cream-300">
                            <i className="fas fa-calendar mr-1 text-gold-600"></i> {act.date}
                          </span>
                        </div>
                        <h4 className="font-bold text-xs sm:text-sm font-serif text-forest-950 truncate">
                          {act.title}
                        </h4>
                        <p className="text-[11px] font-semibold text-forest-700 truncate">
                          <i className="fas fa-location-dot text-forest-600 mr-1"></i> {act.location}
                        </p>
                        <p className="text-[11px] text-forest-800/80 line-clamp-1">{act.desc}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center bg-cream-50 rounded-2xl border border-cream-200 space-y-2">
                    <i className="fas fa-location-dot text-forest-700 text-2xl"></i>
                    <h4 className="font-bold text-sm text-forest-950 font-serif">{activeRegionData.name}</h4>
                    <p className="text-xs text-forest-700 leading-relaxed">{activeRegionData.desc}</p>
                    <span className="inline-block mt-2 px-3 py-1 bg-forest-100 text-forest-800 rounded-full text-[10px] font-bold">
                      {activeRegionData.status || 'Active Outreach'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer link to Gallery */}
            <div className="pt-4 mt-4 border-t border-cream-200">
              <a
                href="projects.html"
                className="w-full py-2.5 rounded-xl bg-forest-800 hover:bg-forest-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
              >
                <span>Explore {activeRegionData.name} in Our Projects</span>
                <i className="fas fa-arrow-right text-gold-400"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );



  const renderImpactSection = () => (
    <section
      key="impact"
      id="impact"
      className="py-8 md:py-10 bg-[#FAF8F5] border-b border-cream-300 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 text-center sm:text-left">
            <span className="ngo-badge-forest">
              <i className="fas fa-heart text-xs"></i> Documented Highlights
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-forest-950 tracking-tight">
              Our Journey & Impact
            </h2>
            <p className="text-forest-800/80 text-base font-serif italic max-w-2xl">
              "A few meaningful highlights from our verified grassroots work across Tamil Nadu."
            </p>
          </div>

          <div className="hidden sm:block text-right">
            <a
              href="projects.html"
              className="inline-flex items-center gap-2 text-xs font-bold text-forest-800 hover:text-forest-950 uppercase tracking-wider bg-white px-5 py-2.5 rounded-full border border-cream-300 shadow-sm hover:shadow transition group"
            >
              <span>Explore All Projects</span>
              <i className="fas fa-arrow-right text-gold-600 transition-transform group-hover:translate-x-1"></i>
            </a>
          </div>
        </div>

        {/* Editorial Impact Showcase: 1 Dominant Featured Story + 3 Supporting Stack Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* 1. Dominant Featured Story */}
          {dominantStory && (
            <div
              className="lg:col-span-7 editorial-card overflow-hidden bg-white border border-cream-300 rounded-3xl shadow-xl flex flex-col justify-between group cursor-pointer"
              onClick={() => setSelectedProjectDetail(dominantStory)}
            >
              <div className="relative h-64 sm:h-72 overflow-hidden bg-cream-100">
                <AutoSlideshowImg
                  photos={dominantStory.photos}
                  cover={dominantStory.cover || dominantStory.img}
                  useCoverOnly={Boolean(dominantStory.useCoverOnly)}
                  alt={dominantStory.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 z-[2] bg-gradient-to-t from-forest-950/85 via-forest-950/25 to-transparent flex items-end p-6 sm:p-8">
                  <div className="space-y-2 text-white">
                    <div className="flex items-center gap-2">
                      <span className="ngo-badge-gold text-[10px]">
                        <i className="fas fa-star mr-1"></i> {dominantStory.badge || 'Featured Initiative'}
                      </span>
                      <span className="text-[11px] font-bold text-cream-200 bg-white/20 backdrop-blur-sm px-2.5 py-0.5 rounded-full">
                        <i className="fas fa-calendar mr-1 text-gold-400"></i> {dominantStory.date}
                      </span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight">
                      {dominantStory.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-cream-200 flex items-center gap-1.5">
                      <i className="fas fa-location-dot text-gold-400"></i> {dominantStory.location}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4 bg-white flex flex-col justify-between flex-grow">
                <p className="text-forest-800/90 text-sm sm:text-base leading-relaxed font-normal line-clamp-3">
                  {dominantStory.desc}
                </p>
                <div className="pt-4 border-t border-cream-200 flex items-center justify-between text-xs font-bold text-forest-800 group-hover:text-forest-950">
                  <span className="flex items-center gap-2">
                    <i className="fas fa-file-invoice text-gold-600"></i> View Project Report & Finances
                  </span>
                  <span className="px-4 py-2 rounded-full bg-forest-50 group-hover:bg-forest-800 group-hover:text-white transition flex items-center gap-1.5">
                    Expand Details &rarr;
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 2. Supporting Card Stack */}
          <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
            {supportingStories.map((story, sIdx) => (
              <div
                key={sIdx}
                className="editorial-card p-5 rounded-2xl bg-white border border-cream-300 shadow-md hover:shadow-lg transition group cursor-pointer flex gap-4 items-center"
                onClick={() => setSelectedProjectDetail(story)}
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-cream-100 shrink-0 relative border border-cream-200">
                  <AutoSlideshowImg
                    photos={story.photos}
                    cover={story.cover || story.img}
                    useCoverOnly={Boolean(story.useCoverOnly)}
                    alt={story.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-forest-700 bg-forest-50 px-2 py-0.5 rounded-full border border-forest-200">
                      {story.category}
                    </span>
                    <span className="text-[10px] text-forest-600 font-semibold">{story.date}</span>
                  </div>
                  <h4 className="text-base font-bold font-serif text-forest-950 group-hover:text-forest-700 transition leading-snug truncate">
                    {story.title}
                  </h4>
                  <p className="text-[11px] text-forest-700 truncate font-semibold">
                    <i className="fas fa-location-dot text-forest-600 mr-1"></i> {story.location}
                  </p>
                  <p className="text-xs text-forest-800/80 line-clamp-1 font-normal">
                    {story.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA: Explore All Impact in Gallery */}
        <div className="mt-10 sm:mt-12 text-center space-y-3 pt-4">
          <a
            href="projects.html"
            className="inline-flex items-center gap-3 px-8 sm:px-10 py-4 rounded-full bg-forest-800 hover:bg-forest-700 text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-lg hover:shadow-xl transition transform active:scale-95 border border-forest-600 group"
          >
            <span>EXPLORE ALL PROJECTS &rarr;</span>
          </a>
          <p className="text-xs text-forest-700 font-medium">
            Explore our complete visual archive of documented ground initiatives across Tamil Nadu.
          </p>
        </div>
      </div>
    </section>
  );

  const renderWingsSection = () => {
    const wingsContent = siteContent.wings || DEFAULT_SITE_CONTENT.wings;
    const wingsItems =
      Array.isArray(wingsContent.items) && wingsContent.items.length > 0
        ? wingsContent.items
        : DEFAULT_SITE_CONTENT.wings.items;

    const iconThemeClasses = {
      gold: 'bg-gold-100 border-gold-300 text-gold-600',
      pink: 'bg-pink-100 border-pink-200 text-pink-600',
      forest: 'bg-forest-100 border-forest-300 text-forest-700',
      emerald: 'bg-emerald-100 border-emerald-300 text-emerald-700',
    };

    return (
      <section
        key="wings"
        id="wings"
        className="py-8 md:py-10 bg-[#FAF8F5] border-b border-cream-300 relative overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="mb-5 sm:mb-8 space-y-2 text-center sm:text-left">
            <span className="ngo-badge-forest">
              <i className="fas fa-hands-holding-circle text-xs"></i> {wingsContent.badge || 'Organizational Wings'}
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-forest-950 tracking-tight">
              {wingsContent.title || 'Four Wings, One Mission'}
            </h2>
            <p className="text-forest-800/80 text-base">
              {wingsContent.subtitle || 'Focused organizational wings driving specialized humanitarian initiatives.'}
            </p>
            <p className="md:hidden text-[11px] font-bold uppercase tracking-wider text-forest-600/80 flex items-center justify-center sm:justify-start gap-1.5 pt-1">
              <span>Swipe to explore</span>
              <i className="fas fa-arrow-right text-[10px] text-gold-600"></i>
            </p>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-8">
            {wingsItems.map((wing, wIdx) => {
              const badgeTheme = iconThemeClasses[wing.iconTheme] || iconThemeClasses.forest;
              const fallbackCode = `WING ${String(wIdx + 1).padStart(2, '0')}`;
              const wingNameLower = String(wing.name || '').toLowerCase();
              let filterKey = 'community';
              if (wingNameLower.includes('educat') || wingNameLower.includes('student') || wingNameLower.includes('youth')) filterKey = 'education';
              else if (wingNameLower.includes('women') || wingNameLower.includes('empower')) filterKey = 'women';
              else if (wingNameLower.includes('med') || wingNameLower.includes('health')) filterKey = 'medical';
              else if (wingNameLower.includes('food') || wingNameLower.includes('relief')) filterKey = 'food';
              else if (wingNameLower.includes('env') || wingNameLower.includes('nature') || wingNameLower.includes('green')) filterKey = 'environment';
              else if (wingNameLower.includes('nalam')) filterKey = 'nalam';
              const targetUrl = `projects.html?filter=${encodeURIComponent(filterKey)}`;
              return (
                <a
                  key={`${wing.code || fallbackCode}-${wIdx}`}
                  href={targetUrl}
                  title={`View ${wing.name} projects`}
                  className="wing-card editorial-card p-5 sm:p-6 rounded-2xl bg-white border border-cream-300 flex flex-col justify-between w-[80vw] max-w-[300px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink cursor-pointer hover:border-forest-500/60 hover:shadow-lg transition group"
                >
                  <div className="space-y-4">
                    <div
                      className={`w-12 h-12 rounded-xl border flex items-center justify-center text-xl shadow-sm ${badgeTheme}`}
                    >
                      <i className={wing.icon || 'fas fa-hands-holding-circle'}></i>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700 block">
                      {wing.code || fallbackCode}
                    </span>
                    <h3 className="text-xl font-bold font-serif text-forest-950">{wing.name}</h3>
                    <p className="text-forest-800/80 text-xs leading-relaxed">{wing.desc}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-cream-200 flex items-center gap-4 bg-cream-50 p-3 rounded-xl border border-cream-200">
                    {wing.inchargePhoto ? (
                      <div className="wing-photo-frame">
                        <img
                          src={wing.inchargePhoto}
                          alt={wing.inchargeName || wing.name}
                          className="wing-incharge-photo"
                        />
                      </div>
                    ) : (
                      <div className="wing-photo-frame bg-forest-100 text-forest-700">
                        <i className={`${wing.fallbackIcon || 'fas fa-user-doctor'} text-2xl`}></i>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-forest-950 tracking-tight leading-snug">
                        {wing.inchargeName || 'Operational Team'}
                      </h4>
                      <span className="text-xs text-forest-700 font-semibold block mt-0.5">
                        {wing.inchargeRole || 'Wing Incharge'}
                      </span>
                      <span className="text-[11px] text-forest-600 font-medium block mt-0.5">
                        {wing.inchargeDept || wing.name}
                      </span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    );
  };

  const renderTeamSection = () => {
    const activeMember = currentTeam[teamIndex] || currentTeam[0];
    const totalMembers = currentTeam.length;

    return (
      <section
        key="team"
        id="team"
        className="py-8 sm:py-11 bg-[#FAF7F2] border-b border-cream-300 relative overflow-hidden"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
          {/* Header matching screenshot */}
          <div className="text-center space-y-2.5">
            <div>
              <span className="inline-block px-3.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-forest-700 bg-forest-100/70 border border-forest-200/80">
                OUR PEOPLE
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-serif text-forest-950 tracking-tight">
              Meet Our <span className="italic text-amber-500 font-serif">Team</span>
            </h2>
            <p className="text-xs sm:text-sm text-forest-800/75 max-w-lg mx-auto font-normal">
              The dedicated individuals leading Sezhiyam Foundation's mission.
            </p>
          </div>

          {/* Featured Slider Card matching screenshot (supports touch swipe left/right on mobile) */}
          <div
            className="bg-white rounded-3xl shadow-xl border border-cream-200/90 overflow-hidden max-w-4xl mx-auto w-full transition-all duration-500 touch-pan-y select-none"
            onMouseEnter={() => setIsTeamPaused(true)}
            onMouseLeave={() => setIsTeamPaused(false)}
            onTouchStart={(e) => {
              setIsTeamPaused(true);
              teamTouchStartXRef.current = e.touches && e.touches[0] ? e.touches[0].clientX : null;
            }}
            onTouchEnd={(e) => {
              const startX = teamTouchStartXRef.current;
              const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : null;
              if (startX !== null && endX !== null) {
                const diff = startX - endX;
                if (Math.abs(diff) > 40) {
                  if (diff > 0) handleNextTeam();
                  else handlePrevTeam();
                }
              }
              teamTouchStartXRef.current = null;
              setIsTeamPaused(false);
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 md:h-[460px]">
              {/* Left Column: Portrait */}
              <div className="md:col-span-5 relative bg-cream-100 overflow-hidden aspect-[9/10] max-h-[380px] sm:max-h-[420px] md:max-h-none md:aspect-auto md:h-full shrink-0">
                <img
                  key={activeMember.name + '-img'}
                  src={activeMember.img}
                  alt={activeMember.name}
                  className="w-full h-full object-cover object-top transition-opacity duration-500"
                  style={{ imageRendering: '-webkit-optimize-contrast' }}
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent md:hidden" />
              </div>

              {/* Right Column: Member Details */}
              <div className="md:col-span-7 p-4 sm:p-6 md:p-10 flex flex-col justify-between gap-2.5 md:gap-4 min-h-0 md:h-full md:overflow-hidden">
                <div className="space-y-2 md:space-y-3.5 flex-1 flex flex-col justify-start">
                  <div>
                    <span className="inline-block px-3 py-0.5 md:px-3.5 md:py-1 rounded-full text-[9.5px] sm:text-[10.5px] md:text-[11px] font-bold tracking-wider uppercase bg-amber-100/80 text-amber-900 border border-amber-200/80">
                      {activeMember.role || 'CORE TEAM'}
                    </span>
                  </div>

                  <h3
                    key={activeMember.name + '-title'}
                    className="text-xl sm:text-2xl md:text-3xl font-bold font-serif text-forest-950 tracking-tight leading-tight line-clamp-1"
                  >
                    {activeMember.name}
                  </h3>

                  <div className="h-20 sm:h-24 md:h-32 overflow-y-auto pr-1">
                    <p
                      key={activeMember.name + '-bio'}
                      className="text-forest-900/80 text-[11.5px] sm:text-sm md:text-base leading-snug md:leading-relaxed font-normal"
                    >
                      {activeMember.bio || "Dedicated to grassroots social development, community mobilization, and transparent welfare initiatives across Tamil Nadu."}
                    </p>
                  </div>

                  {(() => {
                    const normalizeSocialUrl = (val) => {
                      const raw = String(val || '').trim();
                      if (!raw) return '';
                      return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                    };
                    const linkedinUrl = normalizeSocialUrl(activeMember.linkedin);
                    const instagramUrl = normalizeSocialUrl(activeMember.instagram);
                    if (!linkedinUrl && !instagramUrl) return null;
                    return (
                      <div className="flex items-center gap-2 md:gap-2.5 pt-0.5 md:pt-1">
                        {linkedinUrl && (
                          <a
                            href={linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${activeMember.name} LinkedIn`}
                            title={`${activeMember.name} on LinkedIn`}
                            className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-forest-50 border border-forest-200 text-[#0A66C2] hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2] flex items-center justify-center transition shadow-2xs"
                          >
                            <i className="fab fa-linkedin-in text-xs md:text-sm"></i>
                          </a>
                        )}
                        {instagramUrl && (
                          <a
                            href={instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${activeMember.name} Instagram`}
                            title={`${activeMember.name} on Instagram`}
                            className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-forest-50 border border-forest-200 text-[#E4405F] hover:bg-[#E4405F] hover:text-white hover:border-[#E4405F] flex items-center justify-center transition shadow-2xs"
                          >
                            <i className="fab fa-instagram text-xs md:text-sm"></i>
                          </a>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Controls & Pagination Indicators */}
                <div className="space-y-2 md:space-y-3 pt-2.5 md:pt-4 border-t border-cream-200/60 shrink-0">
                  <div className="flex items-center gap-2.5 md:gap-3">
                    <button
                      type="button"
                      onClick={handlePrevTeam}
                      className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-[#18392B] hover:bg-forest-900 text-white flex items-center justify-center transition shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
                      aria-label="Previous team member"
                    >
                      <i className="fas fa-chevron-left text-[11px] md:text-xs"></i>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextTeam}
                      className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-[#18392B] hover:bg-forest-900 text-white flex items-center justify-center transition shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
                      aria-label="Next team member"
                    >
                      <i className="fas fa-chevron-right text-[11px] md:text-xs"></i>
                    </button>

                    <span className="text-[11px] sm:text-xs md:text-sm font-bold text-gray-400 font-mono tracking-wider ml-1">
                      {String(teamIndex + 1).padStart(2, '0')} / {String(totalMembers).padStart(2, '0')}
                    </span>
                    <span className="md:hidden ml-auto text-[10px] font-bold uppercase tracking-wider text-forest-600/80 flex items-center gap-1">
                      <i className="fas fa-arrows-left-right text-[10px] text-gold-600"></i> Swipe
                    </span>
                  </div>

                  {/* Dot Indicators */}
                  <div className="flex items-center gap-1.5 pt-0.5 md:pt-1">
                    {currentTeam.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setTeamIndex(i)}
                        className={`h-1.5 md:h-2 rounded-full transition-all duration-300 cursor-pointer ${i === teamIndex
                          ? 'w-5 md:w-6 bg-amber-500'
                          : 'w-1.5 md:w-2 bg-gray-200 hover:bg-gray-300'
                          }`}
                        aria-label={`Go to slide ${i + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  };

  const renderNalamSection = () => {
    // First assign true chronological edition numbers (oldest -> newest: 1.0, 2.0, 3.0...)
    const chronologicalWithNum = [...currentNalam]
      .map((item, idx) => ({ item, idx, time: parseProjectDate(item.date) }))
      .sort((a, b) => {
        if (a.time && b.time && a.time !== b.time) return a.time - b.time;
        return a.idx - b.idx;
      })
      .map((entry, orderIdx) => ({
        ...entry,
        editionNum: orderIdx + 1
      }));

    // Then show only the latest 2 (latest on the left) while preserving each edition's true badge
    const latestTwoNalam = [...chronologicalWithNum]
      .reverse()
      .slice(0, 2);

    return (
      <section
        key="nalam"
        id="nalam"
        className="py-5 md:py-6 bg-[#1B4332] text-white relative overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 text-center sm:text-left">
            <div className="space-y-1.5">
              <span className="ngo-badge-gold">
                <i className="fas fa-hand-holding-heart text-xs"></i> Flagship Community Welfare Initiative
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif text-white tracking-tight">
                NALAM — Community Welfare Initiatives
              </h2>
              <p className="text-cream-200 text-sm sm:text-base font-serif italic">
                Dedicated festive and community welfare drives bringing relief, nourishment, and togetherness.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (typeof onNavigateNalamProjects === 'function') {
                  onNavigateNalamProjects();
                } else {
                  window.location.hash = 'nalam-projects';
                }
              }}
              className="inline-flex items-center justify-center gap-2 self-center sm:self-end shrink-0 px-4 py-2 rounded-full bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer"
            >
              <span>View All NALAM Projects</span>
              <i className="fas fa-arrow-right text-[11px]"></i>
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 items-stretch">
            {latestTwoNalam.map(({ item: edition, editionNum }) => {
              const badge = edition.badge || `NALAM ${editionNum}.0`;
              const locationText = edition.location || `${edition.city || ''}${edition.district ? (edition.city ? ', ' : '') + edition.district : ''}`;
              const photosList = Array.isArray(edition.photos) && edition.photos.length > 0
                ? edition.photos
                : (edition.img ? [edition.img] : []);

              const rawReach = edition.beneficiaries || edition.screenings || '1,200';
              const reachFormatted = String(rawReach).toLowerCase().includes('beneficiar')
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
                date: edition.date || '18/10/2025'
              };

              return (
                <div
                  key={edition.id || `${edition.title}-${editionNum}`}
                  className="forest-cinema-card p-4 sm:p-5 rounded-3xl flex flex-col sm:flex-row gap-4 items-stretch group cursor-pointer transition hover:border-gold-400/80 hover:shadow-2xl"
                  onClick={() => setSelectedProjectDetail(nalamProject)}
                >
                  {/* Photo Left */}
                  <div className="sm:w-[48%] shrink-0 flex flex-col justify-center">
                    <NalamPhotoSlideshow
                      photos={photosList}
                      cover={edition.cover || edition.img}
                      useCoverOnly={Boolean(edition.useCoverOnly)}
                      title={edition.title}
                    />
                  </div>

                  {/* Details Right */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ngo-badge-white">{badge}</span>
                      </div>

                      <h3 className="text-lg sm:text-xl font-bold font-serif text-white group-hover:text-gold-200 transition-colors leading-snug">
                        {edition.title}
                      </h3>

                      <div className="flex flex-col gap-1 text-[11px] sm:text-xs pt-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <i className="fas fa-location-dot text-[#D4AF37] shrink-0 text-[10px]"></i>
                          <span className="font-bold text-[#D4AF37] shrink-0">Location:</span>
                          <span className="text-cream-100 font-medium truncate" title={locationText}>
                            {locationText || 'Tamil Nadu'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <i className="fas fa-calendar text-[#D4AF37] shrink-0 text-[10px]"></i>
                          <span className="font-bold text-[#D4AF37] shrink-0">Date:</span>
                          <span className="text-cream-100 font-medium whitespace-nowrap">
                            {edition.date || '—'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <i className="fas fa-users text-[#D4AF37] shrink-0 text-[10px]"></i>
                          <span className="font-bold text-[#D4AF37] shrink-0">Reach:</span>
                          <span className="text-cream-100 font-medium whitespace-nowrap">
                            {reachFormatted}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Prominent Action Button for Project Details & Financial Transparency */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProjectDetail(nalamProject);
                      }}
                      className="w-full py-2.5 px-3.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98 cursor-pointer"
                    >
                      <i className="fas fa-file-invoice text-xs"></i>
                      <span>View Details & Financials &rarr;</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  };

  const renderVolunteerSection = () => (
    <section
      key="volunteer"
      id="get-involved"
      className="py-8 md:py-10 bg-[#133024] text-white relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 md:space-y-8 relative z-10">
        <div className="mb-4 md:mb-8 space-y-2 text-center sm:text-left">
          <span className="ngo-badge-gold">
            <i className="fas fa-hand-holding-heart text-xs"></i> {siteContent.volunteer?.badge || "Join Our Mission"}
          </span>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold font-serif text-white tracking-tight">
            {siteContent.volunteer?.title || '"YOUR TIME. YOUR SUPPORT. YOUR IMPACT."'}
          </h2>
          <p className="text-cream-200 text-sm sm:text-base">
            {siteContent.volunteer?.tagline || "Collaborate with Sezhiyam Foundation to expand ground welfare drives across Tamil Nadu."}
          </p>
          <p className="md:hidden text-[11px] font-bold uppercase tracking-wider text-gold-300/90 flex items-center justify-center sm:justify-start gap-1.5 pt-1">
            <span>Swipe to explore</span>
            <i className="fas fa-arrow-right text-[10px] text-gold-400"></i>
          </p>
        </div>

        <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 no-scrollbar md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6">
          {/* Card 1: Volunteer */}
          <div className="forest-cinema-card p-5 sm:p-6 rounded-2xl space-y-4 text-center flex flex-col justify-between w-[78vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-forest-800 border border-forest-600 text-gold-400 flex items-center justify-center text-xl mx-auto shadow">
                <i className="fas fa-hands-helping"></i>
              </div>
              <h3 className="font-bold text-base font-serif text-white">Volunteer Squad</h3>
              <p className="text-cream-200 text-xs leading-relaxed">
                Join active field drives across education, food distribution, and community support.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsVolunteerOpen(true)}
              className="w-full mt-4 py-2.5 sm:py-3 rounded-full bg-forest-600 hover:bg-forest-500 text-white font-bold text-xs uppercase tracking-wider shadow transition cursor-pointer"
            >
              Join as Volunteer
            </button>
          </div>

          {/* Card 2: Support Education */}
          <div className="forest-cinema-card p-5 sm:p-6 rounded-2xl space-y-4 text-center flex flex-col justify-between w-[78vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-forest-800 border border-forest-600 text-gold-400 flex items-center justify-center text-xl mx-auto shadow">
                <i className="fas fa-book-open"></i>
              </div>
              <h3 className="font-bold text-base font-serif text-white">Support Education</h3>
              <p className="text-cream-200 text-xs leading-relaxed">
                Sponsor student term fees and essential learning kits for underprivileged children.
              </p>
            </div>
            <a
              href="#contact"
              className="block w-full mt-4 py-2.5 sm:py-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs uppercase tracking-wider transition text-center"
            >
              Inquire Aid
            </a>
          </div>

          {/* Card 3: Community Welfare */}
          <div className="forest-cinema-card p-5 sm:p-6 rounded-2xl space-y-4 text-center flex flex-col justify-between w-[78vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-forest-800 border border-forest-600 text-gold-400 flex items-center justify-center text-xl mx-auto shadow">
                <i className="fas fa-bowl-rice"></i>
              </div>
              <h3 className="font-bold text-base font-serif text-white">Community Welfare</h3>
              <p className="text-cream-200 text-xs leading-relaxed">
                Support roadside food distribution drives, elderly care, and disaster relief operations.
              </p>
            </div>
            <a
              href="#contact"
              className="block w-full mt-4 py-2.5 sm:py-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs uppercase tracking-wider transition text-center"
            >
              Support Drive
            </a>
          </div>

          {/* Card 4: Partner With Us */}
          <div className="forest-cinema-card p-5 sm:p-6 rounded-2xl space-y-4 text-center flex flex-col justify-between w-[78vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-forest-800 border border-forest-600 text-gold-400 flex items-center justify-center text-xl mx-auto shadow">
                <i className="fas fa-handshake"></i>
              </div>
              <h3 className="font-bold text-base font-serif text-white">Partner With Us</h3>
              <p className="text-cream-200 text-xs leading-relaxed">
                Institutions & youth clubs collaborating for structured community impact initiatives.
              </p>
            </div>
            <a
              href="#contact"
              className="block w-full mt-4 py-2.5 sm:py-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs uppercase tracking-wider transition text-center"
            >
              Partner Today
            </a>
          </div>
        </div>
      </div>
    </section>
  );

  const renderContactSection = () => (
    <section
      key="contact"
      id="contact"
      className="py-8 md:py-10 bg-[#FAF8F5] border-t border-cream-300 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <span className="ngo-badge-forest">
              <i className="fas fa-envelope text-xs"></i> Direct Inquiries
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-forest-950">
              Get in Touch
            </h2>
            <p className="text-forest-800/80 text-sm leading-relaxed font-normal">
              We would love to hear from you. Reach out directly to collaborate, volunteer, or support our ongoing
              field initiatives.
            </p>

            <div className="space-y-4 pt-2">
              <a
                href={`tel:${siteContent.contact?.phone || "+916382560775"}`}
                className="flex items-center gap-4 editorial-card p-4 rounded-xl bg-white border border-cream-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-forest-50 border border-forest-200 text-forest-700 flex items-center justify-center text-xl shrink-0 group-hover:bg-forest-700 group-hover:text-white transition">
                  <i className="fas fa-phone"></i>
                </div>
                <div>
                  <h4 className="font-bold text-forest-950 text-sm">Phone Number</h4>
                  <p className="text-forest-700 font-semibold text-sm mt-0.5">{siteContent.contact?.phone || "+91 63825 60775"}</p>
                </div>
              </a>

              <a
                href={`mailto:${siteContent.contact?.email || "sezhiyamfoundation@gmail.com"}`}
                className="flex items-center gap-4 editorial-card p-4 rounded-xl bg-white border border-cream-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-forest-50 border border-forest-200 text-forest-700 flex items-center justify-center text-xl shrink-0 group-hover:bg-forest-700 group-hover:text-white transition">
                  <i className="fas fa-envelope"></i>
                </div>
                <div>
                  <h4 className="font-bold text-forest-950 text-sm">Email Address</h4>
                  <p className="text-forest-700 font-semibold text-sm mt-0.5">{siteContent.contact?.email || "sezhiyamfoundation@gmail.com"}</p>
                </div>
              </a>

              <div className="flex items-center gap-4 editorial-card p-4 rounded-xl bg-white border border-cream-300">
                <div className="w-12 h-12 rounded-xl bg-forest-50 border border-forest-200 text-forest-700 flex items-center justify-center text-xl shrink-0">
                  <i className="fas fa-location-dot"></i>
                </div>
                <div>
                  <h4 className="font-bold text-forest-950 text-sm">Location</h4>
                  <p className="text-forest-700 font-medium text-sm mt-0.5">{siteContent.contact?.address || "Chennai, Tamil Nadu, India"}</p>
                </div>
              </div>
            </div>

            {/* Social Links */}
            <div className="pt-4 space-y-3">
              <span className="text-xs font-bold uppercase text-forest-800 tracking-wider block">
                Follow Sezhiyam Foundation
              </span>
              <div className="flex items-center gap-3">
                <a
                  href="https://www.instagram.com/sezhiyam_foundation/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-white border border-cream-300 text-forest-800 hover:bg-forest-800 hover:text-white flex items-center justify-center transition shadow-sm"
                  aria-label="Sezhiyam Foundation on Instagram"
                  title="Sezhiyam Foundation on Instagram"
                >
                  <i className="fab fa-instagram text-base"></i>
                </a>
                <a
                  href="https://www.linkedin.com/in/sezhiyam-foundation-1bb672337/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-white border border-cream-300 text-forest-800 hover:bg-forest-800 hover:text-white flex items-center justify-center transition shadow-sm"
                  aria-label="Sezhiyam Foundation on LinkedIn"
                  title="Sezhiyam Foundation on LinkedIn"
                >
                  <i className="fab fa-linkedin-in text-base"></i>
                </a>
              </div>
            </div>
          </div>

          {/* Direct Message Form */}
          <div className="lg:col-span-7 editorial-card p-8 sm:p-10 rounded-2xl bg-white border border-cream-300 shadow-sm space-y-6">
            <h3 className="text-xl font-bold font-serif text-forest-950">Send Us a Direct Message</h3>
            <form id="contactForm" onSubmit={handleContactSubmit} className="space-y-4">
              <div>
                <label htmlFor="cName" className="block text-xs font-bold text-forest-800 uppercase mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="cName"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm font-medium focus:outline-none focus:border-forest-600 transition"
                  placeholder="Enter your full name"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cEmail" className="block text-xs font-bold text-forest-800 uppercase mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="cEmail"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm font-medium focus:outline-none focus:border-forest-600 transition"
                    placeholder="yourname@gmail.com"
                  />
                </div>
                <div>
                  <label htmlFor="cPhone" className="block text-xs font-bold text-forest-800 uppercase mb-1">
                    Phone Number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-sm text-gray-500 font-bold pointer-events-none">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      id="cPhone"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={contactForm.phone}
                      onChange={(e) =>
                        setContactForm({
                          ...contactForm,
                          phone: e.target.value.replace(/\D/g, '').slice(0, 10)
                        })
                      }
                      className="w-full pl-12 pr-4 py-3 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm font-medium focus:outline-none focus:border-forest-600 transition"
                      placeholder="9876543210"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="cSubject" className="block text-xs font-bold text-forest-800 uppercase mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  id="cSubject"
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm font-medium focus:outline-none focus:border-forest-600 transition"
                  placeholder="Collaborate / Inquire / General Inquiry"
                />
              </div>

              <div>
                <label htmlFor="cMessage" className="block text-xs font-bold text-forest-800 uppercase mb-1">
                  Your Message *
                </label>
                <textarea
                  id="cMessage"
                  rows="4"
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-cream-50 border border-cream-300 text-forest-950 text-sm font-medium focus:outline-none focus:border-forest-600 transition"
                  placeholder="Write your message here..."
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={contactSubmitted}
                className="w-full py-4 rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-70 disabled:cursor-wait text-white font-bold text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition transform active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                {contactSubmitted ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    <span>Sending Message...</span>
                  </>
                ) : (
                  'Send Message to Foundation'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );

  const latestUpcomingProject = (() => {
    const list = Array.isArray(data.news) ? data.news : [];
    return list.length > 0 ? list[0] : null;
  })();

  const renderUpcomingAnnouncement = () => {
    if (!latestUpcomingProject) return null;
    return (
      <section aria-label="Upcoming Project Announcement" className="bg-[#F3EFEA] border-b border-cream-300 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-gold-400/40 shadow-md overflow-hidden flex flex-col md:flex-row items-stretch">
            {latestUpcomingProject.img && (
              <div className="md:w-56 lg:w-64 h-44 md:h-auto shrink-0 bg-cream-100 overflow-hidden">
                <img
                  src={latestUpcomingProject.img}
                  alt={latestUpcomingProject.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex-1 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gold-100 text-gold-900 border border-gold-300">
                    <i className="fas fa-bullhorn text-gold-600"></i>
                    <span>Upcoming Project</span>
                  </span>
                  {latestUpcomingProject.date && (
                    <span className="text-[11px] font-semibold text-forest-700 bg-forest-50 border border-forest-200 px-2.5 py-0.5 rounded-full">
                      <i className="far fa-calendar mr-1 text-gold-600"></i>
                      {latestUpcomingProject.date}
                    </span>
                  )}
                  {latestUpcomingProject.category && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-forest-700/80">
                      {latestUpcomingProject.category}
                    </span>
                  )}
                </div>

                <h3 className="text-lg sm:text-xl font-bold font-serif text-forest-950 leading-snug">
                  {latestUpcomingProject.title}
                </h3>

                {latestUpcomingProject.location && (
                  <p className="text-xs font-semibold text-forest-800 flex items-center gap-1.5">
                    <i className="fas fa-location-dot text-gold-600"></i>
                    <span>{latestUpcomingProject.location}</span>
                  </p>
                )}

                {latestUpcomingProject.summary && (
                  <p className="text-xs sm:text-sm text-forest-800/80 leading-relaxed max-w-3xl">
                    {latestUpcomingProject.summary}
                  </p>
                )}
              </div>

              <div className="shrink-0 pt-1 lg:pt-0">
                <button
                  type="button"
                  onClick={() => setIsDonationOpen(true)}
                  className="w-full lg:w-auto px-6 py-3 rounded-full bg-forest-800 hover:bg-forest-700 text-gold-300 border-2 border-gold-500 text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition transform active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <i className="fas fa-heart text-rose-400"></i>
                  <span>Donate Now</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-forest-950 font-sans selection:bg-forest-700 selection:text-white">
      {/* 1. SEZHIYAM INTRO PRELOADER */}
      <Preloader />

      {/* 2. STICKY NAVIGATION HEADER */}
      <Navbar onOpenDonation={() => setIsDonationOpen(true)} sections={siteSections} />

      <main className="flex-grow">
        {/* Render visible sections in the exact order configured by admin */}
        {siteSections.map((sec) => {
          if (sec.visible === false) return null;
          switch (sec.id) {
            case 'hero':
              return (
                <React.Fragment key="hero-with-announcement">
                  {renderHeroSection()}
                  {renderUpcomingAnnouncement()}
                </React.Fragment>
              );
            case 'stats':
              return renderStatsSection();
            case 'partners':
              return <PartnersSection key="partners" partners={Array.isArray(data.partners) ? data.partners : DEFAULT_PARTNERS} />;
            case 'about':
              return renderAboutSection();
            case 'pillars':
              return renderPillarsSection();
            case 'reach':
              return renderReachSection();
            case 'timeline':
              return null; // Timeline is now a dedicated separate page (#timeline)
            case 'impact':
              return renderImpactSection();
            case 'wings':
              return renderWingsSection();
            case 'team':
              return renderTeamSection();
            case 'nalam':
              return renderNalamSection();
            case 'volunteer':
              return renderVolunteerSection();
            case 'contact':
              return renderContactSection();
            default:
              return null;
          }
        })}
      </main>

      {/* 3. FOOTER */}
      <Footer onNavigateAdmin={onNavigateAdmin} onOpenDonation={() => setIsDonationOpen(true)} sections={siteSections} />

      {/* 4. FLOATING BACK TO TOP BUTTON */}
      <BackToTop />

      {/* 5. VOLUNTEER REGISTRATION MODAL */}
      <VolunteerModal
        isOpen={isVolunteerOpen}
        onClose={() => setIsVolunteerOpen(false)}
      />

      {/* SOP PDF Viewer Modal (matches Admin PDF preview UI) */}
      {isSopModalOpen && (() => {
        const sopUrl = siteContent.about?.sopPdf || '/documents/Sezhiyam_Foundation_SOP.pdf';
        const sopName = siteContent.about?.sopPdfName || 'Sezhiyam_Foundation_SOP.pdf';
        return (
          <div
            className="fixed inset-0 z-50 bg-[#0A1B14]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsSopModalOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Our SOP Document"
          >
            <div className="bg-white rounded-3xl max-w-4xl w-full h-[88vh] flex flex-col shadow-2xl overflow-hidden border border-cream-300">
              <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center shrink-0">
                    <i className="fas fa-file-pdf text-lg"></i>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-gray-900 truncate">{sopName}</h3>
                    <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <i className="fas fa-shield-halved text-[10px]"></i> Official Policy Document
                      </span>
                      <span className="hidden sm:inline text-gray-400">• Sezhiyam Foundation</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={sopUrl}
                    download={sopName}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition"
                  >
                    <i className="fas fa-download text-[11px]"></i>
                    <span className="hidden sm:inline">Download</span>
                  </a>
                  <a
                    href={sopUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition"
                  >
                    <i className="fas fa-arrow-up-right-from-square text-[11px]"></i>
                    <span className="hidden sm:inline">New Tab</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsSopModalOpen(false)}
                    aria-label="Close SOP modal"
                    className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition cursor-pointer"
                  >
                    <i className="fas fa-times text-xs"></i>
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-white md:bg-gray-800 overflow-hidden relative">
                {/* Desktop: native embedded PDF viewer */}
                <iframe
                  src={sopUrl}
                  title={sopName}
                  className="hidden md:block w-full h-full border-0"
                />
                {/* Mobile: Google Docs Viewer so PDF renders inline immediately on Android/iOS/Brave */}
                <iframe
                  src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
                    /^https?:\/\//i.test(sopUrl)
                      ? sopUrl
                      : `${window.location.origin}${sopUrl.startsWith('/') ? '' : '/'}${sopUrl}`
                  )}`}
                  title={sopName}
                  className="block md:hidden w-full h-full border-0 bg-white"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* 6. DONATION MODAL */}
      <DonationModal
        isOpen={isDonationOpen}
        onClose={() => setIsDonationOpen(false)}
      />

      {/* 7. PROJECT DETAILS & FINANCIAL TRANSPARENCY OVERLAY MODAL */}
      <ProjectDetailModal
        isOpen={!!selectedProjectDetail}
        project={selectedProjectDetail}
        onClose={() => setSelectedProjectDetail(null)}
        onOpenPhoto={(photos, idx) => {
          openLightboxWith(
            photos.map((src) => ({
              src,
              title: selectedProjectDetail.fullTitle || selectedProjectDetail.title,
              location: selectedProjectDetail.location || selectedProjectDetail.city || selectedProjectDetail.district,
              date: selectedProjectDetail.date
            })),
            idx
          );
        }}
      />

      {/* 8. FULLSCREEN LIGHTBOX MODAL (Topmost z-index on top of all modals) */}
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
