// Sezhiyam Foundation - Next-Level Website & Photo Storage Engine

const DB_NAME = 'SezhiyamPhotoEditor';
const STORE_NAME = 'photos';
const DB_VERSION = 1;

let isEditMode = false;
let currentEditingPhotoId = null;
let currentEditingImgElement = null;

// Lightbox Slideshow State
let currentImpactList = [];
let currentImpactIndex = 0;

// ================= ENVIRONMENT DETECTION =================
// Hide Dev Photo Editing controls when hosted on public Firebase domain
function checkEnvironmentMode() {
    const isDev = window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.protocol === 'file:';
    const isAdmin = sessionStorage.getItem('sezhiyam_admin_user') ||
        localStorage.getItem('sezhiyam_admin_user') ||
        window.location.search.includes('edit=true');

    if (!isDev && !isAdmin) {
        document.body.classList.add('public-mode');
    }

    if (window.location.search.includes('edit=true') && typeof toggleEditMode === 'function') {
        setTimeout(() => {
            if (!isEditMode) toggleEditMode();
        }, 500);
    }
}

// ================= INDEXEDDB STORAGE SYSTEM =================
function openPhotoDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
    });
}

async function savePhotoToIndexedDB(photoId, dataUrl) {
    try {
        const db = await openPhotoDB();
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(dataUrl, photoId);
        return new Promise((resolve) => {
            tx.oncomplete = () => resolve();
        });
    } catch (err) {
        console.error('Error saving photo to IndexedDB:', err);
    }
}

async function loadPhotosFromIndexedDB(manifestPhotoIds = new Set()) {
    try {
        const db = await openPhotoDB();
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);

        const request = store.openCursor();
        request.onsuccess = (e) => {
            const cursor = e.target.result;
            if (cursor) {
                const photoId = cursor.key;
                const dataUrl = cursor.value;
                // DO NOT overwrite photos that are already managed by project manifest.json
                if (!manifestPhotoIds.has(photoId)) {
                    const imgs = document.querySelectorAll(`img[data-photo-id="${photoId}"]`);
                    imgs.forEach(img => {
                        if (img && dataUrl) img.src = dataUrl;
                    });
                }
                cursor.continue();
            }
        };
    } catch (err) {
        console.error('Error loading photos from IndexedDB:', err);
    }
}

async function loadManifestPhotos() {
    try {
        let res = await fetch('images/manifest.json?t=' + Date.now()).catch(() => null);
        if (!res || !res.ok) {
            res = await fetch('/images/manifest.json?t=' + Date.now()).catch(() => null);
        }
        if (res && res.ok) {
            const manifest = await res.json();
            const manifestPhotoIds = new Set(Object.keys(manifest));
            for (const [photoId, assetUrl] of Object.entries(manifest)) {
                if (photoId && assetUrl) {
                    const cleanUrl = assetUrl.replace(/^\//, '');
                    const imgs = document.querySelectorAll(`img[data-photo-id="${photoId}"]`);
                    imgs.forEach(img => {
                        img.src = cleanUrl;
                        img.setAttribute('data-manifest-src', cleanUrl);
                    });
                }
            }
            return manifestPhotoIds;
        }
    } catch (err) {
        console.warn('Manifest load fallback:', err);
    }
    return new Set();
}

async function syncIndexedDBToDiskServer() {
    try {
        const db = await openPhotoDB();
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.openCursor();

        request.onsuccess = (e) => {
            const cursor = e.target.result;
            if (cursor) {
                const photoId = cursor.key;
                const dataUrl = cursor.value;
                if (photoId && dataUrl && dataUrl.startsWith('data:image')) {
                    uploadPhotoToDiskServer(photoId, dataUrl, false);
                }
                cursor.continue();
            }
        };
    } catch (err) {
        console.error('Error syncing IndexedDB to disk:', err);
    }
}

// ================= FLUID ANIMATED NUMBER COUNTERS (easeOutExpo) =================
function initStatCounters() {
    const counters = document.querySelectorAll('.stat-counter');
    if (!counters.length) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const targetVal = parseInt(el.getAttribute('data-target') || '0', 10);
                const suffix = el.getAttribute('data-suffix') || '';
                const isYear = el.getAttribute('data-format') === 'year' || targetVal === 2024 || el.getAttribute('data-no-commas') === 'true';

                const formatNum = (num) => isYear ? Math.floor(num).toString() : Math.floor(num).toLocaleString();

                if (prefersReducedMotion) {
                    el.textContent = (isYear ? targetVal.toString() : targetVal.toLocaleString()) + suffix;
                    observer.unobserve(el);
                    return;
                }

                // Fluid requestAnimationFrame with easeOutExpo
                const duration = isYear ? 1200 : 1800; // 1.2s - 1.8s
                let startTime = null;

                function animateCount(timestamp) {
                    if (!startTime) startTime = timestamp;
                    const progress = Math.min((timestamp - startTime) / duration, 1);
                    // easeOutExpo function
                    const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                    const currentVal = targetVal * easeProgress;

                    el.textContent = formatNum(currentVal) + suffix;

                    if (progress < 1) {
                        requestAnimationFrame(animateCount);
                    } else {
                        el.textContent = formatNum(targetVal) + suffix;
                    }
                }

                requestAnimationFrame(animateCount);
                observer.unobserve(el);
            }
        });
    }, { threshold: 0.25 });

    counters.forEach(c => observer.observe(c));
}

// ================= STAGGERED SCROLL REVEAL OBSERVER =================
function initScrollAnimations() {
    const fadeEls = document.querySelectorAll('.fade-in-on-scroll');
    if (!fadeEls.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                // Stagger child cards if present
                const childCards = entry.target.querySelectorAll('.editorial-card, .stat-box-card, .impact-highlight-card, .wing-card, .gallery-item-card, .timeline-story-node');
                childCards.forEach((card, idx) => {
                    card.style.animationDelay = `${idx * 0.08}s`;
                    card.classList.add('reveal-child-visible');
                });
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    fadeEls.forEach(el => observer.observe(el));
}

// ================= INTERACTIVE LIGHTBOX SLIDESHOW =================
function updateImpactPhotoList() {
    const cards = Array.from(document.querySelectorAll('.activity-card')).filter(card => card.style.display !== 'none' && !card.classList.contains('is-hidden') && !card.classList.contains('hidden'));
    currentImpactList = cards.map(card => {
        const img = card.querySelector('img');
        const titleEl = card.querySelector('h3');
        const locEl = card.querySelector('p');
        const dateEl = card.querySelector('.fa-calendar')?.parentElement;
        return {
            src: img ? img.src : '',
            photoId: img ? img.getAttribute('data-photo-id') : '',
            title: titleEl ? titleEl.textContent.trim() : 'Documented Initiative',
            location: locEl ? locEl.textContent.trim() : 'Tamil Nadu',
            date: dateEl ? dateEl.textContent.trim() : 'Documented Timeline'
        };
    });
}

// Dynamic projects & NALAM cache for Project Details overlay on projects.html
let dynamicProjectRecords = [];

function normalizeProjectKey(str) {
    return String(str || '')
        .toLowerCase()
        .replace(/^\d+\s+/, '')
        .replace(/[—–\-&.,:;()/]+/g, ' ')
        .replace(/\b(mr|ms|mrs|dr)\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function getFileBaseName(src) {
    if (!src || typeof src !== 'string') return '';
    return src.split('?')[0].split('#')[0].trim().toLowerCase().split('/').pop() || '';
}

function formatRupeeText(val) {
    if (!val && val !== 0) return '—';
    const str = String(val).trim();
    if (!str) return '—';
    if (str.startsWith('₹')) return str;
    const num = parseFloat(str.replace(/[^0-9.]/g, ''));
    if (isNaN(num)) return str;
    return '₹' + num.toLocaleString('en-IN');
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function parseProjectDateMs(dateStr) {
    if (!dateStr) return 0;
    const str = String(dateStr).trim();
    const dmy = str.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
    if (dmy) return new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10)).getTime();
    const ymd = str.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
    if (ymd) return new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10)).getTime();
    const parsed = Date.parse(str);
    return isNaN(parsed) ? 0 : parsed;
}

function getGalleryFilterKey(rec, isNalam) {
    if (isNalam) return 'nalam';
    const cat = String(rec.category || '').toLowerCase();
    if (cat.includes('educat') || cat.includes('student') || cat.includes('youth') || cat.includes('school')) return 'education';
    if (cat.includes('women') || cat.includes('empower')) return 'women';
    if (cat.includes('disaster') || cat.includes('flood') || cat.includes('emergency') || cat.includes('cyclone')) return 'disaster';
    if (cat.includes('food') || cat.includes('relief') || cat.includes('hunger') || cat.includes('meal') || cat.includes('ration')) return 'food';
    if (cat.includes('med') || cat.includes('health') || cat.includes('camp')) return 'medical';
    if (cat.includes('env') || cat.includes('tree') || cat.includes('nature') || cat.includes('green')) return 'environment';
    if (cat.includes('nalam')) return 'nalam';
    return 'community';
}

function getCategoryIcon(filterKey) {
    switch (filterKey) {
        case 'education': return 'fa-graduation-cap';
        case 'women': return 'fa-venus';
        case 'food': return 'fa-bowl-rice';
        case 'disaster': return 'fa-hand-holding-medical';
        case 'medical': return 'fa-stethoscope';
        case 'environment': return 'fa-leaf';
        case 'nalam': return 'fa-hand-holding-heart';
        default: return 'fa-hands-holding-child';
    }
}

function applyGalleryFilterAndSearch() {
    const activeBtn = document.querySelector('.gallery-tab-btn.active');
    const filterValue = (activeBtn ? activeBtn.getAttribute('data-filter') : 'all') || 'all';
    const searchInput = document.getElementById('impactSearchInput');
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

    const cards = document.querySelectorAll('#galleryGrid .gallery-item-card');
    cards.forEach((card) => {
        const categories = (card.getAttribute('data-category') || '').toLowerCase().split(' ');
        const matchesFilter = filterValue === 'all' || categories.includes(filterValue.toLowerCase());
        const title = card.querySelector('h3') ? card.querySelector('h3').textContent.toLowerCase() : '';
        const text = card.textContent ? card.textContent.toLowerCase() : '';
        const matchesSearch = !query || title.includes(query) || text.includes(query);

        if (matchesFilter && matchesSearch) {
            card.style.display = 'flex';
            card.classList.remove('is-hidden');
        } else {
            card.style.display = 'none';
            card.classList.add('is-hidden');
        }
    });
}

function renderDynamicGalleryGrid(projects, nalam) {
    const grid = document.getElementById('galleryGrid');
    if (!grid) return;

    const combined = [
        ...(Array.isArray(projects) ? projects.map((r) => ({ rec: r, isNalam: false })) : []),
        ...(Array.isArray(nalam) ? nalam.map((r) => ({ rec: r, isNalam: true })) : [])
    ].sort((a, b) => parseProjectDateMs(b.rec.date) - parseProjectDateMs(a.rec.date));

    const allBtn = document.querySelector('.gallery-tab-btn[data-filter="all"]');
    if (allBtn) allBtn.textContent = `ALL (${combined.length})`;

    grid.innerHTML = '';

    if (combined.length === 0) {
        grid.innerHTML = '<div class="col-span-full py-12 text-center text-forest-700/75 text-sm font-semibold bg-white rounded-3xl border border-cream-200">No projects published yet.</div>';
        return;
    }

    combined.forEach(({ rec, isNalam }, idx) => {
        const filterKey = getGalleryFilterKey(rec, isNalam);
        const categoryLabel = rec.category || (isNalam ? 'NALAM Welfare' : 'Community Care');
        const title = rec.fullTitle || rec.title || 'Project';
        const date = rec.date || '—';
        const yearMatch = String(date).match(/\b(20\d{2})\b/);
        const year = yearMatch ? yearMatch[1] : '';
        const location = rec.location || [rec.city, rec.district].filter(Boolean).join(', ') || 'Tamil Nadu';
        const photos = Array.isArray(rec.photos) && rec.photos.length > 0 ? rec.photos : [];
        const thumb = rec.cover || rec.img || photos[0] || 'images/logo.png';
        const rawDesc = String(rec.desc || rec.about || '').trim();
        const shortDesc = rawDesc.split(/\n\s*\n/)[0] || 'Community impact initiative by Sezhiyam Foundation.';
        const numLabel = String(idx + 1).padStart(2, '0');
        const badgeLabel = isNalam ? (rec.badge || `NALAM`) : (year ? `${numLabel} • ${year}` : numLabel);
        const iconClass = getCategoryIcon(filterKey);

        const card = document.createElement('div');
        card.className = 'gallery-item-card activity-card group cursor-pointer';
        card.setAttribute('data-category', filterKey);

        card.innerHTML = `
            <div class="relative h-56 sm:h-60 overflow-hidden bg-cream-100">
                <img src="${escapeHtml(thumb)}" alt="${escapeHtml(title)}"
                    class="gallery-card-img w-full h-full object-cover" loading="lazy"
                    onerror="this.src='images/logo.png';this.classList.add('object-contain','p-6');">
                <div class="absolute inset-0 bg-forest-950/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <span class="bg-white/95 backdrop-blur-sm text-forest-950 text-xs font-bold px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1.5">
                        <i class="fas fa-file-invoice text-gold-600"></i> View Details
                    </span>
                </div>
                <div class="absolute top-3 left-3 z-10">
                    <span class="ngo-badge-forest bg-white/95 backdrop-blur-sm shadow-sm text-[10px] px-2.5 py-1">
                        <i class="fas ${iconClass} text-xs"></i> ${escapeHtml(categoryLabel)}
                    </span>
                </div>
                <div class="absolute top-3 right-3 z-10">
                    <span class="text-[10px] font-bold text-forest-900 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full border border-cream-300 shadow-sm">
                        <i class="fas fa-calendar mr-1 text-gold-600"></i> ${escapeHtml(date)}
                    </span>
                </div>
            </div>
            <div class="p-5 sm:p-6 space-y-2.5 flex flex-col justify-between flex-grow bg-white">
                <div class="space-y-2">
                    <h3 class="text-lg sm:text-xl font-bold font-serif text-forest-950 group-hover:text-forest-700 transition leading-snug">${escapeHtml(title)}</h3>
                    <p class="text-xs font-semibold text-forest-700 flex items-center gap-1.5">
                        <i class="fas fa-location-dot text-forest-600 shrink-0"></i>
                        <span class="truncate">${escapeHtml(location)}</span>
                    </p>
                    <p class="text-forest-800/80 text-xs leading-relaxed line-clamp-2 font-normal">${escapeHtml(shortDesc)}</p>
                </div>
                <div class="pt-3 border-t border-cream-200 flex items-center justify-between text-xs font-bold text-forest-700 group-hover:text-forest-950">
                    <span>View Project Details</span>
                    <i class="fas fa-arrow-right text-gold-600 transition-transform group-hover:translate-x-1"></i>
                </div>
            </div>
        `;

        card.addEventListener('click', () => {
            openProjectDetailModal({
                ...rec,
                fullTitle: title,
                title: rec.title || title,
                category: categoryLabel,
                location,
                date,
                desc: rawDesc,
                cover: thumb,
                photos: photos.length > 0 ? photos : (thumb ? [thumb] : [])
            });
        });

        grid.appendChild(card);
    });

    applyGalleryFilterAndSearch();
}

async function loadDynamicProjectRecords() {
    let projects = null;
    let nalam = null;

    // 1. Paint immediately from localStorage cache (zero flash of old deleted items)
    try {
        const storedP = localStorage.getItem('sezhiyam_admin_projects');
        if (storedP) {
            const parsedP = JSON.parse(storedP);
            if (Array.isArray(parsedP)) projects = parsedP;
        }
    } catch (e) { }
    try {
        const storedN = localStorage.getItem('sezhiyam_admin_nalam');
        if (storedN) {
            const parsedN = JSON.parse(storedN);
            if (Array.isArray(parsedN)) nalam = parsedN;
        }
    } catch (e) { }

    if (projects !== null || nalam !== null) {
        dynamicProjectRecords = [
            ...(Array.isArray(projects) ? projects : []),
            ...(Array.isArray(nalam) ? nalam : [])
        ];
        renderDynamicGalleryGrid(projects || [], nalam || []);
    }

    // 2. Always fetch authoritative live copy from Supabase
    try {
        const [pRes, nRes] = await Promise.all([
            fetch('/api/content/projects', { cache: 'no-store' }),
            fetch('/api/content/nalam', { cache: 'no-store' })
        ]);
        let fetchedAny = false;
        if (pRes.ok) {
            const pJson = await pRes.json();
            if (pJson && Array.isArray(pJson.data)) {
                projects = pJson.data;
                fetchedAny = true;
                try { localStorage.setItem('sezhiyam_admin_projects', JSON.stringify(projects)); } catch (e) { }
            }
        }
        if (nRes.ok) {
            const nJson = await nRes.json();
            if (nJson && Array.isArray(nJson.data)) {
                nalam = nJson.data;
                fetchedAny = true;
                try { localStorage.setItem('sezhiyam_admin_nalam', JSON.stringify(nalam)); } catch (e) { }
            }
        }

        if (fetchedAny || projects === null || nalam === null) {
            dynamicProjectRecords = [
                ...(Array.isArray(projects) ? projects : []),
                ...(Array.isArray(nalam) ? nalam : [])
            ];
            renderDynamicGalleryGrid(projects || [], nalam || []);
        }
    } catch (e) {
        if (projects === null && nalam === null) {
            renderDynamicGalleryGrid([], []);
        }
    }
}

function findMatchingProjectRecord(title, date, imgSrc) {
    if (!Array.isArray(dynamicProjectRecords) || dynamicProjectRecords.length === 0) return null;
    const normTitle = normalizeProjectKey(title);
    const normDate = String(date || '').trim();
    const imgBase = getFileBaseName(imgSrc);
    const titleWords = new Set(normTitle.split(' ').filter(w => w.length >= 3));

    return dynamicProjectRecords.find(rec => {
        const recTitle = normalizeProjectKey(rec.fullTitle || rec.title || '');
        if (recTitle && normTitle && (recTitle === normTitle || recTitle.includes(normTitle) || normTitle.includes(recTitle))) {
            return true;
        }
        const recImg = getFileBaseName(rec.cover || rec.img || (Array.isArray(rec.photos) && rec.photos[0]) || '');
        if (imgBase && recImg && imgBase === recImg) {
            return true;
        }
        if (normDate && /^\d{2}\/\d{2}\/\d{4}$/.test(normDate) && String(rec.date || '').trim() === normDate) {
            const recWords = recTitle.split(' ').filter(w => w.length >= 3);
            if (recWords.filter(w => titleWords.has(w)).length >= 1) return true;
        }
        return false;
    }) || null;
}

function openProjectDetailModal(data) {
    const modal = document.getElementById('projectDetailModal');
    if (!modal) return;

    const setEl = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    const title = data.fullTitle || data.title || 'Project Details';
    const category = data.category || 'COMMUNITY DEVELOPMENT';
    const status = data.status || 'COMPLETED';
    const date = data.date || '—';
    const duration = data.duration || '1 day';
    const location = data.city || data.location || data.district || 'Tamil Nadu';
    const beneficiaries = data.beneficiaries || data.screenings || '—';
    const desc = (data.about || data.desc || `${title} delivered direct community support across Tamil Nadu.`).trim();

    const received = data.fundsReceived ? formatRupeeText(data.fundsReceived) : (data.fundsUsed ? formatRupeeText(data.fundsUsed) : '—');
    const used = data.fundsUsed ? formatRupeeText(data.fundsUsed) : (data.fundsReceived ? formatRupeeText(data.fundsReceived) : '—');

    setEl('pdCategory', String(category).toUpperCase());
    setEl('pdStatus', String(status).toUpperCase());
    setEl('pdTitle', title);
    setEl('pdDate', date);
    setEl('pdDuration', duration);
    setEl('pdLocation', location);
    setEl('pdBeneficiaries', String(beneficiaries));
    setEl('pdFundsReceived', received);
    setEl('pdFundsUsed', used);

    const descEl = document.getElementById('pdDescription');
    if (descEl) {
        descEl.innerHTML = '';
        desc.split(/\n\s*\n/).filter(p => p.trim()).forEach(paragraph => {
            const p = document.createElement('p');
            p.textContent = paragraph.trim();
            descEl.appendChild(p);
        });
    }

    const finBox = document.getElementById('pdFinancialsBox');
    if (finBox) {
        finBox.classList.toggle('hidden', received === '—' && used === '—');
    }

    // Photos
    const photos = Array.isArray(data.photos) && data.photos.length > 0
        ? data.photos
        : (data.cover || data.img ? [data.cover || data.img] : []);
    const gallerySec = document.getElementById('pdGallerySection');
    const galleryGrid = document.getElementById('pdGalleryGrid');
    if (gallerySec && galleryGrid) {
        galleryGrid.innerHTML = '';
        if (photos.length > 0) {
            photos.forEach(src => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'rounded-2xl overflow-hidden border border-cream-300 bg-cream-100 h-32 sm:h-36 cursor-pointer hover:opacity-95 transition';
                btn.onclick = () => openLightbox(src, title, location, date);
                const img = document.createElement('img');
                img.src = src;
                img.alt = title;
                img.className = 'w-full h-full object-cover';
                btn.appendChild(img);
                galleryGrid.appendChild(btn);
            });
            gallerySec.classList.remove('hidden');
        } else {
            gallerySec.classList.add('hidden');
        }
    }

    // Report PDF
    const reportSec = document.getElementById('pdReportSection');
    const reportLink = document.getElementById('pdReportLink');
    const reportLabel = document.getElementById('pdReportLabel');
    if (reportSec && reportLink) {
        if (data.reportPdf) {
            reportLink.href = data.reportPdf;
            if (reportLabel) reportLabel.textContent = data.reportPdfName ? `Download ${data.reportPdfName}` : 'Download Project Report (PDF)';
            reportSec.classList.remove('hidden');
        } else {
            reportSec.classList.add('hidden');
        }
    }

    modal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
}

function closeProjectDetailModal() {
    const modal = document.getElementById('projectDetailModal');
    if (modal) modal.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
}

window.openProjectDetailModal = openProjectDetailModal;
window.closeProjectDetailModal = closeProjectDetailModal;

if (document.getElementById('projectDetailModal')) {
    loadDynamicProjectRecords();
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeProjectDetailModal();
    });
}

function handleEventCardClick(event, title, loc, date, desc, index) {
    if (isEditMode) {
        event.preventDefault();
        event.stopPropagation();
        const container = event.currentTarget.querySelector('.photo-editable-container');
        const img = container ? container.querySelector('img[data-photo-id]') : null;
        if (img) {
            const photoId = img.getAttribute('data-photo-id');
            triggerPhotoReplacement(photoId, img);
        }
        return;
    }

    // Open full Project Details modal on projects.html
    if (document.getElementById('projectDetailModal')) {
        const cardImg = event?.currentTarget?.querySelector('img');
        const imgSrc = cardImg ? (cardImg.getAttribute('src') || '') : '';
        const cat = event?.currentTarget?.getAttribute('data-category') || 'Community Development';
        const match = findMatchingProjectRecord(title, date, imgSrc);

        const cleanTitle = String(title || '').replace(/^\d+\s+/, '').trim();
        openProjectDetailModal(match ? {
            ...match,
            fullTitle: match.fullTitle || match.title || cleanTitle,
            location: match.city || match.location || loc,
            date: match.date || date,
            desc: match.desc || match.about || desc,
            photos: Array.isArray(match.photos) && match.photos.length > 0 ? match.photos : (imgSrc ? [imgSrc] : [])
        } : {
            title: cleanTitle,
            fullTitle: cleanTitle,
            category: cat,
            status: 'Completed',
            date,
            duration: '1 day',
            location: loc,
            desc,
            img: imgSrc,
            photos: imgSrc ? [imgSrc] : []
        });
        return;
    }

    updateImpactPhotoList();
    const foundIdx = currentImpactList.findIndex(item => item.title.includes(title) || item.location.includes(loc));
    currentImpactIndex = foundIdx >= 0 ? foundIdx : (typeof index === 'number' ? index : 0);
    openLightboxAtIndex(currentImpactIndex);
}

function openLightbox(src, title, loc, date) {
    const modal = document.getElementById('lightbox');
    const img = document.getElementById('lightboxImg');
    const tEl = document.getElementById('lightboxTitle');
    const lEl = document.getElementById('lightboxLoc');
    const dtEl = document.getElementById('lightboxDate');

    if (modal && img) {
        img.src = src;
        if (tEl) tEl.textContent = title || 'Documented Initiative';
        if (lEl) lEl.innerHTML = `<i class="fas fa-location-dot text-amber-400 mr-1"></i> ${loc || 'Tamil Nadu'}`;
        if (dtEl) dtEl.innerHTML = `<i class="fas fa-calendar text-amber-400 mr-1"></i> ${date || 'Documented Timeline'}`;
        modal.classList.remove('hidden');
    }
}

function openLightboxAtIndex(index) {
    if (!currentImpactList || currentImpactList.length === 0) updateImpactPhotoList();
    if (currentImpactList.length === 0) return;

    if (index < 0) index = currentImpactList.length - 1;
    if (index >= currentImpactList.length) index = 0;

    currentImpactIndex = index;
    const item = currentImpactList[currentImpactIndex];
    if (!item) return;

    const modal = document.getElementById('lightbox');
    const img = document.getElementById('lightboxImg');
    const tEl = document.getElementById('lightboxTitle');
    const lEl = document.getElementById('lightboxLoc');
    const dtEl = document.getElementById('lightboxDate');

    if (modal && img) {
        img.src = item.src;
        if (tEl) tEl.textContent = item.title;
        if (lEl) lEl.innerHTML = `<i class="fas fa-location-dot text-amber-400 mr-1"></i> ${item.location}`;
        if (dtEl) dtEl.innerHTML = `<i class="fas fa-calendar text-amber-400 mr-1"></i> ${item.date}`;
        modal.classList.remove('hidden');
    }
}

function navigateLightbox(direction) {
    openLightboxAtIndex(currentImpactIndex + direction);
}


// Lightbox backdrop click to close
document.addEventListener('click', (e) => {
    const modal = document.getElementById('lightbox');
    if (modal && !modal.classList.contains('hidden') && e.target === modal) {
        closeLightbox();
    }
});

function closeLightbox() {
    const modal = document.getElementById('lightbox');
    if (modal) modal.classList.add('hidden');
}

// Keyboard shortcuts for Lightbox
document.addEventListener('keydown', (e) => {
    const modal = document.getElementById('lightbox');
    if (!modal || modal.classList.contains('hidden')) return;

    if (e.key === 'ArrowLeft') {
        navigateLightbox(-1);
    } else if (e.key === 'ArrowRight') {
        navigateLightbox(1);
    } else if (e.key === 'Escape') {
        closeLightbox();
    }
});

// ================= WINGS FILTER TABS =================
function initWingTabs() {
    const btns = document.querySelectorAll('.wing-tab-btn');
    const cards = document.querySelectorAll('.wing-card');

    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const target = btn.getAttribute('data-wing');
            cards.forEach(card => {
                if (target === 'all' || card.getAttribute('data-wing-id') === target) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

// ================= IMPACT SEARCH & FILTER =================
function initImpactSearch() {
    const searchInput = document.getElementById('impactSearchInput');
    if (!searchInput) return;

    searchInput.addEventListener('input', () => {
        applyGalleryFilterAndSearch();
    });
}

// ================= SCROLL PROGRESS & DYNAMIC NAVBAR ELEVATION =================
function initScrollProgress() {
    const bar = document.getElementById('scrollProgressBar');
    const backBtn = document.getElementById('backToTopBtn');
    const nav = document.getElementById('navbar');

    window.addEventListener('scroll', () => {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        if (bar) bar.style.width = scrolled + '%';

        // Dynamic Navbar Elevation
        if (nav) {
            if (winScroll > 30) {
                nav.classList.add('is-scrolled');
            } else {
                nav.classList.remove('is-scrolled');
            }
        }

        if (backBtn) {
            if (winScroll > 400) {
                backBtn.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-10');
                backBtn.classList.add('opacity-100', 'translate-y-0');
            } else {
                backBtn.classList.add('opacity-0', 'pointer-events-none', 'translate-y-10');
                backBtn.classList.remove('opacity-100', 'translate-y-0');
            }
        }
    }, { passive: true });
}

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ================= SEZHIYAM INTRO PRELOADER =================
function initPreloader() {
    const preloader = document.getElementById('sezhiyamPreloader');
    if (!preloader) return;

    let hasSeenSplash = false;
    try {
        if (window.sessionStorage) {
            hasSeenSplash = sessionStorage.getItem('sezhiyam_splash_seen') === 'true';
        }
    } catch (e) {
        hasSeenSplash = false;
    }

    if (hasSeenSplash) {
        preloader.classList.add('preloader-hidden');
        preloader.style.display = 'none';
        return;
    }

    try {
        if (window.sessionStorage) {
            sessionStorage.setItem('sezhiyam_splash_seen', 'true');
        }
    } catch (e) { }

    // Display for ~1.6s before smooth fade-out and reveal
    setTimeout(() => {
        preloader.classList.add('preloader-fade-out');
        setTimeout(() => {
            preloader.classList.add('preloader-hidden');
            preloader.style.display = 'none';
        }, 650);
    }, 1600);
}


// ================= GALLERY & IMPACT FILTER TABS =================
function initGalleryFilters() {
    const filterBtns = document.querySelectorAll('.gallery-tab-btn');
    if (!filterBtns.length) return;

    // Auto-apply ?filter=... query param (e.g. when clicking a wing card on Home)
    try {
        const params = new URLSearchParams(window.location.search);
        const requestedFilter = (params.get('filter') || '').toLowerCase().trim();
        if (requestedFilter) {
            const matchBtn = Array.from(filterBtns).find(
                (b) => (b.getAttribute('data-filter') || '').toLowerCase() === requestedFilter
            );
            if (matchBtn) {
                filterBtns.forEach(b => b.classList.remove('active'));
                matchBtn.classList.add('active');
            }
        }
    } catch (e) { }

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            applyGalleryFilterAndSearch();
            updateImpactPhotoList();
        });
    });

    applyGalleryFilterAndSearch();
}

function initImpactFilters() {
    const filterBtns = document.querySelectorAll('.impact-tab-btn');
    const impactCards = document.querySelectorAll('#impact .activity-card');

    if (!filterBtns.length || !impactCards.length) return;

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filterValue = btn.getAttribute('data-filter') || 'all';

            impactCards.forEach(item => {
                const categories = (item.getAttribute('data-category') || '').toLowerCase().split(' ');
                if (filterValue === 'all' || categories.includes(filterValue.toLowerCase())) {
                    item.style.display = 'flex';
                    item.classList.remove('is-hidden');
                } else {
                    item.style.display = 'none';
                    item.classList.add('is-hidden');
                }
            });

            updateImpactPhotoList();
        });
    });
}

// ================= TOUCH SWIPE FOR LIGHTBOX =================
function initLightboxSwipe() {
    const modal = document.getElementById('lightbox');
    if (!modal) return;

    let touchStartX = 0;
    let touchEndX = 0;

    modal.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    modal.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        const diff = touchEndX - touchStartX;
        if (Math.abs(diff) > 45) {
            if (diff > 0) {
                navigateLightbox(-1); // Swipe right -> prev
            } else {
                navigateLightbox(1);  // Swipe left -> next
            }
        }
    }, { passive: true });
}


// ================= WHERE WE WORK INTERACTIVE MAP ENGINE =================
const whereWeWorkData = {
    'chennai': {
        name: 'Chennai Region',
        tag: 'Chennai Metropolitan Area',
        initiativesCount: '7+ Documented Drives',
        localities: 'Mannivakkam, Tambaram, Nungambakkam, Pallavaram Slums, Sanatorium, Chrompet, Sembakkam',
        activities: [
            {
                title: 'Orphanage Visit & Dinner',
                location: 'Good Life Centre Orphanage, Mannivakkam',
                date: '04/08/2024',
                desc: 'Special dinner and recreational engagement bringing joy and warmth to children.',
                img: 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
                photoId: 'impact-01'
            },
            {
                title: 'Roadside Food Drive',
                location: 'Tambaram',
                date: '14/09/2024',
                desc: 'Freshly prepared meals and comfort provided to those living on the streets.',
                img: 'projects/roadside-food-drive-and-direct-relief/images/impact-02.png',
                photoId: 'impact-02'
            },
            {
                title: 'Fizz Event with Rotaract Club',
                location: 'Good Shepherd School, Nungambakkam',
                date: '22/09/2024',
                desc: 'Youth educational awareness drive in collaboration with Rotaract Club of Madras.',
                img: 'projects/fizz-event-with-rotaract-club/images/impact-03.jpg',
                photoId: 'impact-03'
            },
            {
                title: 'Diwali Celebration & Relief',
                location: 'Pallavaram Slums',
                date: '31/10/2024',
                desc: 'Festive supplies distribution in partnership with Seyal Foundation and emergency disaster support.',
                img: 'projects/diwali-celebration-and-slum-welfare-drive/images/impact-05.png',
                photoId: 'impact-05'
            },
            {
                title: 'Suburban Food Relief Drive',
                location: 'Tambaram, Sanatorium & Chrompet',
                date: '16/02/2025',
                desc: 'Freshly prepared idly packs and water bottles distributed across transit points.',
                img: 'projects/suburban-transit-food-relief-drive/images/impact-09.png',
                photoId: 'impact-09'
            },
            {
                title: 'Labour Day Care Drive',
                location: 'Tambaram & Sanatorium',
                date: '01/05/2025',
                desc: 'Food packets, biscuits, juice, and water bottles distributed to dedicated workers.',
                img: 'projects/labour-day-workers-care-drive/images/impact-10.jpg',
                photoId: 'impact-10'
            },
            {
                title: 'Nangai Menstrual Hygiene Program',
                location: 'Boaz Public School, Sembakkam',
                date: '23/06/2025',
                desc: 'Menstrual health awareness session with 200 organic sanitary pads sponsored by Mahinsure.',
                img: 'projects/menstrual-health-and-hygiene-awareness-program/images/impact-11.jpg',
                photoId: 'impact-11'
            },
            {
                title: 'Old Age Home Visit',
                location: 'Akshaya Trust',
                date: '07/09/2025',
                desc: 'Warm breakfast and a joyful day spent with elders, creating cherished togetherness.',
                img: 'projects/old-age-home-visit-and-care-day/images/impact-12.png',
                photoId: 'impact-12'
            }
        ]
    },
    'kanchipuram': {
        name: 'Kanchipuram Region',
        tag: 'Kanchipuram District',
        initiativesCount: '3 Documented Drives',
        localities: 'Thiruvenkaranai, Thenambakkam Village, Kaliyanoor',
        activities: [
            {
                title: 'Distribution of Essentials',
                location: 'Thiruvenkaranai, Kanchipuram District',
                date: '05/08/2024',
                desc: 'Vital groceries, rice, wheat flour, rava, and cooking oil distributed to village families.',
                img: 'projects/distribution-of-essentials-to-families/images/impact-04.jpg',
                photoId: 'impact-04'
            },
            {
                title: 'NALAM 1.0 — Diwali Special Welfare Initiative',
                location: 'Thenambakkam Village, Kanchipuram District',
                date: '18/10/2025',
                desc: 'Diwali welfare initiative: food, ration kits, clothes, slippers, sweets, crackers, and games for village families.',
                img: 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
                photoId: 'nalam-01'
            },
            {
                title: 'Pre-New Year Celebration',
                location: 'St. Francis Orphanage, Kaliyanoor',
                date: '28/12/2024',
                desc: 'New dresses, bed sheets, rice, and essentials bringing smiles and hope for the year ahead.',
                img: 'projects/pre-new-year-celebration-and-warmth-drive/images/impact-07.jpg',
                photoId: 'impact-07'
            }
        ]
    },
    'chengalpattu': {
        name: 'Chengalpattu Region',
        tag: 'Chengalpattu District',
        initiativesCount: '1 Documented Initiative',
        localities: 'Irular Community at Puligundram',
        activities: [
            {
                title: 'NALAM Pongal Celebration',
                location: 'Irular Community, Puligundram, Chengalpattu',
                date: '11/01/2025',
                desc: 'Celebrated Pongal with Irular community in collaboration with Seyal Foundation with festive meals and broomstick machine support.',
                img: 'projects/pongal-community-welfare-and-ration-drive/images/impact-08.png',
                photoId: 'impact-08'
            }
        ]
    },
    'nagapattinam': {
        name: 'Nagapattinam',
        tag: 'Coastal Tamil Nadu',
        initiativesCount: '1 Documented Initiative',
        localities: 'Velankanni (Our Lady of Health Higher Secondary School)',
        activities: [
            {
                title: 'Education Support — Ms. Merlin',
                location: 'Our Lady of Health School, Velankanni',
                date: '14/06/2025',
                desc: 'Assistance towards 11th Standard school fees, school supplies, and uniform aid for student Merlin.',
                img: 'projects/education-support-merlin/images/education-merlin.png',
                photoId: 'education-merlin'
            }
        ]
    },
    'namakkal': {
        name: 'Namakkal',
        tag: 'Central Western Tamil Nadu',
        initiativesCount: '1 Documented Initiative',
        localities: 'P. Velur (Kongu Matric Higher Secondary School)',
        activities: [
            {
                title: 'Education Support — B. Farhaana',
                location: 'Kongu Matric School, P. Velur',
                date: '24/05/2026',
                desc: '₹20,000 Term-I fee assistance, school bag, and complete stationery items for student B. Farhaana.',
                img: 'projects/education-support-b-farhaana/images/education-farhaana.png',
                photoId: 'education-farhaana'
            }
        ]
    },
    'sriperumbudur': {
        name: 'Sriperumbudur',
        tag: 'Industrial & Educational Corridor',
        initiativesCount: '2 Documented Initiatives',
        localities: 'Sriperumbudur & Sri Sairam Engineering College',
        activities: [
            {
                title: 'NALAM 2.0 — Pongal Special Welfare Initiative',
                location: 'Sriperumbudur',
                date: 'Pongal Initiative',
                desc: '40 families received full provision kits (rice, wheat flour, cooking oil, dal, rava, sugarcane), fresh food, and community activities.',
                img: 'projects/nalam-2-0-pongal-special-welfare-initiative/images/nalam-02.png',
                photoId: 'nalam-02'
            },
            {
                title: 'International Youth Day Conference',
                location: 'Isaac Newton Hall, Sri Sairam Engineering College',
                date: '12/08/2026',
                desc: 'Youth leadership and social change conference organized in association with Sri Sairam Engineering College.',
                img: 'projects/annual-labour-day-food-relief/images/impact-13.png',
                photoId: 'impact-13'
            }
        ]
    }
};

let currentSelectedRegion = 'chennai';

function selectWhereWeWorkRegion(regionId, shouldScroll = false) {
    if (!whereWeWorkData[regionId]) return;
    currentSelectedRegion = regionId;
    const data = whereWeWorkData[regionId];

    // Update map marker active states
    document.querySelectorAll('.map-marker-btn').forEach(btn => {
        if (btn.getAttribute('data-region') === regionId) {
            btn.classList.add('is-active');
        } else {
            btn.classList.remove('is-active');
        }
    });

    // Update the Activity Panel on the right
    const titleEl = document.getElementById('panelRegionTitle');
    const tagEl = document.getElementById('panelRegionTag');
    const badgeEl = document.getElementById('panelRegionBadge');
    const localitiesEl = document.getElementById('panelRegionLocalities');
    const listEl = document.getElementById('panelActivitiesList');
    const galleryLinkEl = document.getElementById('panelGalleryLink');

    if (titleEl) titleEl.textContent = data.name;
    if (tagEl) tagEl.textContent = data.tag;
    if (badgeEl) badgeEl.innerHTML = `<i class="fas fa-layer-group text-gold-600 mr-1.5"></i> ${data.initiativesCount}`;
    if (localitiesEl) localitiesEl.textContent = data.localities;

    if (listEl) {
        listEl.innerHTML = data.activities.map(act => `
            <div class="region-activity-item" onclick="handleEventCardClick(event, '${act.title}', '${act.location}', '${act.date}', '${act.desc}')">
                <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-cream-100 shrink-0 border border-cream-200">
                    <img src="${act.img}" alt="${act.title}" class="w-full h-full object-cover" loading="lazy">
                </div>
                <div class="flex-1 min-w-0 space-y-1">
                    <div class="flex items-center gap-2">
                        <span class="text-[10px] font-bold text-forest-700 bg-cream-100 px-2 py-0.5 rounded-full border border-cream-300"><i class="fas fa-calendar mr-1 text-gold-600"></i> ${act.date}</span>
                    </div>
                    <h4 class="font-bold text-xs sm:text-sm font-serif text-forest-950 truncate">${act.title}</h4>
                    <p class="text-[11px] font-semibold text-forest-700 truncate"><i class="fas fa-location-dot text-forest-600 mr-1"></i> ${act.location}</p>
                    <p class="text-[11px] text-forest-800/80 line-clamp-1">${act.desc}</p>
                </div>
            </div>
        `).join('');
    }

    if (galleryLinkEl) {
        galleryLinkEl.innerHTML = `<span>Explore ${data.name} in Gallery</span> <i class="fas fa-arrow-right text-gold-400"></i>`;
    }

    if (shouldScroll) {
        const reachSection = document.getElementById('reach');
        if (reachSection) {
            reachSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
}

function initWhereWeWork() {
    const markerBtns = document.querySelectorAll('.map-marker-btn');
    markerBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const region = btn.getAttribute('data-region');
            if (region) selectWhereWeWorkRegion(region, false);
        });
    });

    // Initialize with default region
    selectWhereWeWorkRegion('chennai', false);
}

// ================= SCROLL-SPY / ACTIVE NAVBAR SYSTEM =================
function initScrollSpy() {
    const desktopNavLinks = document.querySelectorAll('#navbar nav a.nav-link');
    const mobileNavLinks = document.querySelectorAll('#mobileDrawer a:not(#mobileDonateBtn)');

    const sectionIds = ['hero', 'about', 'reach', 'timeline', 'impact', 'wings', 'team', 'nalam', 'contact'];
    const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean);

    if (sections.length === 0) return;

    let isManualClick = false;
    let manualTimer = null;

    function setActiveLink(activeId) {
        if (!activeId) return;

        // Desktop nav links
        desktopNavLinks.forEach(link => {
            const href = link.getAttribute('href') || '';
            const match = href === `#${activeId}` || (activeId === 'hero' && (href === '#hero' || href === '#'));
            if (match) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // Mobile drawer links
        mobileNavLinks.forEach(link => {
            const href = link.getAttribute('href') || '';
            const match = href === `#${activeId}` || (activeId === 'hero' && (href === '#hero' || href === '#'));
            if (match) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    function onScroll() {
        if (isManualClick) return;

        const scrollY = window.scrollY || window.pageYOffset;
        const navHeight = (document.getElementById('navbar')?.offsetHeight || 80);
        const scrollPosition = scrollY + navHeight + 60;
        const windowHeight = window.innerHeight;
        const docHeight = document.documentElement.scrollHeight;

        // 1. Near top of page -> activate HOME / hero
        if (scrollY < 120) {
            setActiveLink('hero');
            return;
        }

        // 2. Near bottom of page -> activate CONTACT
        if (scrollY + windowHeight >= docHeight - 80) {
            setActiveLink('contact');
            return;
        }

        // 3. Find current active section
        let currentSectionId = 'hero';
        for (let i = 0; i < sections.length; i++) {
            const sec = sections[i];
            const secTop = sec.offsetTop;
            const secHeight = sec.offsetHeight;

            if (scrollPosition >= secTop && scrollPosition < secTop + secHeight) {
                currentSectionId = sec.id;
                break;
            } else if (scrollPosition >= secTop) {
                currentSectionId = sec.id;
            }
        }

        setActiveLink(currentSectionId);
    }

    // Attach click listeners
    const allAnchorLinks = [...desktopNavLinks, ...mobileNavLinks];
    allAnchorLinks.forEach(link => {
        const href = link.getAttribute('href') || '';
        if (href.startsWith('#')) {
            link.addEventListener('click', () => {
                const targetId = href.substring(1);
                const targetEl = document.getElementById(targetId);
                if (targetEl) {
                    isManualClick = true;
                    clearTimeout(manualTimer);
                    setActiveLink(targetId);

                    if (typeof closeMobileDrawer === 'function') {
                        closeMobileDrawer();
                    }

                    manualTimer = setTimeout(() => {
                        isManualClick = false;
                        onScroll();
                    }, 800);
                }
            });
        }
    });

    // Throttled scroll listener
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                onScroll();
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });

    // Initial check on load
    onScroll();
}

// ================= APPLICATION INITIALIZATION =================
function initializeApp() {
    initPreloader();
    checkEnvironmentMode();

    isEditMode = false;
    document.body.classList.remove('edit-mode-active');

    // Initialize all UI components immediately
    initMobileMenu();
    initScrollSpy();
    initContactForm();
    initPhotoClickDelegation();
    initFileInputListener();
    initScrollProgress();
    initStatCounters();
    initScrollAnimations();
    initWingTabs();
    initImpactSearch();
    initGalleryFilters();
    initImpactFilters();
    initWhereWeWork();
    initLightboxSwipe();

    // Load manifest and IndexedDB asynchronously in background without blocking UI
    loadManifestPhotos().then(manifestPhotoIds => {
        loadPhotosFromIndexedDB(manifestPhotoIds);
        syncIndexedDBToDiskServer();
    }).catch(err => {
        console.warn('Background photo loading warning:', err);
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

// ================= EDIT MODE TOGGLE & LOCK =================
function toggleEditMode() {
    isEditMode = !isEditMode;

    const btnIcon = document.getElementById('editBtnIcon');
    const btnText = document.getElementById('editBtnText');
    const btn = document.getElementById('fixedEditToggleBtn');
    const notification = document.getElementById('editModeNotification');

    if (isEditMode) {
        document.body.classList.add('edit-mode-active');
        if (btnIcon) btnIcon.textContent = '🔒';
        if (btnText) btnText.textContent = 'Lock Photos';
        if (btn) {
            btn.className = 'fixed bottom-6 right-6 z-50 px-5 py-3 rounded-full bg-amber-500 text-slate-900 font-extrabold text-sm shadow-2xl border-2 border-forest-900 hover:scale-105 transition flex items-center gap-2';
        }
        if (notification) notification.classList.remove('hidden');
        showToast('Photo Edit Mode ON. Click any photo to replace.', 'info');
    } else {
        document.body.classList.remove('edit-mode-active');
        if (btnIcon) btnIcon.textContent = '📷';
        if (btnText) btnText.textContent = 'Edit Photos';
        if (btn) {
            btn.className = 'fixed bottom-6 right-6 z-50 px-5 py-3 rounded-full bg-forest-900 text-amber-400 font-extrabold text-sm shadow-2xl border-2 border-brand-500 hover:scale-105 transition flex items-center gap-2';
        }
        if (notification) notification.classList.add('hidden');
        showToast('Photo Edit Mode OFF. Visitor view active.', 'success');
    }
}

function initPhotoClickDelegation() {
    document.addEventListener('click', (e) => {
        if (!isEditMode) return;

        const container = e.target.closest('.photo-editable-container');
        const img = e.target.tagName === 'IMG' && e.target.getAttribute('data-photo-id')
            ? e.target
            : (container ? container.querySelector('img[data-photo-id]') : null);

        if (img) {
            e.preventDefault();
            e.stopPropagation();

            const photoId = img.getAttribute('data-photo-id') || (container ? container.getAttribute('data-photo-id') : null);
            if (photoId) {
                triggerPhotoReplacement(photoId, img);
            }
        }
    }, true);

    document.addEventListener('contextmenu', (e) => {
        if (!isEditMode) return;

        const container = e.target.closest('.photo-editable-container');
        const img = e.target.tagName === 'IMG' && e.target.getAttribute('data-photo-id')
            ? e.target
            : (container ? container.querySelector('img[data-photo-id]') : null);

        if (img) {
            e.preventDefault();
            e.stopPropagation();

            const photoId = img.getAttribute('data-photo-id') || (container ? container.getAttribute('data-photo-id') : null);
            if (photoId) {
                resetPhotoToOriginal(photoId);
            }
        }
    }, true);
}

function triggerPhotoReplacement(photoId, imgElement) {
    currentEditingPhotoId = photoId;
    currentEditingImgElement = imgElement;

    const fileInput = document.getElementById('realFileInput');
    if (fileInput) {
        fileInput.value = '';
        fileInput.click();
    }
}

function initFileInputListener() {
    const fileInput = document.getElementById('realFileInput');
    if (!fileInput) return;

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file || !currentEditingPhotoId || !currentEditingImgElement) return;

        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!validTypes.includes(file.type.toLowerCase())) {
            showToast('Please select a JPG, PNG or WEBP image.', 'warning');
            return;
        }

        const reader = new FileReader();
        reader.onload = async (event) => {
            const dataUrl = event.target.result;
            currentEditingImgElement.src = dataUrl;

            const matchingImgs = document.querySelectorAll(`img[data-photo-id="${currentEditingPhotoId}"]`);
            matchingImgs.forEach(img => img.src = dataUrl);

            await savePhotoToIndexedDB(currentEditingPhotoId, dataUrl);
            uploadPhotoToDiskServer(currentEditingPhotoId, dataUrl, true);
        };
        reader.readAsDataURL(file);
    });
}

function uploadPhotoToDiskServer(photoId, dataUrl, showNotification = true) {
    fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId: photoId, dataUrl: dataUrl })
    })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
            if (data && data.url) {
                const cleanUrl = data.url.startsWith('/') ? data.url : '/' + data.url;
                console.log(`[Project Asset Saved] Photo "${photoId}" -> ${cleanUrl}`);
                const matchingImgs = document.querySelectorAll(`img[data-photo-id="${photoId}"]`);
                matchingImgs.forEach(img => img.src = cleanUrl);
                if (showNotification) {
                    showToast(`Saved to project file: images/uploads/${data.filename}`, 'success');
                }
            }
        })
        .catch((err) => {
            console.warn('Disk upload endpoint not reachable:', err);
        });
}

async function deletePhotoFromIndexedDB(photoId) {
    try {
        const db = await openPhotoDB();
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.delete(photoId);
        return new Promise((resolve) => {
            tx.oncomplete = () => resolve();
        });
    } catch (err) {
        console.error('Error deleting photo from IndexedDB:', err);
    }
}

async function resetPhotoToOriginal(photoId) {
    await deletePhotoFromIndexedDB(photoId);

    fetch('/api/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId: photoId })
    }).catch(() => { });

    const imgs = document.querySelectorAll(`img[data-photo-id="${photoId}"]`);
    imgs.forEach(img => {
        const orig = img.getAttribute('data-original-src');
        if (orig) img.src = orig;
    });
    showToast(`Photo "${photoId}" reset to original PDF photograph.`, 'info');
}

async function resetAllPhotos() {
    try {
        const db = await openPhotoDB();
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.clear();
        await new Promise((resolve) => { tx.oncomplete = () => resolve(); });

        const imgs = document.querySelectorAll('img[data-original-src]');
        imgs.forEach(img => {
            const orig = img.getAttribute('data-original-src');
            if (orig) img.src = orig;
        });
        showToast('All photos reset to original PDF photographs.', 'success');
    } catch (err) {
        console.error('Error resetting all photos:', err);
    }
}

// ================= WEBSITE NAVIGATION & MODALS =================
function initMobileMenu() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileDrawer');
    const icon = document.getElementById('menuIcon');

    if (!menuBtn || !drawer) return;

    menuBtn.addEventListener('click', () => {
        const isHidden = drawer.classList.contains('hidden');
        if (isHidden) {
            drawer.classList.remove('hidden');
            icon.classList.remove('fa-bars');
            icon.classList.add('fa-xmark');
        } else {
            drawer.classList.add('hidden');
            icon.classList.remove('fa-xmark');
            icon.classList.add('fa-bars');
        }
    });

    drawer.querySelectorAll('a, button').forEach(el => {
        el.addEventListener('click', () => {
            closeMobileDrawer();
        });
    });
}

function closeMobileDrawer() {
    const drawer = document.getElementById('mobileDrawer');
    const icon = document.getElementById('menuIcon');
    if (drawer) drawer.classList.add('hidden');
    if (icon) {
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
    }
}
window.closeMobileDrawer = closeMobileDrawer;
window.toggleMobileMenu = closeMobileDrawer;

function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('cName').value.trim();
        showToast(`Thank you ${name}! Message sent to sezhiyamfoundation@gmail.com`, 'success');
        form.reset();
    });
}

function openEventModal(title, location, date, desc) {
    const modal = document.getElementById('eventModal');
    const tEl = document.getElementById('eventModalTitle');
    const lEl = document.getElementById('eventModalLoc');
    const dtEl = document.getElementById('eventModalDate');
    const dEl = document.getElementById('eventModalDesc');

    if (tEl) tEl.textContent = title;
    if (lEl) lEl.innerHTML = `<i class="fas fa-location-dot mr-1 text-brand-600"></i> ${location || 'Documented Field Activity'}`;
    if (dtEl) dtEl.innerHTML = `<i class="fas fa-calendar mr-1 text-brand-600"></i> ${date || 'Official Timeline'}`;
    if (dEl) dEl.textContent = desc || 'Documented community welfare initiative by Sezhiyam Foundation.';

    if (modal) modal.classList.remove('hidden');
}

function closeEventModal() {
    const modal = document.getElementById('eventModal');
    if (modal) modal.classList.add('hidden');
}

function openVolunteerModal() {
    const modal = document.getElementById('volunteerModal');
    if (modal) modal.classList.remove('hidden');
}

function closeVolunteerModal() {
    const modal = document.getElementById('volunteerModal');
    if (modal) modal.classList.add('hidden');
}

function submitVolunteer() {
    const name = document.getElementById('vName').value.trim();
    const email = document.getElementById('vEmail').value.trim();

    if (!name || !email) {
        showToast('Please enter your full name and email.', 'warning');
        return;
    }

    closeVolunteerModal();
    showToast(`Thank you ${name}! Your volunteer application has been received.`, 'success');
}

// ================= DONATION FLOW & RAZORPAY CONTROLLER =================

// Obtain Razorpay Key from localStorage or server config
function getRazorpayKey() {
    return localStorage.getItem('sezhiyam_razorpay_key') || 'rzp_test_51MockSezhiyam';
}

function openDonationModal(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (e && e.stopPropagation) e.stopPropagation();

    showDonationView('online');
    updateDonationAmountDisplay();

    const modal = document.getElementById('donationModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('is-active');
        modal.style.display = 'flex';
        document.body.classList.add('overflow-hidden');
    }
}

function closeDonationModal(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (e && e.stopPropagation) e.stopPropagation();

    const modal = document.getElementById('donationModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('is-active');
        modal.style.display = 'none';
        document.body.classList.remove('overflow-hidden');
    }
}

function showDonationView(viewName) {
    const viewOnline = document.getElementById('donationViewOnline');
    const viewBank = document.getElementById('donationViewBank');
    const viewReceipt = document.getElementById('donationViewReceipt');

    const tabOnline = document.getElementById('tabDonateOnline');
    const tabBank = document.getElementById('tabDonateBank');

    if (viewOnline) viewOnline.classList.add('hidden');
    if (viewBank) viewBank.classList.add('hidden');
    if (viewReceipt) viewReceipt.classList.add('hidden');

    if (tabOnline && tabBank) {
        if (viewName === 'bank') {
            tabBank.classList.add('bg-forest-900', 'text-gold-400', 'shadow');
            tabBank.classList.remove('text-forest-800', 'bg-cream-100');
            tabOnline.classList.remove('bg-forest-900', 'text-gold-400', 'shadow');
            tabOnline.classList.add('text-forest-800', 'bg-cream-100');
        } else {
            tabOnline.classList.add('bg-forest-900', 'text-gold-400', 'shadow');
            tabOnline.classList.remove('text-forest-800', 'bg-cream-100');
            tabBank.classList.remove('bg-forest-900', 'text-gold-400', 'shadow');
            tabBank.classList.add('text-forest-800', 'bg-cream-100');
        }
    }

    if (viewName === 'bank' && viewBank) {
        viewBank.classList.remove('hidden');
    } else if (viewName === 'receipt' && viewReceipt) {
        viewReceipt.classList.remove('hidden');
    } else if (viewOnline) {
        viewOnline.classList.remove('hidden');
    }
}

// Preset Amount Selection
function setDonationPreset(amount) {
    const amtInput = document.getElementById('donorAmount');
    if (amtInput) {
        amtInput.value = amount;
    }
    // Update active state of preset buttons
    const chips = document.querySelectorAll('.donation-preset-chip');
    chips.forEach(chip => {
        if (parseInt(chip.getAttribute('data-amount')) === amount) {
            chip.classList.add('active');
        } else {
            chip.classList.remove('active');
        }
    });
    updateDonationAmountDisplay();
}

// Update live button text
function updateDonationAmountDisplay() {
    const amtInput = document.getElementById('donorAmount');
    const payBtnLabel = document.getElementById('payBtnLabel');

    let amount = parseFloat(amtInput?.value) || 0;
    if (amount < 0) amount = 0;

    if (payBtnLabel) {
        payBtnLabel.textContent = `Proceed to Pay ₹${amount.toLocaleString('en-IN')} via Razorpay`;
    }
}

// Handle Razorpay Payment Trigger
function handleRazorpayDonation(e) {
    if (e && e.preventDefault) e.preventDefault();

    const nameEl = document.getElementById('donorName');
    const emailEl = document.getElementById('donorEmail');
    const phoneEl = document.getElementById('donorPhone');
    const amountEl = document.getElementById('donorAmount');
    const panEl = document.getElementById('donorPan');
    const causeEl = document.getElementById('donorCause');
    const cityEl = document.getElementById('donorCity');
    const anonEl = document.getElementById('donorAnonymous');
    const payBtn = document.getElementById('payRazorpayBtn');

    const name = nameEl?.value.trim() || '';
    const email = emailEl?.value.trim() || '';
    const phone = phoneEl?.value.trim() || '';
    const amount = parseFloat(amountEl?.value) || 0;
    const pan = panEl?.value.trim().toUpperCase() || '';
    const cause = causeEl?.value || 'General Welfare & Community Action';
    const city = cityEl?.value.trim() || '';
    const isAnonymous = anonEl?.checked || false;

    const setDonationError = (msg) => {
        const errBox = document.getElementById('donationFormError');
        const errMsg = document.getElementById('donationFormErrorMsg');
        if (!errBox || !errMsg) return;
        if (msg) {
            errMsg.textContent = msg;
            errBox.classList.remove('hidden');
        } else {
            errMsg.textContent = '';
            errBox.classList.add('hidden');
        }
    };

    // Validation (inline inside modal only — no toast behind backdrop)
    setDonationError('');
    if (!name) {
        setDonationError('Please enter your full name.');
        nameEl?.focus();
        return;
    }
    if (!email || !email.includes('@')) {
        setDonationError('Please enter a valid email address for your 80G receipt.');
        emailEl?.focus();
        return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (!phone || cleanPhone.length !== 10) {
        setDonationError('Please enter a valid 10-digit mobile number.');
        phoneEl?.focus();
        return;
    }
    if (!amount || amount < 10) {
        setDonationError('Please enter a valid donation amount (minimum ₹10).');
        amountEl?.focus();
        return;
    }

    // PAN validation (if entered, optional)
    if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
        if (!confirm('The entered PAN format looks unusual (Standard: 5 letters, 4 numbers, 1 letter). Proceed anyway?')) {
            panEl?.focus();
            return;
        }
    }

    // Lock the amount into Razorpay
    const amountInPaise = Math.round(amount * 100);
    const key = getRazorpayKey();

    if (payBtn) {
        payBtn.disabled = true;
        payBtn.innerHTML = `<i class="fas fa-spinner fa-spin mr-2"></i> Connecting to Razorpay Gateway...`;
    }

    const donorPayload = {
        name,
        email,
        phone: cleanPhone,
        amount,
        pan: pan || 'Not Provided',
        cause,
        city: city || 'Not Specified',
        isAnonymous
    };

    if (typeof window.Razorpay === 'undefined') {
        resetPayButton();
        setDonationError('Razorpay checkout script failed to load. Please refresh and try again.');
        return;
    }

    // Create a real server-side Razorpay order with the locked amount
    fetch('/api/razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(donorPayload)
    })
        .then(async (res) => ({ ok: res.ok, data: await res.json().catch(() => ({})) }))
        .then(({ ok, data }) => {
            if (!ok || !data.success || !data.orderId || !data.keyId) {
                resetPayButton();
                setDonationError(data.error || 'Payment gateway is not ready yet. Please try Bank Transfer / UPI.');
                return;
            }

            const options = {
                key: data.keyId,
                order_id: data.orderId,
                amount: data.amount,
                currency: data.currency || 'INR',
                name: 'Sezhiyam Foundation',
                description: `Donation: ${cause}`,
                image: 'images/logo.png',
                prefill: {
                    name: name,
                    email: email,
                    contact: cleanPhone
                },
                notes: {
                    pan_card: pan || 'NOT_PROVIDED',
                    cause: cause,
                    city: city || 'Not Specified',
                    is_anonymous: isAnonymous ? 'Yes' : 'No'
                },
                theme: {
                    color: '#133024'
                },
                handler: function (response) {
                    fetch('/api/razorpay-verify', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                            ...donorPayload,
                            formattedDate: new Date().toLocaleString('en-IN')
                        })
                    })
                        .then(async (vr) => ({ ok: vr.ok, data: await vr.json().catch(() => ({})) }))
                        .then(({ ok: vok, data: vdata }) => {
                            resetPayButton();
                            if (vok && vdata.success) {
                                completeDonationSuccess({
                                    ...donorPayload,
                                    paymentId: response.razorpay_payment_id,
                                    orderId: response.razorpay_order_id,
                                    signature: response.razorpay_signature || '',
                                    date: new Date().toISOString()
                                });
                            } else {
                                setDonationError(vdata.error || 'Payment received, but verification failed. Please contact sezhiyamfoundation@gmail.com.');
                            }
                        })
                        .catch(() => {
                            resetPayButton();
                            setDonationError('Payment received, but verification timed out. Please contact sezhiyamfoundation@gmail.com.');
                        });
                },
                modal: {
                    ondismiss: function () {
                        resetPayButton();
                    }
                }
            };

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', function (response) {
                resetPayButton();
                setDonationError((response.error && response.error.description) || 'Payment failed. Please try again.');
            });
            rzp.open();
        })
        .catch(() => {
            resetPayButton();
            setDonationError('Unable to reach payment gateway. Please try again.');
        });
}

function resetPayButton() {
    const payBtn = document.getElementById('payRazorpayBtn');
    if (payBtn) {
        payBtn.disabled = false;
        updateDonationAmountDisplay();
    }
}

// Seamless Simulation / Testing Mode (for immediate verification)
function simulateRazorpayCheckout(donor) {
    setTimeout(() => {
        resetPayButton();
        const mockPayId = 'pay_' + Math.random().toString(36).substring(2, 11).toUpperCase();
        completeDonationSuccess({
            ...donor,
            paymentId: mockPayId,
            orderId: 'order_test_' + Date.now(),
            date: new Date().toISOString(),
            isTestMode: true
        });
    }, 800);
}

// Complete Donation & Generate Official 80G Digital Receipt
function completeDonationSuccess(record) {
    const receiptNo = 'SF-REC-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000);
    record.receiptNo = receiptNo;
    record.formattedDate = new Date().toLocaleDateString('en-IN', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    // Save to localStorage
    try {
        let saved = JSON.parse(localStorage.getItem('sezhiyam_donations') || '[]');
        saved.unshift(record);
        localStorage.setItem('sezhiyam_donations', JSON.stringify(saved));
    } catch (e) { }

    // Send to backend server
    fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
    }).catch(err => console.log('Donation sync notice:', err));

    // Render digital receipt
    renderDigitalReceipt(record);
    showDonationView('receipt');
    showToast(`Payment successful! Receipt ${receiptNo} generated.`, 'success');
}

function renderDigitalReceipt(rec) {
    const container = document.getElementById('receiptCardContent');
    if (!container) return;

    container.innerHTML = `
        <div class="bg-forest-50 p-5 rounded-2xl border border-forest-200 text-left space-y-4">
            <div class="flex items-center justify-between pb-3 border-b border-forest-200">
                <div>
                    <span class="text-[10px] font-bold uppercase tracking-wider text-forest-700">Official Donation Receipt</span>
                    <h4 class="font-serif font-bold text-lg text-forest-950">${rec.receiptNo}</h4>
                </div>
                <div class="text-right">
                    <span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase tracking-wider">
                        <i class="fas fa-check-circle"></i> Paid
                    </span>
                    <span class="block text-[10px] text-gray-500 mt-0.5">${rec.formattedDate}</span>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-3 text-xs">
                <div>
                    <span class="text-gray-500 block">Donor Name:</span>
                    <strong class="text-forest-950">${rec.name}</strong>
                </div>
                <div>
                    <span class="text-gray-500 block">Donation Amount:</span>
                    <strong class="text-forest-900 text-base font-serif">₹${Number(rec.amount).toLocaleString('en-IN')}</strong>
                </div>
                <div>
                    <span class="text-gray-500 block">Email Address:</span>
                    <span class="text-forest-950 font-medium">${rec.email}</span>
                </div>
                <div>
                    <span class="text-gray-500 block">Mobile:</span>
                    <span class="text-forest-950 font-medium">${rec.phone}</span>
                </div>
                <div>
                    <span class="text-gray-500 block">PAN Card:</span>
                    <span class="text-forest-950 font-semibold">${rec.pan}</span>
                </div>
                <div>
                    <span class="text-gray-500 block">Razorpay ID:</span>
                    <span class="font-mono text-forest-800 text-[11px]">${rec.paymentId}</span>
                </div>
            </div>

            <div class="pt-2 border-t border-forest-200 text-xs">
                <span class="text-gray-500 block">Cause Supported:</span>
                <strong class="text-forest-950">${rec.cause}</strong>
            </div>

            <div class="p-2.5 rounded-xl bg-white border border-forest-100 text-[11px] text-forest-800 space-y-1">
                <p class="font-bold flex items-center gap-1.5 text-forest-900">
                    <i class="fas fa-certificate text-gold-500"></i> Section 80G Tax Exemption Clause
                </p>
                <p class="text-gray-600">
                    Donations to Sezhiyam Foundation are 50% tax exempt under Section 80G of the Indian Income Tax Act 1961. Unique Registration: SF-80G-TN-2024.
                </p>
            </div>
        </div>
    `;
}

function printDonationReceipt() {
    window.print();
}

function copyTextToClipboard(text, msg) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            showToast(msg || 'Copied to clipboard!', 'success');
        });
    } else {
        showToast(msg || 'Copied to clipboard!', 'success');
    }
}

// Explicit window bindings
window.openDonationModal = openDonationModal;
window.closeDonationModal = closeDonationModal;
window.showDonationView = showDonationView;
window.setDonationPreset = setDonationPreset;
window.updateDonationAmountDisplay = updateDonationAmountDisplay;
window.handleRazorpayDonation = handleRazorpayDonation;
window.printDonationReceipt = printDonationReceipt;
window.copyTextToClipboard = copyTextToClipboard;

// Global modal background & key listeners for donation modal
document.addEventListener('click', (e) => {
    const dModal = document.getElementById('donationModal');
    if (dModal && (dModal.classList.contains('is-active') || dModal.style.display === 'flex' || !dModal.classList.contains('hidden'))) {
        if (e.target === dModal) {
            closeDonationModal();
        }
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const dModal = document.getElementById('donationModal');
        if (dModal && (dModal.classList.contains('is-active') || dModal.style.display === 'flex' || !dModal.classList.contains('hidden'))) {
            closeDonationModal();
        }
    }
});

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    const toastIcon = document.getElementById('toastIcon');

    if (!toast || !toastMsg) return;

    toastMsg.textContent = message;

    if (type === 'success') {
        toastIcon.className = 'fas fa-check-circle text-emerald-400';
    } else if (type === 'warning') {
        toastIcon.className = 'fas fa-exclamation-triangle text-amber-400';
    } else {
        toastIcon.className = 'fas fa-info-circle text-brand-400';
    }

    toast.classList.remove('translate-y-20', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');

    setTimeout(() => {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 4000);
}
