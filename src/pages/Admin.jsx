import React, { useState, useEffect, useRef } from 'react';
import {
  fetchCollection,
  saveCollectionData,
  DEFAULT_PROJECTS,
  DEFAULT_TEAM,
  DEFAULT_NALAM,
  DEFAULT_NEWS,
  DEFAULT_LOCATIONS
} from '../data/store';

function ImageDropzone({ label, value, onChange, triggerToast, isRound = false }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const processFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      triggerToast('Please select a valid image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target.result;
      const photoId = `admin-upload-${Date.now()}`;
      triggerToast('Uploading image...');

      // Optimistic preview
      onChange(dataUrl);

      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ photoId, dataUrl })
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.url) {
            onChange(json.url);
            triggerToast('Image uploaded successfully!');
            return;
          }
        }
        triggerToast('Image attached!');
      } catch (err) {
        triggerToast('Image attached locally');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-1.5">
      <label className="block uppercase text-gray-700 font-bold">
        {label} <span className="text-xs font-normal text-gray-400 lowercase">(drag & drop or click)</span>
      </label>
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition relative ${
          isDragging ? 'border-emerald-600 bg-emerald-50/80 scale-[1.01]' : 'border-gray-300 hover:border-emerald-600 bg-gray-50/70 hover:bg-emerald-50/20'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files && e.target.files[0];
            if (f) processFile(f);
            e.target.value = '';
          }}
        />

        {value ? (
          <div className="flex items-center justify-between gap-3 p-2 bg-white rounded-xl border border-gray-200 shadow-xs text-left">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={value}
                alt="Preview"
                className={`w-14 h-12 object-cover border border-gray-200 shrink-0 ${isRound ? 'w-12 h-12 rounded-full' : 'rounded-lg'}`}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-800 truncate max-w-[200px] sm:max-w-[260px]">{value.split('/').pop() || value}</p>
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                  <i className="fas fa-circle-check"></i> Image selected
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold transition"
            >
              Replace
            </button>
          </div>
        ) : (
          <div className="space-y-1 py-1">
            <div className="w-10 h-10 mx-auto rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <i className="fas fa-cloud-arrow-up text-lg"></i>
            </div>
            <p className="text-xs font-bold text-gray-800">
              Drag & drop image here, or <span className="text-emerald-700 underline">browse</span>
            </p>
            <p className="text-[11px] text-gray-400">Supports PNG, JPG, JPEG, WEBP (Max 10MB)</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Admin({ onBackToPublic }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [emailInput, setEmailInput] = useState('sezhiyamfoundation@gmail.com');
  const [passwordInput, setPasswordInput] = useState('Sezhiyam@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('projects');

  // Datasets
  const [projects, setProjects] = useState([]);
  const [team, setTeam] = useState([]);
  const [nalamList, setNalamList] = useState([]);
  const [news, setNews] = useState([]);
  const [locations, setLocations] = useState([]);
  const [donations, setDonations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Modals state
  const [modalType, setModalType] = useState(null); // 'project' | 'team' | 'nalam' | 'news' | 'location'
  const [editingIndex, setEditingIndex] = useState(-1);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    const savedUser = sessionStorage.getItem('sezhiyam_admin_user') || localStorage.getItem('sezhiyam_admin_user');
    if (savedUser && savedUser.toLowerCase() === 'sezhiyamfoundation@gmail.com') {
      setIsAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllAdminData();
    }
  }, [isAuthenticated]);

  const loadAllAdminData = async () => {
    const p = await fetchCollection('projects', DEFAULT_PROJECTS);
    const t = await fetchCollection('team', DEFAULT_TEAM);
    const n = await fetchCollection('nalam', DEFAULT_NALAM);
    const nw = await fetchCollection('news', DEFAULT_NEWS);
    const loc = await fetchCollection('locations', DEFAULT_LOCATIONS);

    setProjects(p);
    setTeam(t);
    setNalamList(n);
    setNews(nw);
    setLocations(loc);

    try {
      const res = await fetch('/api/donations');
      if (res.ok) {
        const d = await res.json();
        if (d && d.donations) setDonations(d.donations);
      }
    } catch (e) {}
  };

  const triggerToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (
      emailInput.trim().toLowerCase() === 'sezhiyamfoundation@gmail.com' &&
      passwordInput === 'Sezhiyam@2026'
    ) {
      sessionStorage.setItem('sezhiyam_admin_user', emailInput.trim());
      setIsAuthenticated(true);
      setErrorMsg('');
    } else {
      setErrorMsg('Invalid credentials. Please verify your email and password.');
    }
  };

  const handleSignOut = () => {
    sessionStorage.removeItem('sezhiyam_admin_user');
    localStorage.removeItem('sezhiyam_admin_user');
    setIsAuthenticated(false);
  };

  // Helper for parsing numbers from strings like "1,200", "₹2,50,000", "1,200+ Beneficiaries"
  const parseCleanNumber = (val) => {
    if (!val) return 0;
    const cleaned = String(val).replace(/[^0-9]/g, '');
    const parsed = parseInt(cleaned, 10);
    return isNaN(parsed) ? 0 : parsed;
  };

  const totalBeneficiaries = projects.reduce((acc, p) => acc + parseCleanNumber(p.beneficiaries), 0) +
    nalamList.reduce((acc, n) => acc + parseCleanNumber(n.screenings || n.beneficiaries), 0);

  const totalFunds = projects.reduce((acc, p) => acc + parseCleanNumber(p.fundsUsed), 0);
  const ongoingProjects = projects.filter(p => (p.status || '').toLowerCase() === 'ongoing').length;
  const completedProjects = projects.filter(p => (p.status || '').toLowerCase() === 'completed').length;

  // Generic Save Handlers
  const saveProject = async (e) => {
    e.preventDefault();
    const list = [...projects];
    const fullTitle = formData.fullTitle || formData.title || 'Untitled Project';
    const shortTitle = fullTitle.length > 8 ? fullTitle.substring(0, 5) + '...' : fullTitle;

    const record = {
      ...formData,
      title: shortTitle,
      fullTitle,
      category: formData.category || 'Health',
      date: formData.date || '15 Oct 2026',
      beneficiaries: formData.beneficiaries || '1,000',
      fundsUsed: formData.fundsUsed || '₹2,50,000',
      status: formData.status || 'Ongoing',
      cover: formData.cover || 'images/uploads/impact-07.jpg',
      isLive: true
    };

    if (editingIndex >= 0) {
      list[editingIndex] = record;
      triggerToast('Project updated');
    } else {
      list.unshift(record);
      triggerToast('New project created');
    }
    setProjects(list);
    await saveCollectionData('projects', list);
    setModalType(null);
  };

  const deleteProject = async (idx) => {
    if (confirm('Are you sure you want to delete this project?')) {
      const list = projects.filter((_, i) => i !== idx);
      setProjects(list);
      await saveCollectionData('projects', list);
      triggerToast('Project deleted');
    }
  };

  const saveTeamMember = async (e) => {
    e.preventDefault();
    const list = [...team];
    const record = {
      name: formData.name || 'Team Member',
      role: formData.role || 'Coordinator',
      badge: formData.badge || 'Core Leadership',
      img: formData.img || 'images/uploads/about.jpg'
    };

    if (editingIndex >= 0) {
      list[editingIndex] = record;
      triggerToast('Team member updated');
    } else {
      list.push(record);
      triggerToast('Team member added');
    }
    setTeam(list);
    await saveCollectionData('team', list);
    setModalType(null);
  };

  const deleteTeamMember = async (idx) => {
    if (confirm('Delete this team member?')) {
      const list = team.filter((_, i) => i !== idx);
      setTeam(list);
      await saveCollectionData('team', list);
      triggerToast('Team member removed');
    }
  };

  const saveNalam = async (e) => {
    e.preventDefault();
    const list = [...nalamList];
    const record = {
      title: formData.title || 'NALAM Edition',
      status: formData.status || 'Active',
      img: formData.img || 'images/uploads/nalam-01.png',
      desc: formData.desc || '',
      screenings: formData.screenings || '1,200+ Beneficiaries'
    };

    if (editingIndex >= 0) {
      list[editingIndex] = record;
      triggerToast('NALAM Edition updated');
    } else {
      list.push(record);
      triggerToast('New NALAM Edition created');
    }
    setNalamList(list);
    await saveCollectionData('nalam', list);
    setModalType(null);
  };

  const deleteNalam = async (idx) => {
    if (confirm('Delete this NALAM Edition?')) {
      const list = nalamList.filter((_, i) => i !== idx);
      setNalamList(list);
      await saveCollectionData('nalam', list);
      triggerToast('NALAM Edition removed');
    }
  };

  const filteredProjects = projects.filter(
    (p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.fullTitle && p.fullTitle.toLowerCase().includes(searchQuery.toLowerCase())) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center items-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200/90 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 p-2.5 mx-auto flex items-center justify-center">
              <img src="/images/admin-shield-logo.svg" alt="Admin Shield" className="w-full h-full object-contain" />
            </div>
            <h1 className="text-2xl font-bold font-serif text-gray-900">Sezhiyam Admin Panel</h1>
            <p className="text-xs text-gray-500">Sign in with authorized administrator credentials.</p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs font-medium">
            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase text-[10px]">Admin Email</label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase text-[10px]">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full p-3 pr-10 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-emerald-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-700"
                >
                  <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-md transition"
            >
              Sign In to Admin Panel
            </button>
          </form>

          <div className="text-center">
            <button
              onClick={onBackToPublic}
              className="text-xs text-gray-500 hover:text-gray-800 transition flex items-center justify-center gap-1.5 mx-auto"
            >
              <i className="fas fa-arrow-left text-[11px]"></i> Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-900 font-sans flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200/80 sticky top-0 z-30 shadow-xs h-16">
        <div className="max-w-[1700px] mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 p-1 flex items-center justify-center">
              <img src="/images/logo.png" alt="Sezhiyam Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-base font-bold font-serif text-emerald-950 block leading-tight">SEZHIYAM</span>
              <span className="text-[9px] tracking-widest text-emerald-700 uppercase font-bold block">React Admin Management</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold text-xs">
                SF
              </div>
              <span className="text-xs font-medium text-gray-700 hidden sm:inline">sezhiyamfoundation@gmail.com</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-grow max-w-[1700px] w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row items-start gap-6">
        {/* Sidebar */}
        <aside className="w-full lg:w-72 bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 flex flex-col justify-between shrink-0 sticky top-20">
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="w-10 h-10 rounded-full bg-emerald-800 text-white flex items-center justify-center">
                <i className="fas fa-leaf text-sm text-emerald-300"></i>
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-900 leading-tight">Admin Panel</h2>
                <p className="text-[11px] text-gray-400">sezhiyamfoundation@gmail...</p>
              </div>
            </div>

            <nav className="space-y-1.5">
              {[
                { key: 'overview', label: 'Overview', icon: 'fas fa-border-all' },
                { key: 'projects', label: 'Projects', icon: 'far fa-folder-open' },
                { key: 'nalam', label: 'NALAM', icon: 'far fa-heart' },
                { key: 'team', label: 'Team', icon: 'far fa-user' },
                { key: 'news', label: 'News', icon: 'far fa-file-lines' },
                { key: 'locations', label: 'Locations', icon: 'fas fa-location-dot' },
                { key: 'enquiries', label: 'Donations & Enquiries', icon: 'far fa-envelope' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                    activeTab === tab.key
                      ? 'text-emerald-950 bg-emerald-50/90 border border-emerald-200/60'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <i className={`${tab.icon} text-base w-5 text-center ${activeTab === tab.key ? 'text-emerald-700' : 'text-gray-400'}`}></i>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="pt-8 border-t border-gray-100 mt-6">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-red-600 hover:bg-red-50 transition"
            >
              <i className="fas fa-arrow-right-from-bracket text-base"></i>
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Content Pane */}
        <section className="flex-1 w-full min-w-0 space-y-6">
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Executive Overview</h1>
                <p className="text-sm font-medium text-gray-500 mt-0.5">Real-time indicators across Sezhiyam Foundation initiatives.</p>
              </div>

              {/* 4 Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Total Beneficiaries</span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
                      <i className="fas fa-users text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">{totalBeneficiaries.toLocaleString('en-IN')}</div>
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <i className="fas fa-arrow-trend-up"></i> {projects.length} Projects • {nalamList.length} NALAM Editions
                  </p>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Funds Deployed</span>
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                      <i className="fas fa-indian-rupee-sign text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">₹{totalFunds.toLocaleString('en-IN')}</div>
                  <p className="text-xs text-gray-500">{projects.length} funded community initiatives</p>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Active Initiatives</span>
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <i className="fas fa-hand-holding-heart text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">{projects.length} Projects</div>
                  <p className="text-xs text-blue-700 font-semibold">{ongoingProjects} Ongoing • {completedProjects} Completed</p>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Active Volunteers</span>
                    <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                      <i className="fas fa-people-carry-box text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">{80 + team.length}+</div>
                  <p className="text-xs text-purple-700 font-semibold">Tamil Nadu Network</p>
                </div>
              </div>

              {/* Recent Activity & Quick Tools */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-gray-900">Recent Milestones & Field Operations</h3>
                    <button onClick={() => setActiveTab('projects')} className="text-xs font-bold text-emerald-800 hover:underline">
                      View Projects
                    </button>
                  </div>
                  <div className="space-y-3">
                    {[
                      ...projects.map(p => ({
                        type: 'project',
                        title: p.fullTitle || p.title,
                        desc: `${p.beneficiaries || '1,000'} people supported (${p.fundsUsed || 'Funded'}).`,
                        date: p.date || 'Recent',
                        wing: p.category || 'Ground Project',
                        status: p.status || 'Ongoing'
                      })),
                      ...nalamList.map(n => ({
                        type: 'nalam',
                        title: n.title,
                        desc: n.desc ? (n.desc.length > 100 ? n.desc.slice(0, 100) + '...' : n.desc) : 'NALAM Welfare Event',
                        date: 'Active',
                        wing: 'NALAM Fest',
                        status: n.status || 'Active'
                      }))
                    ].slice(0, 4).map((item, idx) => (
                      <div key={idx} className="flex items-start gap-4 p-3.5 rounded-2xl bg-gray-50 border border-gray-100 hover:border-gray-200 transition">
                        <div className={`w-10 h-10 rounded-xl ${item.type === 'nalam' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-100 text-emerald-800'} flex items-center justify-center shrink-0 text-sm`}>
                          <i className={`fas ${item.type === 'nalam' ? 'fa-heart' : 'fa-folder-open'}`}></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-gray-900 truncate">{item.title}</h4>
                          <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{item.desc}</p>
                          <span className="text-[10px] text-gray-400 mt-1 block">{item.date} • {item.wing}</span>
                        </div>
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                          item.status === 'Ongoing' || item.status === 'Active'
                            ? 'text-orange-600 bg-orange-50 border border-orange-200/60'
                            : 'text-emerald-700 bg-emerald-50 border border-emerald-200/60'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-4">
                  <h3 className="text-base font-bold text-gray-900">Quick Administrator Tools</h3>
                  <div className="space-y-2.5">
                    <button
                      onClick={() => setActiveTab('projects')}
                      className="w-full text-left p-3 rounded-2xl border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition flex items-center justify-between text-sm font-semibold text-gray-800"
                    >
                      <span>Manage Projects</span>
                      <i className="fas fa-arrow-right text-xs text-emerald-700"></i>
                    </button>
                    <button
                      onClick={() => setActiveTab('nalam')}
                      className="w-full text-left p-3 rounded-2xl border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition flex items-center justify-between text-sm font-semibold text-gray-800"
                    >
                      <span>Manage NALAM Editions</span>
                      <i className="fas fa-arrow-right text-xs text-emerald-700"></i>
                    </button>
                    <button
                      onClick={() => setActiveTab('enquiries')}
                      className="w-full text-left p-3 rounded-2xl border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition flex items-center justify-between text-sm font-semibold text-gray-800"
                    >
                      <span>Review Volunteer Enquiries</span>
                      <i className="fas fa-arrow-right text-xs text-emerald-700"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Projects Management</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">{projects.length} verified projects</p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      cover: 'images/uploads/impact-07.jpg',
                      category: 'Health',
                      status: 'Ongoing',
                      date: '15 Oct 2026',
                      beneficiaries: '1,000',
                      fundsUsed: '₹2,50,000'
                    });
                    setModalType('project');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add Project</span>
                </button>
              </div>

              <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 space-y-6">
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="max-w-md w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium"
                />

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-3 px-4">COVER</th>
                        <th className="py-3 px-4">TITLE</th>
                        <th className="py-3 px-4">DATE</th>
                        <th className="py-3 px-4">STATUS</th>
                        <th className="py-3 px-4">BENEFICIARIES</th>
                        <th className="py-3 px-4">FUNDS</th>
                        <th className="py-3 px-4 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredProjects.map((p, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/60 transition">
                          <td className="py-3.5 px-4">
                            <div className="w-14 h-12 rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
                              <img src={p.cover} alt={p.title} className="w-full h-full object-cover" />
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-gray-900">
                            {p.fullTitle || p.title}
                            <span className="text-xs text-gray-400 block font-normal">{p.category}</span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-gray-600">{p.date}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${p.status === 'Ongoing' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-gray-600">{p.beneficiaries}</td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-emerald-800">{p.fundsUsed}</td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-3 text-gray-400">
                              <button
                                onClick={() => {
                                  setEditingIndex(idx);
                                  setFormData(p);
                                  setModalType('project');
                                }}
                                className="hover:text-emerald-800"
                              >
                                <i className="far fa-pen-to-square"></i>
                              </button>
                              <button onClick={() => deleteProject(idx)} className="hover:text-red-600">
                                <i className="far fa-trash-can text-red-500"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: NALAM */}
          {activeTab === 'nalam' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">NALAM Fest Management</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">Annual flagship community health festival editions.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      title: 'NALAM Fest 2026',
                      status: 'Active',
                      img: 'images/uploads/nalam-01.png',
                      screenings: '1,200+ Beneficiaries'
                    });
                    setModalType('nalam');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add NALAM Edition</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {nalamList.map((n, idx) => (
                  <div key={idx} className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm space-y-4 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="h-48 rounded-2xl overflow-hidden bg-gray-100">
                        <img src={n.img} alt={n.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-gray-900">{n.title}</h3>
                        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">{n.status}</span>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">{n.desc}</p>
                    </div>
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                      <span><i className="fas fa-users text-emerald-700 mr-1.5"></i> {n.screenings || '1,200+ Beneficiaries'}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingIndex(idx);
                            setFormData(n);
                            setModalType('nalam');
                          }}
                          className="hover:text-emerald-800"
                        >
                          <i className="far fa-pen-to-square"></i>
                        </button>
                        <button onClick={() => deleteNalam(idx)} className="hover:text-red-600">
                          <i className="far fa-trash-can text-red-500"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: TEAM */}
          {activeTab === 'team' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Team Management</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">Core leadership and coordinators of Sezhiyam Foundation.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      badge: 'Core Leadership',
                      img: 'images/uploads/about.jpg'
                    });
                    setModalType('team');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add Team Member</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {team.map((m, idx) => (
                  <div key={idx} className="bg-white rounded-3xl border border-gray-200/90 p-5 shadow-sm text-center space-y-3">
                    <div className="w-20 h-20 rounded-2xl mx-auto overflow-hidden bg-gray-100 border border-gray-200 shadow-xs">
                      <img src={m.img} alt={m.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">{m.name}</h4>
                      <p className="text-xs text-gray-500">{m.role}</p>
                    </div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                      {m.badge || 'Core Leadership'}
                    </span>
                    <div className="pt-2 border-t border-gray-100 flex items-center justify-center gap-4 text-xs text-gray-400">
                      <button
                        onClick={() => {
                          setEditingIndex(idx);
                          setFormData(m);
                          setModalType('team');
                        }}
                        className="hover:text-emerald-800"
                      >
                        <i className="far fa-pen-to-square"></i> Edit
                      </button>
                      <button onClick={() => deleteTeamMember(idx)} className="hover:text-red-600">
                        <i className="far fa-trash-can text-red-500"></i> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: DONATIONS */}
          {activeTab === 'enquiries' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Verified Online Contributions</h1>
                <p className="text-sm font-medium text-gray-500 mt-0.5">Live Razorpay contributions with donor details and 80G tax receipts.</p>
              </div>

              <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm overflow-hidden p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-3 px-4">RECEIPT NO</th>
                        <th className="py-3 px-4">DONOR</th>
                        <th className="py-3 px-4">AMOUNT</th>
                        <th className="py-3 px-4">PAN CARD</th>
                        <th className="py-3 px-4">CAUSE</th>
                        <th className="py-3 px-4">PAYMENT ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium">
                      {donations.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="py-8 text-center text-gray-400">No verified donations yet.</td>
                        </tr>
                      ) : (
                        donations.map((d, idx) => (
                          <tr key={idx}>
                            <td className="py-3 px-4 font-mono font-bold text-emerald-900">{d.receiptNo || 'SF-REC-2026'}</td>
                            <td className="py-3 px-4 font-bold text-gray-900">
                              {d.name}
                              <span className="text-[11px] text-gray-500 font-normal block">{d.email}</span>
                            </td>
                            <td className="py-3 px-4 font-bold text-sm text-emerald-800">₹{Number(d.amount).toLocaleString('en-IN')}</td>
                            <td className="py-3 px-4 font-mono">{d.pan || 'Not Provided'}</td>
                            <td className="py-3 px-4 text-gray-600">{d.cause}</td>
                            <td className="py-3 px-4 font-mono text-gray-500">{d.paymentId}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* POPUP MODAL: PROJECT */}
      {modalType === 'project' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                {editingIndex >= 0 ? 'Edit Project' : 'Add New Project'}
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveProject} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Project Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Clean Drinking Water Initiative"
                  value={formData.fullTitle || formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, fullTitle: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Category</label>
                  <select
                    value={formData.category || 'Health'}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                  >
                    <option value="Health">Health</option>
                    <option value="Education">Education</option>
                    <option value="Women Empowerment">Women Empowerment</option>
                    <option value="Community Development">Community Development</option>
                    <option value="Disaster Relief">Disaster Relief</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Date</label>
                  <input
                    type="text"
                    value={formData.date || ''}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>

              <ImageDropzone
                label="Cover Image"
                value={formData.cover || ''}
                onChange={(url) => setFormData((prev) => ({ ...prev, cover: url }))}
                triggerToast={triggerToast}
              />

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold">
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: TEAM */}
      {modalType === 'team' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                {editingIndex >= 0 ? 'Edit Team Member' : 'Add Team Member'}
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveTeamMember} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mr. JOBEL CREFLO"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Role / Designation *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SECRETARY"
                  value={formData.role || ''}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <ImageDropzone
                label="Profile Photo"
                value={formData.img || ''}
                onChange={(url) => setFormData((prev) => ({ ...prev, img: url }))}
                triggerToast={triggerToast}
                isRound={true}
              />

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold">
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: NALAM */}
      {modalType === 'nalam' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                {editingIndex >= 0 ? 'Edit NALAM Edition' : 'Add NALAM Edition'}
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveNalam} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NALAM 3.0 Wellness Drive"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Description *</label>
                <textarea
                  required
                  rows="3"
                  value={formData.desc || ''}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                ></textarea>
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Beneficiaries / Participants</label>
                <input
                  type="text"
                  placeholder="e.g. 1,200+ Beneficiaries"
                  value={formData.screenings || ''}
                  onChange={(e) => setFormData({ ...formData, screenings: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <ImageDropzone
                label="NALAM Image"
                value={formData.img || ''}
                onChange={(url) => setFormData((prev) => ({ ...prev, img: url }))}
                triggerToast={triggerToast}
              />

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold">
                  Save Edition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-gray-800 transition z-50">
          <i className="fas fa-check-circle text-emerald-400"></i>
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

